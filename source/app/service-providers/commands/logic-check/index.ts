/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        LogicCheck command
 * CVM-Role:        <none>
 * License:         GNU GPL v3
 *
 * Description:     Sends a passage to an AI model, either on this computer (via
 *                  Ollama) or to Claude, and returns the logical problems
 *                  and fallacies it finds, or writes a note that maps the
 *                  argument. Only runs when the user asks for it.
 *
 * END HEADER
 */

import Anthropic from '@anthropic-ai/sdk'
import { safeStorage } from 'electron'
import { promises as fs } from 'fs'
import path from 'path'
import { trans } from '@common/i18n-main'
import type { AppServiceContainer } from 'source/app/app-service-container'
import { renderArgumentMap } from '@common/modules/logic-check/render-argument-map'
import {
  ARGUMENT_ROLES,
  FINDING_KINDS,
  type ArgumentMapRequest,
  type ArgumentMapResponse,
  type ArgumentNode,
  type LogicCheckRequest,
  type LogicCheckResponse,
  type LogicFinding,
  type LogicIgnoredRuleEntry
} from '@common/modules/logic-check/types'
import broadcastIpcMessage from '@common/util/broadcast-ipc-message'
import ZettlrCommand from '../zettlr-command'
import { askOllama, listOllamaModels, OllamaNotRunningError, OllamaResponseError, splitIntoParts } from './ollama'
import { CHECK_PROMPT, CHECK_SCHEMA, MAP_PROMPT, MAP_SCHEMA } from './prompts'

const MODEL = 'claude-opus-5-6'
const ENCRYPTED_PREFIX = 'encrypted:'

/**
 * An error whose message can be shown to the user
 */
class UserFacingError extends Error {}

function isArgumentNode (value: any): value is ArgumentNode {
  return typeof value === 'object' && value !== null &&
    typeof value.id === 'string' && typeof value.text === 'string' &&
    (value.parent === null || typeof value.parent === 'string') &&
    ARGUMENT_ROLES.includes(value.role)
}

function isFinding (value: any): value is LogicFinding {
  return typeof value === 'object' && value !== null &&
    [ 'quote', 'name', 'explanation', 'suggestion' ].every(key => typeof value[key] === 'string') &&
    FINDING_KINDS.includes(value.kind) &&
    [ 'major', 'minor' ].includes(value.severity)
}

export default class LogicCheck extends ZettlrCommand {
  private abortController: AbortController|undefined
  /** How many parts of the last text did not get a usable answer */
  private skippedParts = 0
  private running = false

  constructor (app: AppServiceContainer) {
    super(app, [ 'run-logic-check', 'create-argument-map', 'cancel-logic-check', 'list-ollama-models', 'add-logic-check-ignore-rule' ])
  }

  async run (evt: 'add-logic-check-ignore-rule', arg: LogicIgnoredRuleEntry): Promise<boolean>
  async run (evt: 'run-logic-check', arg: LogicCheckRequest): Promise<LogicCheckResponse>
  async run (evt: 'create-argument-map', arg: ArgumentMapRequest): Promise<ArgumentMapResponse>
  async run (evt: 'cancel-logic-check'): Promise<boolean>
  async run (evt: 'list-ollama-models'): Promise<string[]>
  async run (evt: string, arg?: LogicIgnoredRuleEntry|LogicCheckRequest|ArgumentMapRequest): Promise<boolean|string[]|LogicCheckResponse|ArgumentMapResponse> {
    if (evt === 'cancel-logic-check') {
      this.abortController?.abort()
      return true
    } else if (evt === 'list-ollama-models') {
      // Without Ollama, there is simply nothing to choose from
      return await listOllamaModels().catch(() => [])
    } else if (arg === undefined) {
      throw new Error(`Missing payload for ${evt}`)
    }

    if ('id' in arg) {
      return this.addIgnoreRule(arg)
    }

    if (this.running) {
      return { ok: false, error: trans('Another check is still running.') }
    }

    this.running = true
    this.skippedParts = 0
    try {
      if ('sourcePath' in arg) {
        return { ok: true, path: await this.createMap(arg) }
      }
      const answers = await this.ask(CHECK_PROMPT, CHECK_SCHEMA, arg.text)
      const findings = answers.flatMap(answer => answer.findings).filter(isFinding)
      return { ok: true, findings, skippedParts: this.skippedParts }
    } catch (err: unknown) {
      this._app.log.error(`[Application] Logic check failed: ${err instanceof Error ? err.message : String(err)}`)
      return { ok: false, error: this.describeError(err) }
    } finally {
      this.running = false
    }
  }

