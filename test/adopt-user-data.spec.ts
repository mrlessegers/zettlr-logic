import { strictEqual, deepStrictEqual } from 'assert'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import path from 'path'
import { adoptUserData } from 'source/app/util/adopt-user-data'

const CONFIG = JSON.stringify({ editor: { lint: { logic: { active: true } } } })

describe('App#adoptUserData()', function () {
  let oldFolder: string
  let newFolder: string

  beforeEach(function () {
    const dir = mkdtempSync(path.join(tmpdir(), 'adopt-user-data-'))
    oldFolder = path.join(dir, 'old')
    newFolder = path.join(dir, 'new')
    mkdirSync(path.join(oldFolder, 'snippets'), { recursive: true })
    writeFileSync(path.join(oldFolder, 'snippets/a.tpl.md'), 'snippet')
    writeFileSync(path.join(oldFolder, 'Cookies'), 'cache')
  })

  it('copies the settings of earlier versions, but no caches', function () {
    writeFileSync(path.join(oldFolder, 'config.json'), CONFIG)
    strictEqual(adoptUserData(oldFolder, newFolder), true)
    strictEqual(readFileSync(path.join(newFolder, 'config.json'), 'utf-8'), CONFIG)
    strictEqual(readFileSync(path.join(newFolder, 'snippets/a.tpl.md'), 'utf-8'), 'snippet')
    strictEqual(existsSync(path.join(newFolder, 'Cookies')), false)
    strictEqual(existsSync(path.join(oldFolder, 'config.json')), true)
  })

  it('keeps existing settings', function () {
    writeFileSync(path.join(oldFolder, 'config.json'), CONFIG)
    mkdirSync(newFolder)
    writeFileSync(path.join(newFolder, 'config.json'), '{}')
    strictEqual(adoptUserData(oldFolder, newFolder), false)
    strictEqual(readFileSync(path.join(newFolder, 'config.json'), 'utf-8'), '{}')
  })

  it('ignores the settings of the official Zettlr, and missing or broken ones', function () {
    strictEqual(adoptUserData(oldFolder, newFolder), false)
    for (const content of [ '{"editor":{"lint":{}}}', '{', 'null' ]) {
      writeFileSync(path.join(oldFolder, 'config.json'), content)
      deepStrictEqual([ adoptUserData(oldFolder, newFolder), existsSync(newFolder) ], [ false, false ])
    }
  })
})
