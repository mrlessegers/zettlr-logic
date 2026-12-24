/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Editor fonts
 * CVM-Role:        Utility function
 * Maintainer:      mrlessegers
 * License:         GNU GPL v3
 *
 * Description:     The fonts users can choose for the main editor, plus helpers
 *                  to turn a choice into CSS and to find installed fonts.
 *
 * END HEADER
 */

export type EditorFontCategory = 'serif'|'sans-serif'|'monospace'

export interface EditorFont {
  /** The display name. This is also what is being saved in the config. */
  name: string
  category: EditorFontCategory
  /** Names under which other operating systems ship the same typeface. */
  aliases?: string[]
}

export const EDITOR_FONTS: EditorFont[] = [
  { name: 'Baskerville', category: 'serif', aliases: ['Baskerville Old Face'] },
  { name: 'Cambria', category: 'serif' },
  { name: 'Charter', category: 'serif', aliases: ['Bitstream Charter'] },
  { name: 'Garamond', category: 'serif' },
  { name: 'Georgia', category: 'serif' },
  { name: 'Hoefler Text', category: 'serif' },
  { name: 'Palatino', category: 'serif', aliases: ['Palatino Linotype'] },
  { name: 'Times New Roman', category: 'serif' },
  { name: 'Arial', category: 'sans-serif' },
  { name: 'Avenir Next', category: 'sans-serif' },
  { name: 'Calibri', category: 'sans-serif' },
  { name: 'Gill Sans', category: 'sans-serif', aliases: ['Gill Sans MT'] },
  { name: 'Helvetica Neue', category: 'sans-serif' },
  { name: 'Optima', category: 'sans-serif' },
  { name: 'Verdana', category: 'sans-serif' },
  { name: 'American Typewriter', category: 'monospace' },
  { name: 'Consolas', category: 'monospace' },
  { name: 'Courier New', category: 'monospace' },
  { name: 'Menlo', category: 'monospace' },
  { name: 'Monaco', category: 'monospace' }
]

/**
 * Returns the CSS `font-family` value for a font from the list. The value ends
 * in a generic family, so that a config which was copied from another computer
 * still yields a similar typeface if the font is missing there.
 *
 * @param   {string}            name  The font name, as saved in the config
 *
 * @return  {string|undefined}        The CSS value; undefined if the name is
 *                                    empty (= theme default) or unknown.
 */
export function getFontStack (name: string): string|undefined {
  const font = EDITOR_FONTS.find(f => f.name === name)
  if (font === undefined) {
    return undefined
  }

  return [ font.name, ...(font.aliases ?? []) ]
    .map(family => `"${family}"`)
    .concat(font.category)
    .join(', ')
}

/**
 * Checks whether a font (or one of its aliases) is installed.
 *
 * NOTE: `document.fonts.check()` is of no use here, since it also returns true
 * for fonts that do not exist. Instead, we measure a text with two different
 * fallbacks: Only if the font is missing do the fallbacks shine through and
 * yield two different widths.
 *
 * @param   {EditorFont}                font     The font to check
 * @param   {(font: string) => number}  measure  Returns the width of a sample
 *                                               text for a CSS font-family
 *
 * @return  {boolean}                            Whether the font is installed
 */
export function isFontInstalled (font: EditorFont, measure: (fontFamily: string) => number): boolean {
  return [ font.name, ...(font.aliases ?? []) ].some(family => {
    return measure(`"${family}", monospace`) === measure(`"${family}", serif`)
  })
}

/**
 * Returns the names of all fonts from the list that are installed on this
 * computer. Only works in renderer processes.
 *
 * @return  {Set<string>}  The names of the installed fonts
 */
export function getInstalledFonts (): Set<string> {
  const context = document.createElement('canvas').getContext('2d')
  if (context === null) {
    // Without the ability to measure, do not lock users out of any font.
    return new Set(EDITOR_FONTS.map(font => font.name))
  }

  const measure = (fontFamily: string): number => {
    context.font = `72px ${fontFamily}`
    return context.measureText('mmmmmmmmmmlli').width
  }

  return new Set(EDITOR_FONTS.filter(font => isFontInstalled(font, measure)).map(font => font.name))
}
