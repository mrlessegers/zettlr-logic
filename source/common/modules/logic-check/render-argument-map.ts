/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        renderArgumentMap
 * CVM-Role:        Utility
 * License:         GNU GPL v3
 *
 * Description:     Turns the steps of an argument into a Markdown note with an
 *                  indented outline and a Mermaid diagram. Both also work in
 *                  other Markdown apps, such as Obsidian.
 *
 * END HEADER
 */

import type { ArgumentNode, ArgumentRole } from './types'

const CLASS_DEFS = [
  'classDef claim fill:#1a5276,stroke:#1a5276,color:#ffffff',
  'classDef reason fill:#d6eaf8,stroke:#2e86c1,color:#111111',
  'classDef evidence fill:#d5f5e3,stroke:#239b56,color:#111111',
  'classDef objection fill:#fadbd8,stroke:#c0392b,color:#111111',
  'classDef reply fill:#e8daef,stroke:#7d3c98,color:#111111',
  'classDef gap fill:#fcf3cf,stroke:#b7950b,color:#111111,stroke-dasharray: 5 5'
]

/**
 * Arranges the nodes depth-first. Nodes whose parent is missing, or that only
 * refer to each other in a circle, are treated as main claims so that nothing
 * is silently lost.
 */
function arrange (nodes: ArgumentNode[]): Array<{ node: ArgumentNode, parent: ArgumentNode|undefined, depth: number }> {
  const result: Array<{ node: ArgumentNode, parent: ArgumentNode|undefined, depth: number }> = []
  const visited = new Set<ArgumentNode>()

  const visit = (node: ArgumentNode, parent: ArgumentNode|undefined, depth: number): void => {
    if (visited.has(node)) {
      return
    }
    visited.add(node)
    result.push({ node, parent, depth })
    for (const child of nodes.filter(n => n.parent === node.id)) {
      visit(child, node, depth + 1)
    }
  }

  const ids = new Set(nodes.map(n => n.id))
  for (const node of nodes.filter(n => n.parent === null || !ids.has(n.parent))) {
    visit(node, undefined, 0)
  }
  for (const node of nodes) {
    visit(node, undefined, 0)
  }
  return result
}

const oneLine = (text: string): string => text.replace(/\s+/g, ' ').trim()

/**
 * Renders the note
 *
 * @param   {string}                        title   The heading
 * @param   {ArgumentNode[]}                nodes   The steps of the argument
 * @param   {Record<ArgumentRole, string>}  labels  Display names of the roles
 *
 * @return  {string}                                The Markdown source
 */
export function renderArgumentMap (title: string, nodes: ArgumentNode[], labels: Record<ArgumentRole, string>): string {
  const arranged = arrange(nodes)

  const outline = arranged.map(({ node, depth }) => {
    return `${'    '.repeat(depth)}- **${labels[node.role]}:** ${oneLine(node.text)}`
  })

  // Generate our own IDs, since Mermaid reserves some words (such as "end")
  const mermaidId = new Map(arranged.map(({ node }, idx) => [ node, `n${idx}` ]))
  // Not every Mermaid renderer resolves escape codes in labels, so we replace
  // characters with a special meaning by similar ones instead.
  const escape = (text: string): string => oneLine(text)
    .replace(/["`]/g, "'")
    .replace(/[[{<]/g, '(')
    .replace(/[\]}>]/g, ')')
    .replace(/[#\\]/g, '')

  const boxes = arranged.map(({ node }) => {
    return `  ${mermaidId.get(node)}["${escape(labels[node.role])}: ${escape(node.text)}"]:::${node.role}`
  })
  const arrows = arranged
    .filter(({ parent }) => parent !== undefined)
    .map(({ node, parent }) => {
      const arrow = [ 'objection', 'gap' ].includes(node.role) ? '-.->' : '-->'
      return `  ${mermaidId.get(node)} ${arrow} ${mermaidId.get(parent!)}`
    })

  return [
    `# ${oneLine(title)}`,
    '',
    ...outline,
    '',
    '```mermaid',
    'flowchart RL',
    ...boxes,
    ...arrows,
    ...CLASS_DEFS.map(def => `  ${def}`),
    '```',
    ''
  ].join('\n')
}
