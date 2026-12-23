/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Logic check linter
 * CVM-Role:        Linter
 * License:         GNU GPL v3
 *
 * Description:     Marks possible fallacies and gaps in arguments. Offline
 *                  rules run while the user types. A deep check, which uses
 *                  an AI model, only runs when the user starts it.
 *
 * END HEADER
 */

import { type Action, type Diagnostic, linter, openLintPanel, forceLinting } from '@codemirror/lint'
import { ensureSyntaxTree } from '@codemirror/language'
import { type EditorState, StateEffect, StateField, type Transaction } from '@codemirror/state'
import { EditorView, type ViewUpdate } from '@codemirror/view'
import { trans } from '@common/i18n-renderer'
import { extractTextnodes, markdownToAST } from '@common/modules/markdown-utils'
import { locateQuote } from '@common/modules/logic-check/locate-quote'
import { runLogicRules } from '@common/modules/logic-check/rules'
import type {
  ArgumentMapRequest,
  ArgumentMapResponse,
  FindingKind,
  LogicCheckRequest,
  LogicCheckResponse,
  LogicFinding,
  LogicIgnoredRuleEntry
} from '@common/modules/logic-check/types'
import { configField, configUpdateEffect } from '../util/configuration'
import { editorMetadataFacet } from '../plugins/editor-metadata'
import { tocField } from '../plugins/toc-field'

const ipcRenderer = window.ipc

const KIND_LABELS: Record<FindingKind, () => string> = {
  fallacy: () => trans('Fallacy'),
  non_sequitur: () => trans('Conclusion does not follow'),
  missing_premise: () => trans('Missing premise'),
  contradiction: () => trans('Contradiction'),
  unsupported_claim: () => trans('Unsupported claim'),
  overclaim: () => trans('Overclaim')
}

export interface LocatedFinding {
  from: number
  to: number
  finding: LogicFinding
}

export interface LogicCheckState {
  running: boolean
  /** Which part of the text the AI model is reading */
  progress?: { part: number, total: number }
  /** The result of the last deep check, shown in the statusbar */
  lastResult?: { ok: boolean, message: string }
  findings: LocatedFinding[]
  /** Live matches the user dismissed: rule ID and the matched text */
  dismissed: string[]
}

export const updateLogicState = StateEffect.define<Partial<LogicCheckState>>()

// Editor states are recreated whenever the user switches between files, so we
// keep the results of each file here until the window is closed.
const findingsCache = new Map<string, Pick<LogicCheckState, 'findings'|'dismissed'>>()

export const logicCheckState = StateField.define<LogicCheckState>({
  create (state) {
    const cached = findingsCache.get(state.field(configField).metadata.path)
    if (cached === undefined) {
      return { running: false, findings: [], dismissed: [] }
    }

    // The file may have changed in the meantime
    const text = state.sliceDoc()
    const findings = cached.findings.flatMap(({ from, to, finding }) => {
      const range = locateQuote(text, finding.quote)
      if (range !== undefined) {
        return [{ ...range, finding }]
      }
      return to <= text.length ? [{ from, to, finding }] : []
    })
    return { running: false, findings, dismissed: cached.dismissed }
  },
  update (value, transaction) {
    let next = value

    if (transaction.docChanged && value.findings.length > 0) {
      const findings = value.findings
        .map(({ from, to, finding }) => ({
          from: transaction.changes.mapPos(from, 1),
          to: transaction.changes.mapPos(to, -1),
          finding
        }))
        .filter(({ from, to }) => to > from) // The passage has been deleted
      next = { ...next, findings }
    }

    for (const effect of transaction.effects) {
      if (effect.is(updateLogicState)) {
        next = { ...next, ...effect.value }
      }
    }

    if (next !== value) {
      const { findings, dismissed } = next
      findingsCache.set(transaction.state.field(configField).metadata.path, { findings, dismissed })
    }
    return next
  }
})

function changesResults (tr: Transaction): boolean {
  return tr.effects.some(e => e.is(updateLogicState) && (e.value.findings !== undefined || e.value.dismissed !== undefined))
}

function needsRefresh (update: ViewUpdate): boolean {
  return update.transactions.some(tr => {
    return changesResults(tr) || tr.effects.some(e => e.is(configUpdateEffect))
  })
}

