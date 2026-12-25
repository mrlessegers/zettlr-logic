/**
 * Collects the license notices of everything that ships with the app in the
 * folder `resources/licenses`, which is bundled with the app. The licenses of
 * most included projects require this.
 *
 * USAGE: node scripts/collect-licenses.js
 */

const { execFileSync } = require('child_process')
const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const TARGET = path.join(ROOT, 'resources/licenses')
const LICENSE_FILE = /^(licen[sc]e|copying|notice|third[_-]party)/i

// Development packages that leave small parts of their own code in the bundle
const BUNDLED_TOOLS = [ 'css-loader', 'style-loader', 'vue-loader', 'webpack' ]

const MIT_TERMS = `Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.`

/** Finds the folder of a package the way Node.js does */
function findPackage (name, from) {
  for (let dir = from; ; dir = path.dirname(dir)) {
    const candidate = path.join(dir, 'node_modules', name)
    if (fs.existsSync(path.join(candidate, 'package.json'))) {
      return candidate
    }
    if (dir === path.dirname(dir)) {
      return undefined
    }
  }
}

/** Collects a package and everything it depends on */
function collect (name, from, found) {
  const dir = findPackage(name, from)
  if (dir === undefined || found.has(dir)) {
    return // Optional dependencies may not be installed on this platform
  }

  const info = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf-8'))
  found.set(dir, info)
  for (const dependency of Object.keys({ ...info.dependencies, ...info.optionalDependencies })) {
    collect(dependency, dir, found)
  }
}

function licenseName (info) {
  const license = info.license ?? info.licenses
  return [license].flat().map(l => l?.type ?? l ?? 'see below').join(' or ')
}

function describePackage (dir, info) {
  const author = typeof info.author === 'object' ? info.author.name : info.author?.replace(/\s*[<(].*$/, '')
  const repository = typeof info.repository === 'object' ? info.repository.url : info.repository
  const texts = fs.readdirSync(dir, { withFileTypes: true })
    .filter(entry => entry.isFile() && LICENSE_FILE.test(entry.name))
    .map(entry => fs.readFileSync(path.join(dir, entry.name), 'utf-8').trim())

  if (texts.length === 0 && licenseName(info) === 'MIT') {
    texts.push(`Copyright (c) ${author ?? `the authors of ${info.name}`}\n\n${MIT_TERMS}`)
  }

  return [
    '='.repeat(80),
    `${info.name} ${info.version}`,
    `License: ${licenseName(info)}`,
    ...(author ? [`Author: ${author}`] : []),
    ...(repository ? [`Source: ${repository}`] : []),
    '',
    texts.join('\n\n')
  ].join('\n').trimEnd()
}

function collectLicenses () {
  fs.rmSync(TARGET, { recursive: true, force: true })
  fs.mkdirSync(path.join(TARGET, 'dictionaries'), { recursive: true })

  const { dependencies } = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'))
  const packages = new Map()
  for (const name of Object.keys(dependencies)) {
    collect(name, ROOT, packages)
  }
  for (const name of BUNDLED_TOOLS) {
    const dir = findPackage(name, ROOT)
    packages.set(dir, JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf-8')))
  }

  // The same version of a package can be installed in several places
  const descriptions = new Set([...packages].map(([ dir, info ]) => describePackage(dir, info)))
  fs.writeFileSync(
    path.join(TARGET, 'npm-packages.txt'),
    'This app contains the following packages.\n\n' + [...descriptions].sort().join('\n\n') + '\n'
  )

  fs.copyFileSync(path.join(ROOT, 'LICENSE'), path.join(TARGET, 'LICENSE.txt'))
  fs.copyFileSync(path.join(ROOT, 'CREDITS.md'), path.join(TARGET, 'CREDITS.md'))
  fs.copyFileSync(path.join(ROOT, 'static/fonts/SIL Open Font License.txt'), path.join(TARGET, 'fonts.txt'))

  for (const language of fs.readdirSync(path.join(ROOT, 'static/dict'))) {
    fs.copyFileSync(
      path.join(ROOT, 'static/dict', language, 'LICENSE'),
      path.join(TARGET, 'dictionaries', `${language}.txt`)
    )
  }

  const electron = path.join(ROOT, 'node_modules/electron')
  const chromiumLicenses = path.join(electron, 'dist/LICENSES.chromium.html')
  if (!fs.existsSync(chromiumLicenses)) {
    // Electron does not download its files before the first use
    execFileSync(process.execPath, [path.join(electron, 'install.js')], { stdio: 'inherit' })
  }
  fs.copyFileSync(path.join(electron, 'LICENSE'), path.join(TARGET, 'electron.txt'))
  fs.copyFileSync(chromiumLicenses, path.join(TARGET, 'chromium.html'))
}

module.exports = { collectLicenses }

if (require.main === module) {
  collectLicenses()
}
