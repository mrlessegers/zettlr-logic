/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Image resizing utilities
 * CVM-Role:        Utility Function
 * License:         GNU GPL v3
 *
 * Description:     Makes photos smaller before they are saved.
 *
 * END HEADER
 */

import type { ImageFile } from '@common/modules/insert-images/types'

/**
 * The formats that can be saved again after resizing. Others would lose
 * something, e.g., the movement of a GIF.
 */
const MIME_TYPES: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp'
}

function getExtension (name: string): string {
  return name.slice(name.lastIndexOf('.') + 1).toLowerCase()
}

/** Returns a URL to show an image. Must be revoked if it is not needed anymore. */
export function createPreviewURL ({ name, data }: ImageFile): string {
  // Browsers detect the format of all images on their own, except for SVG
  const type = getExtension(name) === 'svg' ? 'image/svg+xml' : ''
  return URL.createObjectURL(new Blob([new Uint8Array(data)], { type }))
}

function isAnimatedWebP (data: Uint8Array): boolean {
  // The header of an extended WebP file has a flag for animations
  return String.fromCharCode(...data.subarray(12, 16)) === 'VP8X' && (data[20] & 0b10) !== 0
}

export function canResize ({ name, data }: ImageFile): boolean {
  const extension = getExtension(name)
  return extension in MIME_TYPES && !(extension === 'webp' && isAnimatedWebP(data))
}

/** Fits a size into a square, without making it larger */
export function fitInto (width: number, height: number, longestSide: number): { width: number, height: number } {
  const factor = Math.min(1, longestSide / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * factor)),
    height: Math.max(1, Math.round(height * factor))
  }
}

/** Makes an image smaller, unless it is small enough already */
export async function resizeImage (image: ImageFile, longestSide: number): Promise<ImageFile> {
  if (!canResize(image)) {
    return image
  }

  // This also applies the rotation that cameras only add as a note
  const bitmap = await createImageBitmap(new Blob([new Uint8Array(image.data)]))
  try {
    if (Math.max(bitmap.width, bitmap.height) <= longestSide) {
      return image
    }

    const { width, height } = fitInto(bitmap.width, bitmap.height, longestSide)
    const canvas = new OffscreenCanvas(width, height)
    const ctx = canvas.getContext('2d')!
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, 0, 0, width, height)
    const blob = await canvas.convertToBlob({ type: MIME_TYPES[getExtension(image.name)], quality: 0.9 })
    return { name: image.name, data: new Uint8Array(await blob.arrayBuffer()) }
  } finally {
    bitmap.close()
  }
}
