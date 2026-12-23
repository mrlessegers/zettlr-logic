import { deepStrictEqual, strictEqual } from 'assert'
import { runLogicRules, splitSentences } from '../source/common/modules/logic-check/rules'
import { locateQuote } from '../source/common/modules/logic-check/locate-quote'

const FLAGGED: Array<[string, string]> = [
  [ 'correlation-causation', 'Screen time is correlated with low grades, therefore phones cause academic failure.' ],
  [ 'post-hoc', 'After the policy was introduced, scores rose; therefore the rise was caused by the policy.' ],
  [ 'slippery-slope', 'Allowing calculators will inevitably lead to students who cannot add.' ],
  [ 'false-dilemma', 'Schools must either ban phones or accept failure.' ],
  [ 'false-dilemma', 'There are only two options for policymakers.' ],
  [ 'appeal-to-ignorance', 'The theory has never been disproven, so it is valid.' ],
  [ 'bandwagon', 'Everyone knows that small classes work better.' ],
  [ 'vague-authority', 'Studies show that homework improves results.' ],
  [ 'appeal-to-tradition', 'Lectures have always been the way students learn.' ],
  [ 'ad-hominem', 'Their findings cannot be taken seriously because they are not teachers.' ],
  [ 'no-true-scotsman', 'No serious scholar rejects this view.' ],
  [ 'overclaim', 'This study proves the intervention works.' ],
  [ 'assumed-obvious', 'It is obvious that motivation matters.' ]
]

const SOUND = [
  'Studies show that homework improves results [@cooper2006].',
  'Studies show that homework improves results (Cooper, 2006).',
  'Screen time was associated with lower grades, but the design does not allow causal conclusions.',
  'After the interviews, the recordings were transcribed.',
  'Participants could take part either in person or online.',
  'All participants gave informed consent.',
  'One teacher said, "Everyone knows that small classes work better."',
  'The burden of proof lies with the claimant.',
  'There is no evidence that the groups differed at baseline.'
]

describe('Logic check', function () {
  for (const [ id, sentence ] of FLAGGED) {
    it(`flags ${id}: ${sentence}`, () => {
      deepStrictEqual(runLogicRules(sentence).map(m => m.rule.id), [id])
    })
  }

  for (const sentence of SOUND) {
    it(`does not flag: ${sentence}`, () => {
      deepStrictEqual(runLogicRules(sentence).map(m => m.rule.id), [])
    })
  }

  it('skips rules that are turned off', () => {
    strictEqual(runLogicRules('Everyone knows this.', ['bandwagon']).length, 0)
  })

  it('returns offsets into the whole text, across hard line breaks', () => {
    const text = 'A first sentence.\n\nBut everyone\nknows this.'
    const [match] = runLogicRules(text)
    strictEqual(text.slice(match.from, match.to), 'everyone\nknows')
  })

  it('does not split sentences at abbreviations', () => {
    strictEqual(splitSentences('Smith et al. found this. It holds, e.g. in schools.').length, 2)
  })

  it('locates quotes despite typographic differences', () => {
    const text = 'Intro. The “new” *policy*\nworked – mostly. End.'
    const range = locateQuote(text, 'The "new" policy worked - mostly.')
    strictEqual(text.slice(range?.from, range?.to), 'The “new” *policy*\nworked – mostly.')
    strictEqual(locateQuote(text, 'not in there'), undefined)
  })
})
