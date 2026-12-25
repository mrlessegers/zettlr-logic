import { deepStrictEqual, ok, strictEqual } from 'assert'
import {
  getPublicURL,
  mentionsFile,
  postFileName,
  prepareForPublishing,
  readFrontMatter,
  readPostFields,
  renderNewPost,
  slugify,
  updatePostFields
} from '../source/app/service-providers/commands/blog/post'
import type { PostFields } from '../source/common/modules/blog/types'

const FIELDS: PostFields = {
  title: 'On "archives": $& and forgetting',
  title_fil: 'Tungkol sa sinupan: isang tala',
  date: '2026-12-25',
  categories: [ 'essays', 'theory-x-practice' ],
  thumbnail: '/assets/img/still.jpg',
  thumbnail_size: 'wide',
  thumbnail_caption: '*Vivre sa vie* (1962), dir. Jean-Luc Godard',
  thumbnail_caption_fil: 'mula sa *Vivre sa vie*'
}

const TEMPLATE = `<%*
const title = (await tp.system.prompt("Post title")) || "Untitled";
await tp.file.move("_drafts/" + title);
-%>
---
layout: post
title: "<% safeTitle %>"
date: <% date %>
categories: essays
thumbnail:
thumbnail_size:
thumbnail_caption:
mood: fromtemplate
---

`

describe('Blog posts', function () {
  it('creates file names', () => {
    strictEqual(slugify('  Filipiñana (2026): Ang "Pelikula"! '), 'filipinana-2026-ang-pelikula')
  })

  it('writes every detail so that it can be read again', () => {
    for (const template of [ undefined, TEMPLATE, '<% unknown() %>' ]) {
      const post = renderNewPost(template, FIELDS)
      deepStrictEqual(readPostFields(post), FIELDS)
      strictEqual(readFrontMatter(post).layout, 'post')
      ok(!post.includes('<%'))
    }
    strictEqual(readFrontMatter(renderNewPost(TEMPLATE, FIELDS)).mood, 'fromtemplate')
  })

  it('leaves out optional Filipino details, and keeps the other empty ones', () => {
    const post = renderNewPost(TEMPLATE, { ...FIELDS, categories: ['essays'], title_fil: '', thumbnail: '', thumbnail_size: '', thumbnail_caption: '', thumbnail_caption_fil: '' })
    ok(post.includes('\nthumbnail:\nthumbnail_size:\nthumbnail_caption:\n'))
    ok(!post.includes('_fil'))
  })

  it('changes only the details that are different', () => {
    const post = '---\r\nlayout: post\r\ntitle: Old title # note\r\ndate: 2025-12-08 03:00:13\r\ncategories:\r\n  - a\r\n  - b\r\nwordpress_url: https://example.com/?p=1\r\n---\r\ntitle: text\r\n'
    const fields = readPostFields(post)
    strictEqual(updatePostFields(post, fields), post)
    strictEqual(
      updatePostFields(post, { ...fields, categories: ['c'] }),
      post.replace('categories:\r\n  - a\r\n  - b', 'categories: c')
    )
  })

  it('makes a draft public', () => {
    const post = '---\ntitle: A\ndate: 2026-01-01\npublished: false\n---\npublished: false\n'
    strictEqual(prepareForPublishing(post), '---\ntitle: A\ndate: 2026-01-01\n---\npublished: false\n')
    strictEqual(prepareForPublishing(post, '2026-02-02'), '---\ntitle: A\ndate: 2026-02-02\n---\npublished: false\n')
  })

  it('names published posts', () => {
    strictEqual(postFileName('2026-01-01-a-b.md', 'A B', '2026-02-02', true), '2026-02-02-a-b.md')
    strictEqual(postFileName('2026-01-01-a-b.md', 'A B', '2026-01-01', false), '2026-01-01-a-b.md')
    strictEqual(postFileName('My note.md', 'A B', '2026-02-02', false), '2026-02-02-my-note.md')
  })

  it('determines the address of posts and pages', () => {
    const config = { url: 'https://example.com', baseurl: null, permalink: '/blog/:year/:title/' }
    strictEqual(getPublicURL(config, '_posts/2026-12-02-first.md', {}), 'https://example.com/blog/2026/first/')
    strictEqual(getPublicURL(config, '_posts/2025-12-02-first.md', { date: '2026-01-01 10:00' }), 'https://example.com/blog/2026/first/')
    strictEqual(getPublicURL(config, '_pages/log.md', { permalink: '/log/' }), 'https://example.com/log/')
    strictEqual(getPublicURL(config, '_pages/log.md', {}), undefined)
    strictEqual(getPublicURL({ ...config, permalink: '/:foo/' }, '_posts/2026-12-02-first.md', {}), undefined)
  })

  it('finds the images a post uses', () => {
    ok(mentionsFile('![](../assets/img/still.jpg)', 'assets/img/still.jpg'))
    ok(mentionsFile('![[still.jpg]]', 'assets/img/still.jpg'))
    ok(mentionsFile('![](/assets/img/my%20still.jpg)', 'assets/img/my still.jpg'))
    ok(!mentionsFile('![](/assets/img/not-still.jpg)', 'assets/img/still.jpg'))
  })
})
