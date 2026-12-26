/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        writeUniqueFile
 * CVM-Role:        Utility Function
 * License:         GNU GPL v3
 *
 * Description:     Saves a file without ever overwriting a different one.
 *
 * END HEADER
 */

import { promises as fs } from 'fs'
import path from 'path'

/**
 * Saves a file. If there is a different file with this name, this adds a number
 * to the name. If the very same file is there already, this uses it.
 *
 * @param   {string}      dir       The folder, which is created if necessary
 * @param   {string}      fileName  The preferred file name
 * @param   {Uint8Array}  data      The contents
 *
 * @return  {Promise<string>}       The absolute path to the file
 */
export async function writeUniqueFile (dir: string, fileName: string, data: Uint8Array): Promise<string> {
  await fs.mkdir(dir, { recursive: true })
  const { name, ext } = path.parse(fileName)
  for (let i = 1; ; i++) {
    const target = path.join(dir, `${name}${i > 1 ? `-${i}` : ''}${ext}`)
    try {
      await fs.writeFile(target, data, { flag: 'wx' })
      return target
    } catch (err: any) {
      if (err.code !== 'EEXIST') {
        throw err
      } else if ((await fs.readFile(target).catch(() => undefined))?.equals(data) === true) {
        return target
      }
    }
  }
}
