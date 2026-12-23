import { ok, strictEqual } from 'assert'
import { renderArgumentMap } from '../source/common/modules/logic-check/render-argument-map'
import type { ArgumentNode } from '../source/common/modules/logic-check/types'

const labels = { claim: 'Claim', reason: 'Reason', evidence: 'Evidence', objection: 'Objection', reply: 'Reply', gap: 'Gap' }

describe('Argument map', function () {
  it('renders a nested outline and a diagram', () => {
    const md = renderArgumentMap('Map', [
      { id: 'end', parent: null, role: 'claim', text: 'Bans "work" [@a2020]' },
      { id: 'r', parent: 'end', role: 'reason', text: 'Less\ndistraction' },
      { id: 'g', parent: 'r', role: 'gap', text: 'No baseline' }
    ], labels)

    ok(md.includes('- **Claim:** Bans "work" [@a2020]\n    - **Reason:** Less distraction\n        - **Gap:** No baseline\n'))
    ok(md.includes('n0["Claim: Bans \'work\' (@a2020)"]:::claim'))
    ok(md.includes('n1 --> n0'))
    ok(md.includes('n2 -.-> n1'))
  })

  it('keeps steps with a missing parent or circular parents', () => {
    const nodes: ArgumentNode[] = [
      { id: 'a', parent: 'nowhere', role: 'reason', text: 'Orphan' },
      { id: 'b', parent: 'c', role: 'reason', text: 'Circle one' },
      { id: 'c', parent: 'b', role: 'reason', text: 'Circle two' }
    ]
    const md = renderArgumentMap('Map', nodes, labels)
    for (const { text } of nodes) {
      strictEqual(md.split(`**Reason:** ${text}`).length, 2)
    }
  })
})
