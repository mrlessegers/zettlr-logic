/**
 * Starts a packaged version of the app with a sample document, and verifies
 * that the editor opens and the logic checker marks the sample.
 *
 * USAGE: node scripts/smoke-test.mjs <path to the executable>
 */

import { spawn } from 'child_process'
import { mkdtempSync, readFileSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import path from 'path'

const PORT = 9333
const DEADLINE = Date.now() + 120_000
const [ executable, ...extraArgs ] = process.argv.slice(2)
const { version } = JSON.parse(readFileSync('package.json', 'utf-8'))

const dir = mkdtempSync(path.join(tmpdir(), 'zettlr-smoke-'))
const sample = path.join(dir, 'sample.md')
writeFileSync(sample, 'Everyone knows that phones distract students.\n')
// A config file prevents the onboarding window from showing up
writeFileSync(path.join(dir, 'config.json'), JSON.stringify({ version, appLang: 'en-US' }))

const app = spawn(executable, [ `--remote-debugging-port=${PORT}`, `--data-dir=${dir}`, sample, ...extraArgs ])
let log = ''
app.stdout.on('data', data => { log += String(data) })
app.stderr.on('data', data => { log += String(data) })

/**
 * Evaluates an expression in a page. A page that is still loading may never
 * answer, so this gives up after a few seconds to let the caller try again.
 */
async function evaluate (url, expression) {
  const socket = new WebSocket(url)
  let timer
  const timeout = new Promise((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`No answer from ${url}`)), 5000)
  })
  try {
    return await Promise.race([ timeout, request(socket, expression) ])
  } finally {
    clearTimeout(timer)
    socket.close()
  }
}

/** Sends an expression to a page and resolves with its value */
async function request (socket, expression) {
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
  const answer = new Promise(resolve => { socket.onmessage = event => resolve(JSON.parse(event.data)) })
  socket.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }))
  const { result } = await answer
  return result.result.value
}

const marks = []
let lastError
while (Date.now() < DEADLINE && marks.length === 0) {
  await new Promise(resolve => setTimeout(resolve, 1000))
  try {
    const targets = await (await fetch(`http://127.0.0.1:${PORT}/json`, { signal: AbortSignal.timeout(5000) })).json()
    for (const target of targets.filter(t => t.type === 'page')) {
      const found = await evaluate(target.webSocketDebuggerUrl, "[...document.querySelectorAll('.cm-lintRange-info')].map(e => e.textContent)")
      marks.push(...(found ?? []))
    }
  } catch (err) {
    lastError = err // Not ready yet
  }
}

app.kill()
if (!marks.includes('Everyone knows')) {
  console.error('The logic checker did not mark the sample.', marks, lastError, log)
  process.exit(1)
}
console.log('App started, and the logic checker marked:', marks)
process.exit(0)
