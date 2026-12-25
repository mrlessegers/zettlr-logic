/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        adoptUserData function
 * CVM-Role:        Utility
 * License:         GNU GPL v3
 *
 * Description:     Until it got its own name, this app kept its settings in the
 *                  folder of the official Zettlr. This function copies them to
 *                  the folder of this app.
 *
 * END HEADER
 */

import { cpSync, existsSync, mkdirSync, readFileSync } from 'fs'
import path from 'path'

// Everything the user can set or create. The rest are caches and logs. The
// config comes last, because its presence marks the copy as complete.
const USER_DATA = [
  'custom.css', 'defaults', 'dict', 'documents.yaml', 'lang', 'lua-filter',
  'snippets', 'stats.json', 'tags.json', 'targets.json', 'user.dic',
  'window_state.yml', 'config.json'
]

/**
 * Copies the user's settings from an earlier version of this app. Does nothing
 * if this app already has settings, or if the old folder has only been used by
 * the official Zettlr. The old folder remains unchanged.
 *
 * @param   {string}   oldFolder  The folder used by earlier versions
 * @param   {string}   newFolder  The folder of this app
 *
 * @return  {boolean}             Whether the settings have been copied
 */
export function adoptUserData (oldFolder: string, newFolder: string): boolean {
  const oldConfig = path.join(oldFolder, 'config.json')
  if (existsSync(path.join(newFolder, 'config.json')) || !existsSync(oldConfig)) {
    return false
  }

  try {
    // Only this modified version has settings for the logic checker.
    const config = JSON.parse(readFileSync(oldConfig, 'utf-8'))
    if (config?.editor?.lint?.logic === undefined) {
      return false
    }

    mkdirSync(newFolder, { recursive: true })
    for (const name of USER_DATA) {
      const source = path.join(oldFolder, name)
      if (existsSync(source)) {
        cpSync(source, path.join(newFolder, name), { recursive: true })
      }
    }
    return true
  } catch (err: unknown) {
    console.error('[Application] Could not copy the settings of the previous version', err)
    return false
  }
}
