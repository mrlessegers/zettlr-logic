/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Logic check rules
 * CVM-Role:        Utility
 * License:         GNU GPL v3
 *
 * Description:     A small set of offline rules that flag wording which often
 *                  signals a fallacy. They look at phrasing, not at meaning,
 *                  so every message is worded as a prompt to double-check.
 *
 * END HEADER
 */

export interface LogicRule {
  id: string
  name: string
  message: string
  /** Matched against one sentence at a time. */
  pattern: RegExp
  /** If true, sentences that contain a citation are not flagged. */
  unlessCited?: boolean
}

export interface LogicRuleMatch {
  rule: LogicRule
  from: number
  to: number
}

export const LOGIC_RULES: LogicRule[] = [
  {
    id: 'correlation-causation',
    name: 'Correlation and causation',
    message: 'This sentence moves from a correlation to a cause. Could a third factor, chance, or reverse causation explain the link?',
    pattern: /\b(?:correlat(?:es?|ed|ion|ions)|associated with|association between)\b[^.!?]*\b(?:therefore|thus|hence|proves?|shows? that|means? that|which means)\b[^.!?]*\b(?:caus(?:es?|ed|ing)|leads? to|results? in|because of|due to)\b/i
  },
  {
    id: 'post-hoc',
    name: 'Post hoc (after, therefore because of)',
    message: 'This sentence seems to infer a cause from the order of events. What rules out other explanations?',
    pattern: /\b(?:after|following|ever since)\b[^.!?]*\b(?:therefore|thus|hence|so it|which proves|which shows)\b[^.!?]*\b(?:caus(?:e|es|ed)|because of|due to|responsible for)\b/i
  },
  {
    id: 'slippery-slope',
    name: 'Slippery slope',
    message: 'This presents a later outcome as unavoidable. Is each step between the first event and the outcome supported?',
    pattern: /\b(?:will|would) (?:inevitably|unavoidably|eventually|ultimately|only) (?:lead|result|end|cause|collapse|destroy)\b/i
  },
  {
    id: 'false-dilemma',
    name: 'False dilemma',
    message: 'This limits the options. Are there alternatives that a reader could raise?',
    pattern: /\b(?:there (?:are|is) only (?:two|one) (?:options?|choices?|alternatives?|possibilit(?:y|ies)|explanations?)|the only (?:possible |plausible )?(?:option|choice|alternative|explanation)|(?:we|one|they|society|governments?|schools?) must either\b[^.!?]*\bor)\b/i
  },
  {
    id: 'appeal-to-ignorance',
    name: 'Appeal to ignorance',
    message: 'A lack of evidence against a claim is not evidence for it. Is there direct support?',
    pattern: /\b(?:(?:has|have) (?:never|not) been (?:dis)?prove[nd]|(?:there is )?no evidence (?:that|against|to the contrary)|no one has (?:ever )?(?:dis)?prove[nd])\b[^.!?]*\b(?:therefore|thus|hence|so|must be|which means|which proves)\b/i
  },
  {
    id: 'bandwagon',
    name: 'Appeal to popularity',
    message: 'Many people holding a view does not make it true. Can you cite evidence for the claim itself?',
    pattern: /\b(?:everyone|everybody|most people|all people|nobody|no one) (?:already )?(?:knows?|agrees?|believes?|accepts?|thinks?|doubts?|disputes?|denies)\b/i
  },
  {
    id: 'vague-authority',
    name: 'Unnamed authority',
    message: 'This refers to research or experts without a citation. Which studies or authors do you mean?',
    pattern: /\b(?:studies|research|experts|scholars|scientists|researchers|the literature) (?:have |has )?(?:shows?|shown|proves?|proven|agrees?|agreed|suggests?|suggested|believes?|demonstrates?|demonstrated|confirms?|confirmed)\b/i,
    unlessCited: true
  },
  {
    id: 'appeal-to-tradition',
    name: 'Appeal to tradition',
    message: 'Long-standing practice does not by itself justify a claim. What else supports it?',
    pattern: /\b(?:has|have) always been (?:done|this way|the case|the way|accepted|practi[cs]ed)\b/i
  },
  {
    id: 'ad-hominem',
    name: 'Ad hominem',
    message: 'This seems to dismiss an argument because of who makes it. Can you address the argument itself?',
    pattern: /\b(?:can ?not|can't|should not|shouldn't) be (?:trusted|believed|taken seriously) (?:because|since|as) (?:he|she|they|the authors?|the critics?)\b/i
  },
  {
    id: 'no-true-scotsman',
    name: 'Loaded appeal to the reader',
    message: 'This pressures the reader to agree instead of giving a reason. What is the reason?',
    pattern: /\b(?:any (?:reasonable|rational|sensible|serious|educated) (?:person|reader|scholar|researcher)|no (?:true|real|serious|reasonable|credible) (?:scholar|scientist|researcher|person|academic))\b/i
  },
  {
    id: 'overclaim',
    name: 'Overclaiming',
    message: 'Research usually supports a claim and rarely proves it. Does your evidence justify wording this strong?',
    pattern: /\b(?:(?:this|these|our|my|the) (?:study|research|results?|findings?|data|analysis|evidence|dissertation|thesis)? ?(?:clearly |conclusively |definitively )?proves?|proves? (?:beyond (?:any |a )?doubt|conclusively|definitively)|without (?:a |any )?doubt|undoubtedly|unquestionably|undeniabl[ey]|irrefutabl[ey])\b/i
  },
  {
    id: 'assumed-obvious',
    name: 'Claim presented as obvious',
    message: 'Calling a claim obvious does not support it. Can you give the reason or a citation?',
    pattern: /\b(?:it is (?:obvious|self-evident|common knowledge|clear to (?:all|everyone))(?: that)?|obviously|needless to say|it goes without saying)\b/i,
    unlessCited: true
  }
]

