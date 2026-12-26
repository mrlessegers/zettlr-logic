/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Insert images utilities
 * CVM-Role:        Utility Functions
 * License:         GNU GPL v3
 *
 * Description:     Lets main save images, and inserts them into the document.
 *
 * END HEADER
 */

import type { EditorView } from '@codemirror/view'
import { trans } from '@common/i18n-renderer'
import { IMAGE_EXTENSIONS, type ImageSource, type InsertImagesRequest } from '@common/modules/insert-images/types'
import type { RequestFilesIPCAPI } from '@providers/windows'
import { configField } from './configuration'

const ipcRenderer = window.ipc

const imageRE = new RegExp(`\\.(?:${IMAGE_EXTENSIONS.join('|')})$`, 'i')

/** Whether a file is an image, judging by its name */
export function isImageFile (fileName: string): boolean {
  return imageRE.test(fileName)
}

/** Prepares a file that has been pasted or dropped */
export async function getImageSource (file: File): Promise<ImageSource> {
  const path = window.getPathForFile(file)
  return path !== undefined
    ? { path }
    : { name: file.name, data: new Uint8Array(await file.arrayBuffer()) }
}

/**
 * Saves images in the folder that fits the document, and inserts them. The user
 * can choose their size, or cancel.
 *
 * @param   {EditorView}     view    The editor
 * @param   {ImageSource[]}  images  The images
 * @param   {number}         pos     Where to insert them. Replaces the selection
 *                                   if this is not given.
 */
export async function insertImages (view: EditorView, images: ImageSource[], pos?: number): Promise<void> {
  if (images.length === 0) {
    return
  }

  const payload: InsertImagesRequest = {
    documentPath: view.state.field(configField).metadata.path,
    images
  }
  const tags: string[] = await ipcRenderer.invoke('application', { command: 'insert-images', payload })
  if (tags.length === 0) {
    return
  }

  const { main } = view.state.selection
  const from = Math.min(pos ?? main.from, view.state.doc.length)
  const to = pos !== undefined ? from : main.to
  // On an empty line, the image should not become a part of the text above it
  const line = view.state.doc.lineAt(from)
  const isBelowText = from === line.from && line.number > 1 && view.state.doc.line(line.number - 1).text.trim() !== ''
  const code = (isBelowText ? '\n' : '') + tags.join('\n\n')

  // The editor shows the code of an image instead of the image while the cursor
  // is next to it, so continue below the image if there is no more text
  const lastLine = view.state.doc.lineAt(to)
  const isEndOfLine = to === lastLine.to
  const hasEmptyLineBelow = lastLine.number < view.state.doc.lines && view.state.doc.line(lastLine.number + 1).length === 0
  const insert = isEndOfLine && !hasEmptyLineBelow ? code + '\n\n' : code
  view.dispatch({
    changes: { from, to, insert },
    selection: { anchor: from + insert.length + (isEndOfLine && hasEmptyLineBelow ? 1 : 0) },
    scrollIntoView: true,
    userEvent: 'input'
  })
  view.focus()
}

/** Asks the user for images on their computer, and inserts them */
export async function chooseAndInsertImages (view: EditorView): Promise<void> {
  const paths: string[] = await ipcRenderer.invoke('request-files', {
    filters: [{ name: trans('Images'), extensions: IMAGE_EXTENSIONS }],
    multiSelection: true
  } satisfies RequestFilesIPCAPI)
  await insertImages(view, paths.map(path => ({ path })))
}
