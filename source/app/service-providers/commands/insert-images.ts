/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        InsertImages command
 * CVM-Role:        <none>
 * License:         GNU GPL v3
 *
 * Description:     Saves images next to the document that they are inserted
 *                  into, or in the image folder of a blog, and returns the
 *                  Markdown code for them.
 *
 * END HEADER
 */

import { execFile } from 'child_process'
import { promises as fs } from 'fs'
import os from 'os'
import path from 'path'
import { promisify } from 'util'
import sanitize from 'sanitize-filename'
import { trans } from '@common/i18n-main'
import { showNativeNotification } from '@common/util/show-notification'
import { isBlogDocument } from '@common/util/resolve-image-url'
import { writeImageWidth } from '@common/pandoc-util/image-size'
import type { ImageFile, ImageSource, InsertImagesRequest } from '@common/modules/insert-images/types'
import type { AppServiceContainer } from 'source/app/app-service-container'
import { stripImageMetadata } from 'source/app/util/strip-image-metadata'
import { writeUniqueFile } from 'source/app/util/write-unique-file'
import { findEnclosingBlog, isInside } from './blog'
import { slugify } from './blog/post'
import ZettlrCommand from './zettlr-command'

/** The folder for images next to documents that do not belong to a blog */
const DEFAULT_FOLDER = 'zettlr.img'

export default class InsertImages extends ZettlrCommand {
  private running = false

  constructor (app: AppServiceContainer) {
    super(app, 'insert-images')
  }

  /**
   * Saves images, after asking the user how to do that.
   *
   * @return  {Promise<string[]>}  The Markdown code for each image. Empty if the
   *                               user has cancelled.
   */
  async run (evt: string, arg: InsertImagesRequest): Promise<string[]> {
    if (this.running) {
      return [] // There is a window open already
    }

    this.running = true
    try {
      return await this.insertImages(arg)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err)
      this._app.log.error(`[Application] Could not insert images: ${message}`, err)
      showNativeNotification(trans('Could not insert the image: %s', message))
      return []
    } finally {
      this.running = false
    }
  }

  private async insertImages ({ documentPath, images }: InsertImagesRequest): Promise<string[]> {
    const documentDir = path.dirname(documentPath)
    const blog = findEnclosingBlog(documentDir)
    const { defaultSaveImagePath } = this._app.config.get().editor
    // Websites can only show images from the folder of the blog
    const targetDir = blog !== undefined
      ? path.join(blog, 'assets', 'img')
      : path.resolve(documentDir, defaultSaveImagePath.trim() || DEFAULT_FOLDER)

    // Images that are in the right place already do not need a copy
    const homes = blog !== undefined ? [path.join(blog, 'assets')] : [ documentDir, targetDir ]
    const isInPlace = (image: ImageSource): image is { path: string } => {
      return 'path' in image && homes.some(home => isInside(home, image.path)) && !isHEIC(image.path)
    }

    const files = await Promise.all(images.filter(image => !isInPlace(image)).map(readImage))
    const saved: string[] = []
    let width: string|undefined

    if (files.length > 0) {
      const choice = await this._app.windows.showInsertImagesModal({
        images: files,
        targetDir,
        isBlog: blog !== undefined
      })
      if (choice === undefined) {
        return []
      }

      width = choice.width
      const dir = path.resolve(documentDir, choice.targetDir.trim() || targetDir)
      for (const [ i, { name, data }] of choice.images.entries()) {
        const fileName = getFileName(name, path.extname(files[i].name), blog !== undefined)
        saved.push(await writeUniqueFile(dir, fileName, blog !== undefined ? stripImageMetadata(data) : data))
      }
      this._app.log.info(`[Application] Saved images: ${saved.join(', ')}`)
    }

    const attributes = writeImageWidth('', width, blog !== undefined)
    return images.map(image => {
      const imagePath = isInPlace(image) ? image.path : saved.shift()!
      return `![](${getAddress(documentPath, imagePath, blog)})${attributes}`
    })
  }
}

function isHEIC (fileName: string): boolean {
  return /\.hei[cf]$/i.test(fileName)
}

async function readImage (image: ImageSource): Promise<ImageFile> {
  if ('path' in image) {
    const name = path.basename(image.path)
    return isHEIC(name)
      ? { name: name.replace(/\.\w+$/, '.jpg'), data: await convertHEIC(image.path) }
      : { name, data: await fs.readFile(image.path) }
  } else if (!isHEIC(image.name)) {
    return image
  }

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'insert-image-'))
  try {
    const source = path.join(dir, 'image.heic')
    await fs.writeFile(source, image.data)
    return await readImage({ path: source })
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
}

/** Turns a photo in Apple's format, which few other apps can show, into a JPEG */
async function convertHEIC (source: string): Promise<Uint8Array> {
  if (process.platform !== 'darwin') {
    throw new Error(trans('This photo is in the HEIC format, which only a Mac can convert. Please save it as a JPEG first.'))
  }

  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'insert-image-'))
  try {
    const target = path.join(dir, 'image.jpg')
    // This program is a part of macOS
    await promisify(execFile)('/usr/bin/sips', [ '-s', 'format', 'jpeg', '-s', 'formatOptions', '90', source, '--out', target ])
    return await fs.readFile(target)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
}

/** Turns what the user has entered into a valid file name with an extension */
function getFileName (name: string, extension: string, isBlog: boolean): string {
  const ext = extension.toLowerCase()
  const base = name.toLowerCase().endsWith(ext) ? name.slice(0, name.length - ext.length) : name
  const cleaned = isBlog ? slugify(base) : sanitize(base, { replacement: '-' }).trim()
  return (cleaned !== '' ? cleaned : 'image') + ext
}

/** Returns the address of an image as it should appear in the document */
function getAddress (documentPath: string, imagePath: string, blog: string|undefined): string {
  let address = path.relative(path.dirname(documentPath), imagePath)
  if (blog !== undefined && isBlogDocument(documentPath) && isInside(path.join(blog, 'assets'), imagePath)) {
    // The address of the post differs from its place in the folder of the blog,
    // so this must start at the root of the website
    address = '/' + path.relative(blog, imagePath)
  } else if (path.isAbsolute(address)) {
    return `<${address}>` // On a different drive (Windows)
  }
  // Parentheses would end the address too early
  return encodeURI(address.split(path.sep).join('/')).replace(/[()#?]/g, char => '%' + char.charCodeAt(0).toString(16))
}