  /**
   * Maps the arguments in the text and saves the map next to the source file.
   *
   * @return  {Promise<string>}  The path of the new file
   */
  private async createMap ({ text, sourcePath }: ArgumentMapRequest): Promise<string> {
    const answers = await this.ask(MAP_PROMPT, MAP_SCHEMA, text)
    // Every part numbers its steps on its own, so make the IDs unique
    const steps = answers.flatMap((answer, idx) => {
      return (answer.steps as unknown[]).filter(isArgumentNode).map(step => ({
        ...step,
        id: `${idx}-${step.id}`,
        parent: step.parent !== null ? `${idx}-${step.parent}` : null
      }))
    })
    if (steps.length === 0) {
      throw new UserFacingError(trans('No argument found in this text'))
    }

    const { dir, name } = path.parse(sourcePath)
    const title = trans('Argument map: %s', name)
    const content = renderArgumentMap(title, steps, {
      claim: trans('Claim'),
      reason: trans('Reason'),
      evidence: trans('Evidence'),
      objection: trans('Objection'),
      reply: trans('Reply'),
      gap: trans('Gap')
    })

    for (let i = 1; ; i++) {
      const target = path.join(dir, `${name} - argument map${i > 1 ? ` ${i}` : ''}.md`)
      try {
        // The flag makes this fail if the file exists, so we never overwrite
        await fs.writeFile(target, content, { flag: 'wx' })
        return target
      } catch (err: any) {
        if (err.code !== 'EEXIST') {
          throw new UserFacingError(trans('Could not save the argument map: %s', err.message))
        }
      }
    }
  }

  /**
   * Sends a passage to the AI provider the user has chosen.
   *
   * @return  {Promise<any[]>}  One parsed answer per part of the text
   */
  private async ask (system: string, schema: Record<string, unknown>, text: string): Promise<any[]> {
    this.abortController = new AbortController()
    const { signal } = this.abortController
    if (this._app.config.getConfig().editor.lint.logic.provider === 'claude') {
      return [await this.askClaude(system, schema, text, signal)]
    }
    return await this.askLocalModel(system, schema, text, signal)
  }

  /**
   * Local models are small, so they get the text in several parts.
   */
  private async askLocalModel (system: string, schema: Record<string, unknown>, text: string, signal: AbortSignal): Promise<any[]> {
    const models = await listOllamaModels()
    const chosen = this._app.config.getConfig().editor.lint.logic.ollamaModel
    const model = chosen !== '' ? chosen : models[0]
    if (model === undefined) {
      throw new UserFacingError(trans('Ollama has no model yet. Download one in the Ollama app first.'))
    } else if (!models.includes(model)) {
      throw new UserFacingError(trans('Ollama does not have the model %s. Choose another one in the preferences.', model))
    }

    const parts = splitIntoParts(text)
    this._app.log.info(`[Application] Checking ${text.length} characters in ${parts.length} part(s) with ${model}`)

    const answers: any[] = []
    for (let i = 0; i < parts.length; i++) {
      broadcastIpcMessage('logic-check-progress', { part: i + 1, total: parts.length })
      const content = `<passage>\n${parts[i]}\n</passage>`
      try {
        answers.push(await askOllama(model, system, schema, content, signal))
      } catch (err: unknown) {
        // Small models sometimes ramble until the answer is cut off. That
        // should not cost the user the results for the other parts.
        if (!(err instanceof SyntaxError)) {
          throw err
        }
        this._app.log.warning(`[Application] ${model} gave no usable answer for part ${i + 1}`)
      }
    }

    if (answers.length === 0) {
      throw new UserFacingError(trans('The model gave no usable answer. Try again, or choose a larger model.'))
    }
    this.skippedParts = parts.length - answers.length
    return answers
  }

