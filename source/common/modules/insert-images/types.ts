/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Types for inserting images
 * CVM-Role:        Model
 * License:         GNU GPL v3
 *
 * Description:     The messages exchanged between the editor, the command that saves
 *                  images, and the window that asks how to save them.
 *
 * END HEADER
 */

/** An image on disk, or one that only exists in memory (e.g., a screenshot) */
export type ImageSource = { path: string }|{ data: Uint8Array, name: string }

export interface InsertImagesRequest {
  /** The document that the images are inserted into */
  documentPath: string
  images: ImageSource[]
}

export interface ImageFile {
  /** The file name, including the extension */
  name: string
  data: Uint8Array
}

/** What the window needs to know */
export interface InsertImagesInfo {
  images: ImageFile[]
  /** The folder that the images are saved to, unless the user changes it */
  targetDir: string
  isBlog: boolean
}

/** What the user has chosen in the window */
export interface InsertImagesChoice {
  images: ImageFile[]
  targetDir: string
  /** The width in the text, or undefined for the original size */
  width?: string
}

/** File extensions of images that can be inserted */
export const IMAGE_EXTENSIONS = [ 'jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'svg', 'bmp', 'tif', 'tiff', 'heic', 'heif' ]

/**
 * The widths offered for images. Exported documents have a fixed page width, so
 * percentages work best there. On websites, a percentage would make images tiny
 * on phones, so these use pixels, which browsers limit to the screen.
 */
export function getImageWidths (isBlog: boolean): { small: string, medium: string, large: string } {
  return isBlog
    ? { small: '200px', medium: '300px', large: '500px' }
    : { small: '25%', medium: '50%', large: '75%' }
}
