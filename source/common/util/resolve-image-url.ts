/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Image URL utilities
 * CVM-Role:        Utility Function
 * License:         GNU GPL v3
 *
 * Description:     Finds the image that a document shows. In a Jekyll blog, addresses
 *                  such as /assets/img/still.jpg start at the folder of the blog.
 *
 * END HEADER
 */

import makeValidUri from './make-valid-uri'
import { pathDirname } from './renderer-path-polyfill'

const BLOG_FOLDER_RE = /[\\/]_(?:posts|drafts|pages)[\\/]/g

/**
 * Finds the folder of the Jekyll blog that a post, draft, or page belongs to.
 * This only looks at the path, so that renderers can use it, too.
 */
export function getBlogRoot (documentPath: string): string|undefined {
  const match = [...documentPath.matchAll(BLOG_FOLDER_RE)].pop()
  return match !== undefined ? documentPath.slice(0, match.index) : undefined
}

/** Whether the document is a post, draft, or page of a Jekyll blog */
export function isBlogDocument (documentPath: string): boolean {
  return getBlogRoot(documentPath) !== undefined
}

/**
 * Resolves the address of an image as it is written in a document.
 *
 * @param   {string}  documentPath  The absolute path to the document
 * @param   {string}  imageUrl      The address
 *
 * @return  {string}                An absolute URL that the app can load
 */
export function resolveImageUrl (documentPath: string, imageUrl: string): string {
  if (/^data:[a-zA-Z0-9/;=]+(?:;base64){0,1},.+/.test(imageUrl)) {
    return imageUrl
  }

  const blogRoot = getBlogRoot(documentPath)
  if (blogRoot !== undefined && /^<?\/assets\//.test(imageUrl)) {
    return makeValidUri(imageUrl.replace(/^(<?)\//, '$1./'), blogRoot)
  }
  return makeValidUri(imageUrl, pathDirname(documentPath))
}
