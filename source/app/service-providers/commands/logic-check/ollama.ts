/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Ollama client
 * CVM-Role:        Utility
 * License:         GNU GPL v3
 *
 * Description:     Talks to an AI model that runs on the user's own computer
 *                  through Ollama (https://ollama.com).
 *
 * END HEADER
 */

const SERVER = 'http://127.0.0.1:11434'

// Ollama silently cuts off whatever does not fit into the context, and its
// default can be as low as 4,096 tokens. We therefore always set the size
// ourselves, and keep each part of the text far below it.
const CONTEXT_TOKENS = 12288
const MAX_ANSWER_TOKENS = 6144
export const MAX_PART_BYTES = 6000

export class OllamaNotRunningError extends Error {}

export class OllamaResponseError extends Error {
  constructor (message: string, readonly status: number) {
    super(message)
  }
}

async function request (path: string, body?: unknown, signal?: AbortSignal): Promise<Response> {
  let response: Response
  try {
    response = await fetch(SERVER + path, {
      method: body === undefined ? 'GET' : 'POST',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal
    })
  } catch (err: unknown) {
    if (signal?.aborted === true) {
      throw err
    }
    throw new OllamaNotRunningError('Could not connect to Ollama')
  }

  if (!response.ok) {
    throw new OllamaResponseError(await response.text(), response.status)
  }
  return response
}

/**
 * Lists the installed models that can write text, newest first. Leaves out
 * Ollama's cloud models, since those send the text to a server.
 *
 * @return  {Promise<string[]>}  The model names
 */
export async function listOllamaModels (): Promise<string[]> {
  const { models } = await (await request('/api/tags')).json() as { models: Array<{ name: string, remote_host?: string }> }
  const names: string[] = []
  for (const { name, remote_host } of models) {
    if (remote_host !== undefined && remote_host !== '') {
      continue
    }
    const { capabilities } = await (await request('/api/show', { model: name })).json() as { capabilities?: string[] }
    if (capabilities === undefined || capabilities.includes('completion')) {
      names.push(name)
    }
  }
  return names
}

/**
 * Asks a local model for an answer in the given JSON format.
 *
 * @return  {Promise<unknown>}  The parsed answer
 */
export async function askOllama (model: string, system: string, schema: Record<string, unknown>, content: string, signal?: AbortSignal): Promise<any> {
  // Stream the answer, since slow computers can take minutes to complete it
  const response = await request('/api/chat', {
    model,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content }
    ],
    format: schema,
    think: false,
    options: { num_ctx: CONTEXT_TOKENS, num_predict: MAX_ANSWER_TOKENS, temperature: 0 }
  }, signal)

  let answer = ''
  let buffer = ''
  const decoder = new TextDecoder()
  for await (const chunk of response.body!) {
    buffer += decoder.decode(chunk, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop()!
    for (const line of lines.filter(l => l.trim() !== '')) {
      const event = JSON.parse(line)
      if (typeof event.error === 'string') {
        throw new OllamaResponseError(event.error, 500)
      }
      answer += event.message?.content ?? ''
    }
  }

  return JSON.parse(answer)
}

/**
 * Splits a text into parts that a small model can handle, at headings where
 * possible and otherwise between paragraphs.
 *
 * @param   {string}    text      The text
 * @param   {number}    maxBytes  The size limit for each part
 *
 * @return  {string[]}            The parts
 */
export function splitIntoParts (text: string, maxBytes = MAX_PART_BYTES): string[] {
  const size = (value: string): number => Buffer.byteLength(value)

  const split = (value: string, separators: RegExp[]): string[] => {
    if (size(value) <= maxBytes || separators.length === 0) {
      return [value]
    }

    const [ separator, ...finer ] = separators
    const parts: string[] = []
    let current = ''
    for (const piece of value.split(separator)) {
      if (size(current + piece) <= maxBytes) {
        current += piece
        continue
      }
      if (current !== '') {
        parts.push(current)
      }
      const pieces = split(piece, finer)
      current = pieces.pop()!
      parts.push(...pieces)
    }
    return [ ...parts, current ]
  }

  // Lookarounds keep the separators, so that no text gets lost
  return split(text, [ /(?=^#{1,6} )/m, /(?<=\n[ \t]*\n)/, /(?<=[.!?]\s)/ ])
    .filter(part => part.trim() !== '')
}