// Pandoc citations ([@key], @key), footnotes, and typed "(Author, 2020)" or
// "Author (2020)" citations.
const CITATION_RE = /(?:^|[\s[;(-])@[\w{]|\[\^[^\]]+\]|\([^()]*\b(?:1[5-9]|20)\d{2}[a-z]?\b[^()]*\)/

const ABBREVIATIONS = /(?:\b(?:e\.g|i\.e|cf|vs|al|Dr|Mr|Mrs|Ms|Prof|St|Fig|No|p|pp|ca|etc|ed|eds|vol)|\b[A-Z])\.$/

/**
 * Splits a text into sentences, keeping their offsets.
 *
 * @param   {string}  text  The text
 *
 * @return  {Array}         The sentences
 */
export function splitSentences (text: string): Array<{ from: number, to: number }> {
  const sentences: Array<{ from: number, to: number }> = []
  let start = 0

  const push = (end: number): void => {
    if (text.slice(start, end).trim() !== '') {
      sentences.push({ from: start, to: end })
    }
    start = end
  }

  // A sentence ends at terminal punctuation (plus closing quotes or brackets)
  // followed by whitespace, or at a blank line.
  for (const match of text.matchAll(/[.!?]+["'”’)\]]*(?=\s)|\n[ \t]*\n/g)) {
    const end = match.index + match[0].length
    if (match[0].startsWith('.') && ABBREVIATIONS.test(text.slice(Math.max(start, match.index - 12), match.index + 1))) {
      continue
    }
    push(end)
  }

  push(text.length)
  return sentences
}

/**
 * Whether the given offset in a sentence is inside double quotation marks. The
 * author is not responsible for the logic of the people they quote.
 */
function isQuoted (sentence: string, offset: number): boolean {
  const before = sentence.slice(0, offset)
  const straight = (before.match(/"/g) ?? []).length
  const open = (before.match(/“/g) ?? []).length
  const close = (before.match(/”/g) ?? []).length
  return straight % 2 === 1 || open > close
}

/**
 * Runs the offline rules over a text.
 *
 * @param   {string}    text     The text to check
 * @param   {string[]}  ignored  IDs of rules to skip
 *
 * @return  {LogicRuleMatch[]}   The matches
 */
export function runLogicRules (text: string, ignored: string[] = []): LogicRuleMatch[] {
  const matches: LogicRuleMatch[] = []
  const rules = LOGIC_RULES.filter(rule => !ignored.includes(rule.id))

  for (const { from, to } of splitSentences(text)) {
    // Treat hard-wrapped lines as spaces (same length, so offsets stay valid)
    const sentence = text.slice(from, to).replace(/\s/g, ' ')
    const cited = CITATION_RE.test(sentence)

    for (const rule of rules) {
      if (rule.unlessCited === true && cited) {
        continue
      }

      const match = rule.pattern.exec(sentence)
      if (match !== null && !isQuoted(sentence, match.index)) {
        matches.push({ rule, from: from + match.index, to: from + match.index + match[0].length })
      }
    }
  }

  return matches
}
