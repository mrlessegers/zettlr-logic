/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Editor font tests
 * CVM-Role:        TESTING
 * Maintainer:      mrlessegers
 * License:         GNU GPL v3
 *
 * Description:     This file contains tests for the editor font utilities.
 *
 * END HEADER
 */

import { strictEqual } from 'assert'
import { getFontStack, isFontInstalled } from 'source/common/util/editor-fonts'

describe('Utility#getFontStack()', function () {
  it('should include aliases and a generic fallback', function () {
    strictEqual(getFontStack('Palatino'), '"Palatino", "Palatino Linotype", serif')
    strictEqual(getFontStack('Menlo'), '"Menlo", monospace')
  })

  it('should return undefined for the default and for unknown fonts', function () {
    strictEqual(getFontStack(''), undefined)
    strictEqual(getFontStack('red; } body {'), undefined)
  })
})

describe('Utility#isFontInstalled()', function () {
  // Simulates a computer on which only Palatino Linotype is installed
  const measure = (fontFamily: string): number => {
    if (fontFamily.startsWith('"Palatino Linotype"')) {
      return 100
    }
    return fontFamily.endsWith('monospace') ? 80 : 90
  }

  it('should detect fonts by their name or an alias', function () {
    strictEqual(isFontInstalled({ name: 'Palatino Linotype', category: 'serif' }, measure), true)
    strictEqual(isFontInstalled({ name: 'Palatino', category: 'serif', aliases: ['Palatino Linotype'] }, measure), true)
  })

  it('should detect missing fonts', function () {
    strictEqual(isFontInstalled({ name: 'Optima', category: 'sans-serif' }, measure), false)
  })
})
