/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        locateQuote
 * CVM-Role:        Utility
 * License:         GNU GPL v3
 *
 * Description:     Finds a quoted passage in a text, tolerating differences in
 *                  whitespace, quotation marks, dashes, and emphasis markers.
 *
 * END HEADER
 */

/**
 * Normalizes a text and keeps track of where each character came from.
 */
function normalize (text: string): { value: string, offsets: number[] } {
  let value = ''
  const offsets: number[] = []

  for (let i = 0; i < text.length; i++) {
    let char = text[i]
    if (/[*_\\]/.test(char)) {
      continue
    } else if (/\s/.test(char)) {
      if (value.endsWith(' ')) {
        continue
      }
      char = ' '
    } else if (/[“”„«»]/.test(char)) {
      char = '"'
    } else if (/[‘’‚]/.test(char)) {
      char = "'"
    } else if (/[‐‑–—]/.test(char)) {
      char = '-'
    }
    value += char
    offsets.push(i)
  }

  return { value, offsets }
}

/**
 * Locates a quote in a text.
 *
 * @param   {string}  text   The text to search
 * @param   {string}  quote  The passage to find
 *
 * @return  {{ from: number, to: number }|undefined}  The range, or undefined
 */
export function locateQuote (text: string, quote: string): { from: number, to: number }|undefined {
  const needle = normalize(quote).value.trim()
  if (needle === '') {
    return undefined
  }

  const exact = text.indexOf(quote.trim())
  if (exact > -1) {
    return { from: exact, to: exact + quote.trim().length }
  }

  const { value, offsets } = normalize(text)
  const idx = value.indexOf(needle)
  if (idx === -1) {
    return undefined
  }

  return { from: offsets[idx], to: offsets[idx + needle.length - 1] + 1 }
}
