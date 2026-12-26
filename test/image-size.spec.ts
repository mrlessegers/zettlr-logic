/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Image size tests
 * CVM-Role:        TESTING
 * License:         GNU GPL v3
 *
 * Description:     This file tests a component of Helios Writer.
 *
 * END HEADER
 */

import { deepStrictEqual, strictEqual } from 'assert'
import { matchImageAttributes, readImageSize, writeImageWidth } from '../source/common/pandoc-util/image-size'

describe('Image sizes', function () {
  const matches: Array<[string, string]> = [
    [ '{width=50%} and text', '{width=50%}' ],
    [ '{: style="width:300px"}', '{: style="width:300px"}' ],
    [ '{: .wide}', '{: .wide}' ],
    [ ' {width=50%}', '' ],
    [ '{not attributes}', '' ],
    [ ' text', '' ]
  ]
  for (const [ input, expected ] of matches) {
    it(`finds the attributes in ${input}`, () => { strictEqual(matchImageAttributes(input), expected) })
  }

  const sizes: Array<[string, string|undefined, string|undefined]> = [
    [ '', undefined, undefined ],
    [ '{width=50%}', '50%', undefined ],
    [ '{width=300 height=2in}', '300px', '2in' ],
    [ '{width=1\\textwidth}', undefined, undefined ],
    [ '{: style="width:300px"}', '300px', undefined ],
    [ '{: style="border: 0; width: 20em;"}', '20em', undefined ],
    [ '{: style="max-width:300px"}', undefined, undefined ],
    [ '{: width="300"}', '300px', undefined ]
  ]
  for (const [ input, width, height ] of sizes) {
    it(`reads the size from "${input}"`, () => { deepStrictEqual(readImageSize(input), { width, height }) })
  }

  const writes: Array<[string, string|undefined, boolean, string]> = [
    [ '', '50%', false, '{width=50%}' ],
    [ '', '300px', true, '{: style="width:300px"}' ],
    [ '', undefined, true, '' ],
    [ '{width=50%}', undefined, false, '' ],
    [ '{: style="width:300px"}', undefined, true, '' ],
    [ '{#fig:a .b width=50% height=3cm}', '25%', false, '{#fig:a .b width=25%}' ],
    [ '{#fig:a width=50%}', undefined, false, '{#fig:a}' ],
    [ '{: .left style="border:0; width:3em"}', '200px', true, '{: .left style="width:200px; border:0"}' ],
    // The other kind of document
    [ '{width=50%}', '300px', true, '{: style="width:300px"}' ],
    [ '{: style="width:300px"}', '50%', false, '{width=50%}' ]
  ]
  for (const [ input, width, kramdown, expected ] of writes) {
    it(`changes "${input}" to "${expected}"`, () => { strictEqual(writeImageWidth(input, width, kramdown), expected) })
  }
})
