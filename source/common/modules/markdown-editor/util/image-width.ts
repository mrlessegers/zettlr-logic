/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Image width utilities
 * CVM-Role:        Utility Functions
 * License:         GNU GPL v3
 *
 * Description:     Reads and changes the attributes that follow an image in the
 *                  document.
 *
 * END HEADER
 */

import { syntaxTree } from '@codemirror/language'
import type { EditorState } from '@codemirror/state'
import type { EditorView } from '@codemirror/view'
import type { SyntaxNode } from '@lezer/common'
import { matchImageAttributes, writeImageWidth } from '@common/pandoc-util/image-size'
import { isBlogDocument } from '@common/util/resolve-image-url'
import { configField } from './configuration'

/** Finds the image that starts at a position */
export function getImageAt (state: EditorState, pos: number): SyntaxNode|undefined {
  let node: SyntaxNode|null = syntaxTree(state).resolve(pos, 1)
  while (node !== null && node.name !== 'Image') {
    node = node.parent // This starts with the exclamation mark
  }
  return node ?? undefined
}

/**
 * Returns the attributes of an image, including their braces.
 *
 * @param   {EditorState}  state     The editor state
 * @param   {number}       imageEnd  The end of the image
 */
export function getImageAttributes (state: EditorState, imageEnd: number): string {
  return matchImageAttributes(state.sliceDoc(imageEnd, state.doc.lineAt(imageEnd).to))
}

/**
 * Sets how wide an image is in the text.
 *
 * @param  {EditorView}        view   The editor
 * @param  {number}            pos    The start of the image
 * @param  {string|undefined}  width  The width, or undefined for the original
 */
export function setImageWidth (view: EditorView, pos: number, width: string|undefined): void {
  const { state } = view
  const node = getImageAt(state, pos)
  if (node === undefined) {
    return
  }

  const attributes = getImageAttributes(state, node.to)
  const insert = writeImageWidth(attributes, width, isBlogDocument(state.field(configField).metadata.path))
  view.dispatch({
    changes: { from: node.to, to: node.to + attributes.length, insert },
    userEvent: 'input'
  })
}
