/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Types for blogging and publishing
 * CVM-Role:        Model
 * License:         GNU GPL v3
 *
 * Description:     The messages exchanged between the main window and the blog
 *                  command.
 *
 * END HEADER
 */

/** A file that differs from the last commit */
export interface ChangedFile {
  /** Path relative to the root of the repository, with forward slashes */
  path: string
  /** Whether the current document uses this file, e.g., as an image */
  usedByDocument: boolean
}

/**
 * What the current document is:
 *
 * - draft: A post that the website leaves out, because of its folder or header
 * - live: A post or page of a blog that is (or will be) on the website
 * - file: Any other file in a Git repository
 */
export type PublishableKind = 'draft'|'live'|'file'

export interface PublishStatus {
  kind: PublishableKind
  /** The title of the post, or the file name */
  title: string
  /** The path of the document, relative to the repository */
  path: string
  /** Whether the document itself has changes that are not committed yet */
  documentChanged: boolean
  /** The date in the post's header, if any (YYYY-MM-DD) */
  date?: string
  /** All other changed files in the repository */
  otherChanges: ChangedFile[]
  /** A readable name of the repository, e.g., owner/name */
  repository: string
  branch: string
  /** The number of commits that are not on the server yet */
  unpushedCommits: number
}

export interface PublishStatusRequest {
  filePath: string
}

export interface PublishRequest {
  filePath: string
  /**
   * - publish: Put a draft on the website
   * - save: Send the document as it is
   * - pull: Only get the newest changes from the server
   */
  mode: 'publish'|'save'|'pull'
  /** Whether to give a draft today's date when publishing it */
  useToday: boolean
  /** Other files to include, relative to the repository */
  include: string[]
  windowId: string
  leafId?: string
}

export interface PublishResult {
  message: string
  /** Where the post or page appears, if this is known */
  url?: string
}

export const THUMBNAIL_SIZES = [ '', 'full', 'wide', 'left', 'right' ] as const

/** The details in the header of a post */
export interface PostFields {
  title: string
  /** The title of the Filipino version of the post */
  title_fil: string
  /** YYYY-MM-DD */
  date: string
  categories: string[]
  /** Address of the lead image on the website, e.g., /assets/img/still.jpg */
  thumbnail: string
  /** One of THUMBNAIL_SIZES, or whatever else is in the post already */
  thumbnail_size: string
  thumbnail_caption: string
  thumbnail_caption_fil: string
}

export interface BlogInfoRequest {
  /** The active document, if any */
  filePath?: string
}

export interface BlogInfo {
  root: string
  name: string
  /** Categories used in existing posts, the most frequent ones first */
  categories: string[]
  /** The details of the active document, if it is a post of this blog */
  post?: PostFields
}

export interface NewPostRequest {
  root: string
  fields: PostFields
  windowId: string
  leafId?: string
}

export interface SavePostDetailsRequest {
  filePath: string
  fields: PostFields
}

export interface AddImageRequest {
  root: string
  imagePath: string
}

/** Wraps results so that error messages reach the user */
export type BlogResponse<T> = { ok: true, value: T }|{ ok: false, error: string }
