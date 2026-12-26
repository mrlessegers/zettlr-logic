/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        resolveImageUrl tests
 * CVM-Role:        TESTING
 * License:         GNU GPL v3
 *
 * Description:     This file tests a component of Helios Writer.
 *
 * END HEADER
 */

import { strictEqual } from 'assert'
import { getBlogRoot, resolveImageUrl } from '../source/common/util/resolve-image-url'

describe('Utility#resolveImageUrl()', function () {
  const tests: Array<[string, string, string]> = [
    [ '/blog/_posts/a.md', '/assets/img/a.jpg', 'safe-file:///blog/assets/img/a.jpg' ],
    [ '/blog/_drafts/a.md', '/assets/img/a%20b.jpg', 'safe-file:///blog/assets/img/a%20b.jpg' ],
    [ '/blog/_pages/a.md', '../assets/img/a.jpg', 'safe-file:///blog/assets/img/a.jpg' ],
    [ '/blog/_posts/a.md', '/Users/me/a.jpg', 'safe-file:///Users/me/a.jpg' ],
    [ '/blog/_posts/a.md', 'https://example.com/assets/a.jpg', 'https://example.com/assets/a.jpg' ],
    [ '/thesis/a.md', '/assets/img/a.jpg', 'safe-file:///assets/img/a.jpg' ],
    [ '/thesis/a.md', 'zettlr.img/a.jpg', 'safe-file:///thesis/zettlr.img/a.jpg' ],
    [ '/thesis/a.md', 'data:image/png;base64,AAAA', 'data:image/png;base64,AAAA' ]
  ]
  for (const [ documentPath, url, expected ] of tests) {
    it(`resolves ${url} in ${documentPath}`, () => { strictEqual(resolveImageUrl(documentPath, url), expected) })
  }

  it('finds the folder of a blog on Windows', () => {
    strictEqual(getBlogRoot('C:\\Users\\me\\blog\\_posts\\2026\\a.md'), 'C:\\Users\\me\\blog')
  })
})
