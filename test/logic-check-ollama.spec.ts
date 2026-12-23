import { deepStrictEqual, ok, strictEqual } from 'assert'
import { splitIntoParts } from '../source/app/service-providers/commands/logic-check/ollama'

describe('Logic check: splitIntoParts()', function () {
  it('keeps a short text in one part', () => {
    deepStrictEqual(splitIntoParts('# A\n\nText.\n\n# B\n\nText.'), ['# A\n\nText.\n\n# B\n\nText.'])
  })

  it('prefers to split at headings', () => {
    const a = `# A\n\n${'a '.repeat(30)}\n\n`
    const b = `## B\n\n${'b '.repeat(30)}\n`
    deepStrictEqual(splitIntoParts(a + b, 100), [ a, b ])
  })

  it('splits long sections between paragraphs and sentences without losing text', () => {
    const text = `# A\n\n${'One sentence here. '.repeat(20)}\n\n${'Ünïcödé words. '.repeat(20)}\n\nEnd.`
    const parts = splitIntoParts(text, 200)
    strictEqual(parts.join(''), text)
    ok(parts.every(part => Buffer.byteLength(part) <= 200))
  })
})
