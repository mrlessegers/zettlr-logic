/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Blog post utilities
 * CVM-Role:        Utility
 * License:         GNU GPL v3
 *
 * Description:     Functions to create and publish posts of a Jekyll blog.
 *
 * END HEADER
 */

import type { PostFields } from '@common/modules/blog/types'
import { parse as parseYAML } from 'yaml'

const FRONT_MATTER_RE = /^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?)(\r?\n---[ \t]*(?:\r?\n|$))/
const POST_NAME_RE = /^(\d{4})-(\d{2})-(\d{2})-(.+)\.(?:md|markdown)$/i

const DEFAULT_TEMPLATE = `---
layout: post
title:
date:
categories:
thumbnail:
thumbnail_size:
thumbnail_caption:
---

`

/** Returns the file name part for a title */
export function slugify (title: string): string {
  return title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '')
}

/** Formats a date as YYYY-MM-DD in the local time zone */
export function toISODate (date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Parses the header of a post. Returns an empty object if there is none. */
export function readFrontMatter (content: string): Record<string, unknown> {
  const match = FRONT_MATTER_RE.exec(content)
  if (match === null) {
    return {}
  }

  try {
    const data = parseYAML(match[2])
    return typeof data === 'object' && data !== null && !Array.isArray(data) ? data : {}
  } catch (_err) {
    return {}
  }
}

/** Reads the categories of a post, which may be a list or separated by spaces */
export function readCategories (frontMatter: Record<string, unknown>): string[] {
  const { categories } = frontMatter
  if (Array.isArray(categories)) {
    return categories.filter(c => typeof c === 'string')
  }
  return typeof categories === 'string' ? categories.split(/\s+/).filter(c => c !== '') : []
}

/** Reads the details of a post from its header */
export function readPostFields (content: string): PostFields {
  const data = readFrontMatter(content)
  const text = (key: string): string => {
    const value = data[key]
    return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
  }

  return {
    title: text('title'),
    title_fil: text('title_fil'),
    date: text('date').slice(0, 10),
    categories: readCategories(data),
    // Obsidian writes [[still.jpg]], which YAML reads as a list without quotes
    thumbnail: Array.isArray(data.thumbnail) ? `[[${String(data.thumbnail.flat().join(''))}]]` : text('thumbnail'),
    thumbnail_size: text('thumbnail_size'),
    thumbnail_caption: text('thumbnail_caption'),
    thumbnail_caption_fil: text('thumbnail_caption_fil')
  }
}

/** Formats a value for the header */
function toYAML (key: keyof PostFields, value: string|string[]): string {
  if (Array.isArray(value)) {
    const items = value.map(item => /^[\w-]+$/.test(item) ? item : JSON.stringify(item))
    return items.length > 1 ? `[${items.join(', ')}]` : items.join('')
  } else if (value === '' || key === 'date' || key === 'thumbnail_size' || (key === 'thumbnail' && /^\/[\w/.-]+$/.test(value))) {
    return value
  }
  // Titles and captions often contain characters with a special meaning
  return JSON.stringify(value)
}

/**
 * Changes the details in the header of a post. Everything else in the header
 * remains as it is, including the formatting of details that did not change.
 */
export function updatePostFields (content: string, fields: PostFields): string {
  if (!FRONT_MATTER_RE.test(content)) {
    content = `---\nlayout: post\n---\n\n${content}`
  }

  const current = readPostFields(content)
  return content.replace(FRONT_MATTER_RE, (_match, start: string, header: string, end: string) => {
    const lines = header.split(/\r?\n/)
    let insertAt = lines.length
    for (const key of Object.keys(current) as Array<keyof PostFields>) {
      const idx = lines.findIndex(line => line.startsWith(`${key}:`))
      if (String(current[key]) === String(fields[key])) {
        continue
      }

      const line = `${key}: ${toYAML(key, fields[key])}`.trimEnd()
      if (idx === -1) {
        lines.splice(insertAt++, 0, line)
        continue
      }

      // The value may span several lines, e.g., a list
      let next = idx + 1
      while (next < lines.length && /^(?:\s+\S|- )/.test(lines[next])) {
        next++
      }
      lines.splice(idx, next - idx, line)
      insertAt = lines.length
    }
    return start + lines.join(start.endsWith('\r\n') ? '\r\n' : '\n') + end
  })
}

/**
 * Creates the text of a new post. Uses the blog's own Templater template for
 * Obsidian, if there is one, so that posts from both apps look the same.
 */
export function renderNewPost (template: string|undefined, fields: PostFields): string {
  // The template starts with a script that asks for the title. The other
  // placeholders are for the title and date, which we write ourselves.
  const text = template
    ?.replace(/^\s*<%\*[\s\S]*?%>\r?\n?/, '')
    .replace(/"?<%\s*(?:safeTitle|date)\s*%>"?/g, '')
  const usable = text !== undefined && !text.includes('<%') && FRONT_MATTER_RE.test(text)
  return updatePostFields(usable ? text : DEFAULT_TEMPLATE, fields)
}

/**
 * Changes the header of a draft so that the website shows the post.
 *
 * @param   {string}  content  The text of the draft
 * @param   {string}  date     The new date, if it should change
 */
export function prepareForPublishing (content: string, date?: string): string {
  return content.replace(FRONT_MATTER_RE, (_match, start: string, header: string, end: string) => {
    const eol = start.endsWith('\r\n') ? '\r\n' : '\n'
    const lines = header.split(/\r?\n/).filter(line => !/^published:\s*(?:false|no|off)\b/i.test(line))
    if (date !== undefined) {
      const idx = lines.findIndex(line => /^date:/.test(line))
      if (idx > -1) {
        lines[idx] = `date: ${date}`
      } else {
        lines.push(`date: ${date}`)
      }
    }
    return start + lines.join(eol) + end
  })
}

/** Returns the file name for a published post, which must start with a date */
export function postFileName (draftName: string, title: string, date: string, changeDate: boolean): string {
  const match = POST_NAME_RE.exec(draftName)
  if (match !== null) {
    return changeDate ? `${date}-${match[4]}.md` : draftName
  }
  const slug = slugify(draftName.replace(/\.[^.]+$/, ''))
  return `${date}-${slug !== '' ? slug : slugify(title) || 'untitled'}.md`
}

/**
 * Determines the address of a post or page.
 *
 * @param   {Record}  config       The parsed _config.yml
 * @param   {string}  relPath      The path relative to the blog
 * @param   {Record}  frontMatter  The header of the post or page
 *
 * @return  {string|undefined}     The address, if it can be determined
 */
export function getPublicURL (config: Record<string, unknown>, relPath: string, frontMatter: Record<string, unknown>): string|undefined {
  if (typeof config.url !== 'string' || !/^https?:\/\//.test(config.url)) {
    return undefined
  }

  const root = config.url.replace(/\/+$/, '') + (typeof config.baseurl === 'string' ? config.baseurl : '')
  let permalink = typeof frontMatter.permalink === 'string' ? frontMatter.permalink : undefined
  const match = relPath.startsWith('_posts/') ? POST_NAME_RE.exec(relPath.slice(relPath.lastIndexOf('/') + 1)) : null

  if (match !== null) {
    const title = match[4]
    // The date in the header takes precedence over the one in the file name
    const date = typeof frontMatter.date === 'string' ? frontMatter.date.slice(0, 10) : ''
    const [ year, month, day ] = /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.split('-') : match.slice(1, 4)
    permalink = (permalink ?? (typeof config.permalink === 'string' ? config.permalink : ''))
      .replace(/:year/g, year)
      .replace(/:month/g, month)
      .replace(/:day/g, day)
      .replace(/:(?:title|slug)/g, () => encodeURIComponent(title))
  }

  if (permalink === undefined || !permalink.startsWith('/') || permalink.includes(':')) {
    return undefined // Unknown placeholders
  }
  return root + permalink
}

/** Whether a document mentions a file, e.g., as an image */
export function mentionsFile (content: string, filePath: string): boolean {
  const name = filePath.slice(filePath.lastIndexOf('/') + 1)
  return [ name, encodeURI(name), encodeURIComponent(name) ].some(variant => {
    // A mere substring is not enough: still.jpg is not in not-still.jpg
    const idx = content.indexOf(variant)
    return idx > -1 && content.split(variant).slice(0, -1).some(before => before === '' || /[/([\]"'\s:]$/.test(before))
  })
}