/**
 * Creates the diagnostics for the offline rules
 */
function getLiveDiagnostics (state: EditorState): Diagnostic[] {
  const text = state.sliceDoc()
  const { dismissed } = state.field(logicCheckState)
  const ast = markdownToAST(text, ensureSyntaxTree(state, state.doc.length))
  // Leave out block quotes, since those are somebody else's arguments.
  const textNodes = extractTextnodes(ast, node => node.name !== 'Blockquote')

  return runLogicRules(text, state.field(configField).logicIgnoredRules)
    .filter(({ rule, from, to }) => {
      return textNodes.some(node => from >= node.from && from < node.to) &&
        !dismissed.includes(`${rule.id}:${text.slice(from, to)}`)
    })
    .map(({ rule, from, to }) => {
      const actions: Action[] = [
        {
          name: trans('Dismiss'),
          apply (view, from, to) {
            const key = `${rule.id}:${view.state.sliceDoc(from, to)}`
            const { dismissed } = view.state.field(logicCheckState)
            view.dispatch({ effects: updateLogicState.of({ dismissed: [ ...dismissed, key ] }) })
          }
        },
        {
          name: trans('Turn off this check'),
          apply () {
            ipcRenderer.invoke('application', {
              command: 'add-logic-check-ignore-rule',
              payload: { id: rule.id, name: rule.name } satisfies LogicIgnoredRuleEntry
            }).catch(err => console.error(err))
          }
        }
      ]

      return {
        from,
        to,
        severity: 'info',
        source: `logic-check(${rule.id})`,
        message: `${rule.name}: ${rule.message}`,
        actions
      }
    })
}

/**
 * Creates the diagnostics for the results of the deep check
 */
function getDeepDiagnostics (state: EditorState): Diagnostic[] {
  return state.field(logicCheckState).findings.map(({ from, to, finding }) => {
    const label = KIND_LABELS[finding.kind]()
    const title = finding.name.toLowerCase() === label.toLowerCase() ? label : `${label} (${finding.name})`
    return {
      from,
      to,
      severity: finding.severity === 'major' ? 'warning' : 'info',
      source: `logic-check(${finding.kind})`,
      message: `${title}: ${finding.explanation} → ${finding.suggestion}`,
      actions: [{
        name: trans('Dismiss'),
        apply (view) {
          const findings = view.state.field(logicCheckState).findings.filter(f => f.finding !== finding)
          view.dispatch({ effects: updateLogicState.of({ findings }) })
        }
      }]
    }
  })
}

const logicLinter = linter(view => {
  const live = view.state.field(configField).lintLogic ? getLiveDiagnostics(view.state) : []
  return [ ...live, ...getDeepDiagnostics(view.state) ]
}, { delay: 1000, needsRefresh, hideOn: tr => changesResults(tr) ? true : null })

/** The editor that runs a deep check at the moment, if any */
let activeView: EditorView|undefined

ipcRenderer.on('logic-check-progress', (event, progress: { part: number, total: number }) => {
  if (activeView?.state.field(logicCheckState, false)?.running === true) {
    activeView.dispatch({ effects: updateLogicState.of({ progress }) })
  }
})

export function cancelLogicCheck (): void {
  ipcRenderer.invoke('application', { command: 'cancel-logic-check' }).catch(err => console.error(err))
}

export type LogicCheckScope = 'selection'|'section'|'document'

/**
 * Returns the range covered by the scope. A section runs from the closest
 * heading above the cursor to the next heading of the same or a higher level.
 */
export function getScopeRange (state: EditorState, scope: LogicCheckScope): { from: number, to: number } {
  const { from, to, head } = state.selection.main
  if (scope === 'selection') {
    return { from, to }
  }

  const whole = { from: 0, to: state.doc.length }
  if (scope === 'document') {
    return whole
  }

  const toc = state.field(tocField)
  const line = state.doc.lineAt(head).number
  const idx = toc.findLastIndex(entry => entry.line <= line)
  if (idx === -1) {
    return toc.length > 0 ? { from: 0, to: state.doc.line(toc[0].line).from } : whole
  }
  const next = toc.slice(idx + 1).find(entry => entry.level <= toc[idx].level)
  return {
    from: state.doc.line(toc[idx].line).from,
    to: next !== undefined ? state.doc.line(next.line).from : state.doc.length
  }
}

