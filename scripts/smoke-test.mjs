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

/** Evaluates an expression in a page */
async function evaluate (url, expression) {
  const socket = new WebSocket(url)
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })
  const answer = new Promise(resolve => { socket.onmessage = event => resolve(JSON.parse(event.data)) })
  socket.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, returnByValue: true } }))
  const { result } = await answer
  socket.close()
  return result.result.value
}

const marks = []
for (let i = 0; i < 60 && marks.length === 0; i++) {
  await new Promise(resolve => setTimeout(resolve, 1000))
  try {
    const targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()
    for (const target of targets.filter(t => t.type === 'page')) {
      const found = await evaluate(target.webSocketDebuggerUrl, "[...document.querySelectorAll('.cm-lintRange-info')].map(e => e.textContent)")
      marks.push(...(found ?? []))
    }
  } catch (_err) {
    // Not ready yet
  }
}

app.kill()
if (!marks.includes('Everyone knows')) {
  console.error('The logic checker did not mark the sample.', marks, log)
  process.exit(1)
}
console.log('App started, and the logic checker marked:', marks)
process.exit(0)