  /**
   * Sends a passage to Claude and returns the parsed JSON answer.
   */
  private async askClaude (system: string, schema: Record<string, unknown>, text: string, signal: AbortSignal): Promise<any> {
    const apiKey = this.getApiKey()
    if (apiKey === undefined) {
      throw new UserFacingError(trans('Add your Claude API key in the preferences under Spellchecking → Logic and fallacies.'))
    }

    this._app.log.info(`[Application] Sending ${text.length} characters to Claude`)
    const client = new Anthropic({ apiKey })
    const response = await client.beta.messages.stream({
      model: MODEL,
      max_tokens: 64000,
      thinking: { type: 'adaptive' },
      output_config: {
        effort: 'medium',
        format: { type: 'json_schema', schema }
      },
      // If the model declines a request, let the API retry it on another one
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system,
      messages: [{ role: 'user', content: `<passage>\n${text}\n</passage>` }]
    }, { signal }).finalMessage()

    if (response.stop_reason === 'max_tokens') {
      throw new UserFacingError(trans('The passage is too long to check at once. Try a single section.'))
    } else if (response.stop_reason !== 'end_turn') {
      throw new Error(`Stopped early: ${String(response.stop_reason)}`)
    }

    return JSON.parse(response.content.map(block => block.type === 'text' ? block.text : '').join(''))
  }

  private describeError (err: unknown): string {
    if (err instanceof UserFacingError) {
      return err.message
    } else if (this.abortController?.signal.aborted === true) {
      return trans('Stopped')
    } else if (err instanceof OllamaNotRunningError) {
      return trans('Could not reach Ollama. Open the Ollama app and try again.')
    } else if (err instanceof OllamaResponseError) {
      return trans('Ollama reported a problem: %s', err.message.slice(0, 200))
    } else if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
      return trans('Claude did not accept your API key. Please check it in the preferences.')
    } else if (err instanceof Anthropic.RateLimitError) {
      return trans('Your Claude account has reached a usage limit. Please try again later.')
    } else if (err instanceof Anthropic.APIConnectionError) {
      return trans('Could not reach Claude. Are you connected to the internet?')
    } else if (err instanceof Anthropic.APIError && err.status !== undefined) {
      return trans('Claude returned an error (%s). Your account may be out of credit.', String(err.status))
    }
    return trans('The check did not finish. Please try again.')
  }

  /**
   * Returns the API key. The preferences store whatever the user types, so the
   * first check replaces a plain key with one encrypted by the system keychain.
   */
  private getApiKey (): string|undefined {
    const stored = this._app.config.getConfig().editor.lint.logic.apiKey.trim()
    if (stored === '') {
      return undefined
    }

    if (stored.startsWith(ENCRYPTED_PREFIX)) {
      try {
        return safeStorage.decryptString(Buffer.from(stored.slice(ENCRYPTED_PREFIX.length), 'base64'))
      } catch (_err) {
        this._app.log.error('[Application] Could not decrypt the Claude API key.')
        return undefined
      }
    }

    if (safeStorage.isEncryptionAvailable()) {
      const encrypted = safeStorage.encryptString(stored).toString('base64')
      this._app.config.set('editor.lint.logic.apiKey', ENCRYPTED_PREFIX + encrypted)
    }
    return stored
  }

  private addIgnoreRule (rule: LogicIgnoredRuleEntry): boolean {
    const rules = this._app.config.getConfig().editor.lint.logic.ignoredRules
    if (rules.some(r => r.id === rule.id)) {
      return false
    }
    this._app.config.set('editor.lint.logic.ignoredRules', [ ...rules, { name: rule.name, id: rule.id }])
    return true
  }
}
