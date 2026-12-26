/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Saving images tests
 * CVM-Role:        TESTING
 * License:         GNU GPL v3
 *
 * Description:     This file tests a component of Helios Writer.
 *
 * END HEADER
 */

import { deepStrictEqual, ok, strictEqual } from 'assert'
import { promises as fs } from 'fs'
import os from 'os'
import path from 'path'
import { stripImageMetadata } from '../source/app/util/strip-image-metadata'
import { writeUniqueFile } from '../source/app/util/write-unique-file'

function segment (marker: number, content: Buffer|string): Buffer {
  const data = Buffer.from(content as string, 'latin1')
  const length = Buffer.alloc(2)
  length.writeUInt16BE(data.length + 2)
  return Buffer.concat([ Buffer.from([ 0xFF, marker ]), length, data ])
}

/** An Exif segment in little-endian order with a rotation and a secret */
function exif (orientation: number): Buffer {
  return segment(0xE1, Buffer.concat([
    Buffer.from('Exif\0\0II*\0\x08\0\0\0\x01\0\x12\x01\x03\0\x01\0\0\0', 'latin1'),
    Buffer.from([ orientation, 0, 0, 0, 0, 0, 0, 0 ]),
    Buffer.from('GPS secret')
  ]))
}

const SOI = Buffer.from([ 0xFF, 0xD8 ])
// Includes a stuffed byte and a restart marker, which do not end the picture
const SCAN = Buffer.concat([ segment(0xDA, 'scan'), Buffer.from([ 1, 0xFF, 0x00, 2, 0xFF, 0xD0, 3 ]) ])
const EOI = Buffer.from([ 0xFF, 0xD9 ])

function pngChunk (type: string, content: string): Buffer {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(content.length)
  return Buffer.concat([ length, Buffer.from(type + content + 'CRC!', 'latin1') ])
}

function webpChunk (type: string, content: string): Buffer {
  const length = Buffer.alloc(4)
  length.writeUInt32LE(content.length)
  return Buffer.concat([ Buffer.from(type), length, Buffer.from(content + (content.length % 2 === 1 ? '\0' : ''), 'latin1') ])
}

function webp (...chunks: Buffer[]): Buffer {
  const content = Buffer.concat([ Buffer.from('WEBP'), ...chunks ])
  const length = Buffer.alloc(4)
  length.writeUInt32LE(content.length)
  return Buffer.concat([ Buffer.from('RIFF'), length, content ])
}

describe('stripImageMetadata()', function () {
  const jfif = segment(0xE0, 'JFIF\0')
  const profile = segment(0xE2, 'ICC_PROFILE\0colors')
  const table = segment(0xDB, 'table')

  it('keeps only what is needed to show a JPEG', () => {
    const photo = Buffer.concat([
      SOI, jfif, exif(1), segment(0xE1, 'http://ns.adobe.com/xap/1.0/\0secret'), profile,
      segment(0xE2, 'MPF\0secret'), segment(0xED, 'secret'), segment(0xFE, 'secret'), table, SCAN, EOI,
      SOI, exif(1), EOI // A second picture after the end
    ])
    deepStrictEqual(Buffer.from(stripImageMetadata(photo)), Buffer.concat([ SOI, jfif, profile, table, SCAN, EOI ]))
  })

  it('keeps the rotation of a JPEG', () => {
    const stripped = Buffer.from(stripImageMetadata(Buffer.concat([ SOI, exif(6), table, SCAN, EOI ])))
    ok(!stripped.includes('secret'))
    // The result contains a rotation that this function can read itself
    ok(stripped.includes(Buffer.from([ 0x01, 0x12, 0x00, 0x03, 0, 0, 0, 1, 0, 6 ])))
    deepStrictEqual(Buffer.from(stripImageMetadata(stripped)), stripped)
  })

  it('removes metadata from a PNG', () => {
    const signature = Buffer.from([ 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A ])
    const needed = [ pngChunk('IHDR', 'header'), pngChunk('iCCP', 'colors'), pngChunk('IDAT', 'picture') ]
    const end = pngChunk('IEND', '')
    const image = Buffer.concat([ signature, ...needed, pngChunk('eXIf', 'secret'), pngChunk('iTXt', 'secret'), end ])
    deepStrictEqual(Buffer.from(stripImageMetadata(image)), Buffer.concat([ signature, ...needed, end ]))
  })

  it('removes metadata from a WebP', () => {
    const image = webp(webpChunk('VP8X', '\x2C123456789'), webpChunk('VP8 ', 'odd'), webpChunk('EXIF', 'secret'), webpChunk('XMP ', 'secret'))
    deepStrictEqual(Buffer.from(stripImageMetadata(image)), webp(webpChunk('VP8X', '\x20123456789'), webpChunk('VP8 ', 'odd')))
  })

  it('returns other and damaged files as they are', () => {
    for (const data of [ Buffer.from('GIF89a'), Buffer.concat([ SOI, table ]), Buffer.from([ 0xFF, 0xD8, 0xFF, 0xE1 ]), Buffer.alloc(0) ]) {
      strictEqual(stripImageMetadata(data), data)
    }
  })
})

describe('writeUniqueFile()', function () {
  it('never overwrites a different file, and reuses the same one', async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'images-'))
    try {
      const dir = path.join(root, 'new', 'folder')
      const names: string[] = []
      for (const content of [ 'a', 'b', 'a', 'b' ]) {
        names.push(path.basename(await writeUniqueFile(dir, 'photo.jpg', Buffer.from(content))))
      }
      deepStrictEqual(names, [ 'photo.jpg', 'photo-2.jpg', 'photo.jpg', 'photo-2.jpg' ])
      strictEqual(await fs.readFile(path.join(dir, 'photo.jpg'), 'utf-8'), 'a')
    } finally {
      await fs.rm(root, { recursive: true })
    }
  })
})
