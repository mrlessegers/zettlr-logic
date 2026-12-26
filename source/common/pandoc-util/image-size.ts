/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Image size utilities
 * CVM-Role:        Utility Function
 * License:         GNU GPL v3
 *
 * Description:     Reads and writes the code that sets the size of an image. Documents
 *                  use Pandoc's form, {width=50%}, which also works in Word exports.
 *                  Blogs built with Jekyll only understand the form of kramdown,
 *                  {: style="width:300px"}.
 *
 * END HEADER
 */

import { formatPandocAttributes, isAttributeContent, parsePandocAttributes } from './parse-pandoc-attributes'

export interface ImageSize {
  width?: string
  height?: string
}

const SIZE_RE = /^\d*\.?\d+(?:cm|mm|in|px|pt|pc|em|ex|ch|rem|vw|vh|vmin|vmax|%)$/i

/** Returns a size that works in CSS, or undefined (e.g., for 1\textwidth) */
function normalizeSize (size?: string): string|undefined {
  const trimmed = (size ?? '').trim().toLowerCase()
  if (/^\d+$/.test(trimmed)) {
    return trimmed + 'px'
  }
  return SIZE_RE.test(trimmed) ? trimmed : undefined
}

function parseStyle (style: string|undefined): Array<[string, string]> {
  return (style ?? '').split(';')
    .map(rule => rule.split(/:(.*)/s).map(part => part.trim()))
    .filter(([ key, value ]) => key !== '' && value !== undefined && value !== '')
    .map(([ key, value ]) => [ key.toLowerCase(), value ])
}

/** Whether the code uses the form of kramdown instead of Pandoc's */
export function isKramdown (attributes: string): boolean {
  return attributes.startsWith('{:')
}

/**
 * Finds the attributes at the start of the text that follows an image.
 *
 * @return  {string}  The attributes with their braces, or an empty string
 */
export function matchImageAttributes (textAfterImage: string): string {
  const match = /^\{:?([^{}\n]*)\}/.exec(textAfterImage)
  return match !== null && isAttributeContent(match[1]) ? match[0] : ''
}

function parse (attributes: string): ReturnType<typeof parsePandocAttributes> {
  return parsePandocAttributes(attributes.replace(/^\{:/, '{'))
}

/** Reads the size from the attributes of an image */
export function readImageSize (attributes: string): ImageSize {
  const { properties } = parse(attributes)
  const style = Object.fromEntries(parseStyle(properties?.style))
  return {
    width: normalizeSize(style.width ?? properties?.width),
    height: normalizeSize(style.height ?? properties?.height)
  }
}

/**
 * Sets the width of an image, and keeps all its other attributes. A height is
 * removed, since it would distort the image.
 *
 * @param   {string}            attributes  The current attributes, if any
 * @param   {string|undefined}  width       The width, or undefined for the
 *                                          original size
 * @param   {boolean}           kramdown    Whether to write kramdown's form
 *
 * @return  {string}                        The new attributes with their
 *                                          braces, or an empty string
 */
export function writeImageWidth (attributes: string, width: string|undefined, kramdown: boolean): string {
  const parsed = parse(attributes)
  const { style, ...properties } = parsed.properties ?? {}
  delete properties.width
  delete properties.height
  const rules = parseStyle(style).filter(([key]) => key !== 'width' && key !== 'height')

  if (kramdown && width !== undefined) {
    rules.unshift([ 'width', width ])
  }
  if (rules.length > 0) {
    properties.style = rules.map(rule => rule.join(':')).join('; ')
  }

  const parts = [formatPandocAttributes({ ...parsed, properties: undefined })]
  if (!kramdown && width !== undefined) {
    parts.push(`width=${width}`)
  }
  parts.push(formatPandocAttributes({ properties }))

  const content = parts.filter(part => part !== '').join(' ')
  if (content === '') {
    return ''
  }
  return kramdown ? `{: ${content}}` : `{${content}}`
}
