/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Logic check types
 * CVM-Role:        Model
 * License:         GNU GPL v3
 *
 * Description:     Types shared between the main process (which contacts the
 *                  AI service) and the editor (which displays the findings).
 *
 * END HEADER
 */

export const FINDING_KINDS = [
  'fallacy',
  'non_sequitur',
  'missing_premise',
  'contradiction',
  'unsupported_claim',
  'overclaim'
] as const

export type FindingKind = typeof FINDING_KINDS[number]

/**
 * A single problem that the deep check found in an argument.
 */
export interface LogicFinding {
  /** The passage the finding refers to, copied from the text */
  quote: string
  kind: FindingKind
  /** The name of the fallacy or problem, e.g. "Post hoc" */
  name: string
  severity: 'major'|'minor'
  /** Why this is a problem in this specific passage */
  explanation: string
  /** What the author could do about it */
  suggestion: string
}

export interface LogicCheckRequest {
  text: string
}

export type LogicCheckResponse = { ok: true, findings: LogicFinding[], skippedParts: number } | { ok: false, error: string }

/**
 * A live rule the user has turned off
 */
export interface LogicIgnoredRuleEntry {
  name: string
  id: string
}

export const ARGUMENT_ROLES = [ 'claim', 'reason', 'evidence', 'objection', 'reply', 'gap' ] as const

export type ArgumentRole = typeof ARGUMENT_ROLES[number]

/**
 * One step of an argument. Main claims have no parent. All other steps refer to
 * the step that they support, dispute, or (for gaps) that needs them.
 */
export interface ArgumentNode {
  id: string
  parent: string|null
  role: ArgumentRole
  text: string
}

export interface ArgumentMapRequest {
  text: string
  /** The file that the text comes from. The map is saved next to it. */
  sourcePath: string
}

export type ArgumentMapResponse = { ok: true, path: string } | { ok: false, error: string }