/**
 * Runs the deep check on the given scope and shows what it finds.
 *
 * @param   {EditorView}       view   The editor
 * @param   {LogicCheckScope}  scope  What to check
 */
export async function runDeepLogicCheck (view: EditorView, scope: LogicCheckScope): Promise<void> {
  const range = getScopeRange(view.state, scope)
  const text = view.state.sliceDoc(range.from, range.to)
  if (view.state.field(logicCheckState).running || text.trim() === '') {
    return
  }

  const path = view.state.field(configField).metadata.path
  activeView = view
  view.dispatch({ effects: updateLogicState.of({ running: true, progress: undefined, lastResult: undefined }) })

  let response: LogicCheckResponse
  try {
    response = await ipcRenderer.invoke('application', {
      command: 'run-logic-check',
      payload: { text } satisfies LogicCheckRequest
    })
  } catch (err) {
    console.error(err)
    response = { ok: false, error: trans('The check did not finish. Please try again.') }
  }

  if (!response.ok) {
    view.dispatch({ effects: updateLogicState.of({ running: false, lastResult: { ok: false, message: response.error } }) })
    return
  }

  // The user may have kept typing, so look for the quotes in the current text.
  const current = view.state.sliceDoc()
  const located: LocatedFinding[] = []
  let lost = 0
  for (const finding of response.findings) {
    // Prefer the checked range, since the same words can occur twice
    const inRange = locateQuote(current.slice(range.from, range.to), finding.quote)
    const position = inRange !== undefined
      ? { from: inRange.from + range.from, to: inRange.to + range.from }
      : locateQuote(current, finding.quote)
    if (position === undefined) {
      lost++
    } else {
      located.push({ ...position, finding })
    }
  }

  // A new check replaces older results for the same part of the text
  const kept = view.state.field(logicCheckState).findings.filter(f => f.to <= range.from || f.from >= range.to)
  const findings = [ ...kept, ...located ]

  let message = located.length === 0 && lost === 0
    ? trans('No problems found')
    : trans('%s found', String(located.length))
  if (lost > 0) {
    message += ` (${trans('%s could not be placed in the text', String(lost))})`
  }

  if (response.skippedParts > 0) {
    message += ` (${trans('%s part(s) of the text could not be checked', String(response.skippedParts))})`
  }

  if (view.state.field(configField).metadata.path !== path) {
    return
  }

  view.dispatch({ effects: updateLogicState.of({ running: false, lastResult: { ok: true, message }, findings }) })
  forceLinting(view)
  if (located.length > 0) {
    openLintPanel(view)
  }
}

/**
 * Maps the arguments in the given scope. The map is saved as a new
 * note next to the current file, which is then opened.
 *
 * @param   {EditorView}       view   The editor
 * @param   {LogicCheckScope}  scope  What to map
 */
export async function createArgumentMap (view: EditorView, scope: LogicCheckScope): Promise<void> {
  const { from, to } = getScopeRange(view.state, scope)
  const text = view.state.sliceDoc(from, to)
  if (view.state.field(logicCheckState).running || text.trim() === '') {
    return
  }

  const sourcePath = view.state.field(configField).metadata.path
  const { windowId, leafId } = view.state.facet(editorMetadataFacet)
  activeView = view
  view.dispatch({ effects: updateLogicState.of({ running: true, progress: undefined, lastResult: undefined }) })

  let response: ArgumentMapResponse
  try {
    response = await ipcRenderer.invoke('application', {
      command: 'create-argument-map',
      payload: { text, sourcePath } satisfies ArgumentMapRequest
    })
  } catch (err) {
    console.error(err)
    response = { ok: false, error: trans('The check did not finish. Please try again.') }
  }

  const lastResult = response.ok
    ? { ok: true, message: trans('Argument map created') }
    : { ok: false, message: response.error }
  view.dispatch({ effects: updateLogicState.of({ running: false, lastResult }) })

  if (response.ok) {
    await ipcRenderer.invoke('documents-provider', {
      command: 'open-file',
      payload: { path: response.path, windowId, leafId, newTab: true }
    })
  }
}

export const logicCheck = [
  logicCheckState,
  logicLinter,
  EditorView.baseTheme({
    '.cm-diagnosticText': { whiteSpace: 'pre-wrap' }
  })
]
