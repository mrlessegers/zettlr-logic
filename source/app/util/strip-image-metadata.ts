/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        stripImageMetadata
 * CVM-Role:        Utility Function
 * License:         GNU GPL v3
 *
 * Description:     Removes hidden details from photos before they go on a website, such
 *                  as the place where a phone took them. The picture itself is not
 *                  changed, and neither are its colors or its rotation.
 *
 * END HEADER
 */

const PNG_SIGNATURE = [ 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A ]
/** Exif, and the three chunks for text */
const PNG_METADATA = [ 'eXIf', 'tEXt', 'zTXt', 'iTXt' ]

function ascii (data: Buffer, start: number, length: number): string {
  return data.toString('latin1', start, start + length)
}

/** Reads the rotation (1-8) from the contents of an Exif segment */
function readOrientation (exif: Buffer): number {
  const tiff = exif.subarray(6) // After "Exif\0\0"
  const isLittleEndian = ascii(tiff, 0, 2) === 'II'
  const u16 = (pos: number): number => isLittleEndian ? tiff.readUInt16LE(pos) : tiff.readUInt16BE(pos)
  const u32 = (pos: number): number => isLittleEndian ? tiff.readUInt32LE(pos) : tiff.readUInt32BE(pos)

  try {
    const directory = u32(4)
    for (let i = 0; i < u16(directory); i++) {
      const entry = directory + 2 + i * 12
      if (u16(entry) === 0x0112) {
        const value = u16(entry + 8)
        return value >= 1 && value <= 8 ? value : 1
      }
    }
  } catch (_err) {
    // Damaged, so there is no rotation to keep
  }
  return 1
}

/** Creates an Exif segment that contains the rotation and nothing else */
function orientationSegment (orientation: number): Buffer {
  return Buffer.from([
    0xFF, 0xE1, 0x00, 0x22, // Marker and length
    0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // "Exif\0\0"
    0x4D, 0x4D, 0x00, 0x2A, 0x00, 0x00, 0x00, 0x08, // Big-endian TIFF header
    0x00, 0x01, // One entry: tag, type (short), count, value
    0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, orientation, 0x00, 0x00,
    0x00, 0x00, 0x00, 0x00 // No further directory
  ])
}

function stripJPEG (data: Buffer): Buffer {
  const kept: Buffer[] = []
  let orientation = 1
  let pos = 2

  while (pos < data.length) {
    const start = pos
    if (data[pos] !== 0xFF) {
      throw new Error('Expected a JPEG marker')
    }
    while (data[pos] === 0xFF) {
      pos++ // Markers can be padded
    }
    const marker = data[pos++]

    if (marker === 0xD9) {
      // Phones append further pictures after the end, with their own details
      kept.push(Buffer.from([ 0xFF, 0xD9 ]))
      const rotation = orientation !== 1 ? [orientationSegment(orientation)] : []
      return Buffer.concat([ data.subarray(0, 2), ...rotation, ...kept ])
    }

    pos += data.readUInt16BE(pos)
    if (marker === 0xDA) {
      // The compressed picture follows, up to the next real marker
      while (pos < data.length && (data[pos] !== 0xFF || data[pos + 1] === 0x00 || (data[pos + 1] >= 0xD0 && data[pos + 1] <= 0xD7))) {
        pos++
      }
    }

    const segment = data.subarray(start, pos)
    const isApp = marker >= 0xE0 && marker <= 0xEF
    if (marker === 0xE1 && segment.includes('Exif\0\0')) {
      orientation = readOrientation(segment.subarray(segment.indexOf('Exif\0\0')))
    }
    // Decoders need these: JFIF, color profiles, and Adobe's color transform
    const isNeeded = marker === 0xE0 || (marker === 0xE2 && segment.includes('ICC_PROFILE\0')) || marker === 0xEE
    if ((!isApp && marker !== 0xFE) || isNeeded) {
      kept.push(segment)
    }
  }
  throw new Error('Unexpected end of JPEG')
}

function stripPNG (data: Buffer): Buffer {
  const kept = [data.subarray(0, 8)]
  for (let pos = 8; pos < data.length;) {
    const end = pos + 12 + data.readUInt32BE(pos)
    const type = ascii(data, pos + 4, 4)
    if (!PNG_METADATA.includes(type)) {
      kept.push(data.subarray(pos, end))
    }
    if (type === 'IEND') {
      break
    }
    pos = end
  }
  return Buffer.concat(kept)
}

function stripWebP (data: Buffer): Buffer {
  const kept = [Buffer.from(data.subarray(0, 12))]
  for (let pos = 12; pos + 8 <= data.length;) {
    const size = data.readUInt32LE(pos + 4)
    const end = pos + 8 + size + size % 2
    const type = ascii(data, pos, 4)
    if (type !== 'EXIF' && type !== 'XMP ') {
      const chunk = Buffer.from(data.subarray(pos, end))
      if (type === 'VP8X') {
        chunk[8] &= ~0b1100 // Do not announce the removed chunks
      }
      kept.push(chunk)
    }
    pos = end
  }
  const stripped = Buffer.concat(kept)
  stripped.writeUInt32LE(stripped.length - 8, 4)
  return stripped
}

/**
 * Removes the metadata from a JPEG, PNG, or WebP image. Other formats, and files
 * that are damaged, are returned as they are.
 *
 * @param   {Uint8Array}  image  The contents of the file
 *
 * @return  {Uint8Array}         The contents without metadata
 */
export function stripImageMetadata (image: Uint8Array): Uint8Array {
  const data = Buffer.from(image.buffer, image.byteOffset, image.byteLength)
  try {
    if (data[0] === 0xFF && data[1] === 0xD8) {
      return stripJPEG(data)
    } else if (PNG_SIGNATURE.every((byte, i) => data[i] === byte)) {
      return stripPNG(data)
    } else if (ascii(data, 0, 4) === 'RIFF' && ascii(data, 8, 4) === 'WEBP') {
      return stripWebP(data)
    }
  } catch (_err) {
    // Rather an image with metadata than none
  }
  return image
}
