/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Blog command
 * CVM-Role:        <none>
 * License:         GNU GPL v3
 *
 * Description:     Creates posts for a Jekyll blog, edits their details, and
 *                  publishes documents by committing them and sending them to a
 *                  server such as GitHub. Only runs when the user asks for it.
 *
 * END HEADER
 */

import { constants as FS_CONSTANTS, promises as fs } from 'fs'
import path from 'path'
import { parse as parseYAML } from 'yaml'
import { trans } from '@common/i18n-main'
import { showNativeNotification } from '@common/util/show-notification'
import isDir from '@common/util/is-dir'
import isFile from '@common/util/is-file'
import type { AppServiceContainer } from 'source/app/app-service-container'
import type {
  AddImageRequest,
  BlogInfo,
  BlogInfoRequest,
  BlogResponse,
  NewPostRequest,
  PublishRequest,
  PublishResult,
  PublishStatus,
  PublishStatusRequest,
  SavePostDetailsRequest
} from '@common/modules/blog/types'
import ZettlrCommand from '../zettlr-command'
import {
  assertIdentity,
  assertNothingInProgress,
  commitFiles,
  countUnpushedCommits,
  findRepository,
  GitError,
  listChangedFiles,
  pull,
  pullAndPush,
  type Repository
} from './git'
import {
  getPublicURL,
  mentionsFile,
  postFileName,
  prepareForPublishing,
  readCategories,
  readFrontMatter,
  readPostFields,
  renderNewPost,
  slugify,
  toISODate,
  updatePostFields
} from './post'

const DRAFTS = '_drafts'
const POSTS = '_posts'
const IMAGES = path.join('assets', 'img')
/** Prevents the website from being rebuilt when only a draft has changed */
const SKIP_BUILD = ' [skip ci]'

/**
 * An error whose message can be shown to the user
 */
class UserFacingError extends Error {}

/** Whether a folder contains a Jekyll blog */
export function isBlog (dir: string): boolean {
  return isFile(path.join(dir, '_config.yml')) && isDir(path.join(dir, POSTS))
}

/**
 * Finds the blog that a file or folder belongs to.
 */
export function findEnclosingBlog (startPath: string): string|undefined {
  let dir = startPath
  while (!isBlog(dir)) {
    const parent = path.dirname(dir)
    if (parent === dir) {
      return undefined
    }
    dir = parent
  }
  return dir
}

function isInside (dir: string, target: string): boolean {
  const relative = path.relative(dir, target)
  return relative === '' || (relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative))
}

/** Whether a file is a post or a draft of the given blog */
function isPost (root: string, filePath: string): boolean {
  return isInside(path.join(root, POSTS), filePath) || isInside(path.join(root, DRAFTS), filePath)
}

export default class Blog extends ZettlrCommand {
  private running = false

  constructor (app: AppServiceContainer) {
    super(app, [ 'blog-info', 'blog-new-post', 'blog-save-details', 'blog-add-image', 'publish-status', 'publish' ])
  }

  async run (evt: 'blog-info', arg: BlogInfoRequest): Promise<BlogResponse<BlogInfo|undefined>>
  async run (evt: 'blog-new-post', arg: NewPostRequest): Promise<BlogResponse<string>>
  async run (evt: 'blog-save-details', arg: SavePostDetailsRequest): Promise<BlogResponse<void>>
  async run (evt: 'blog-add-image', arg: AddImageRequest): Promise<BlogResponse<string>>
  async run (evt: 'publish-status', arg: PublishStatusRequest): Promise<BlogResponse<PublishStatus>>
  async run (evt: 'publish', arg: PublishRequest): Promise<BlogResponse<PublishResult>>
  async run (evt: string, arg: any): Promise<BlogResponse<unknown>> {
    try {
      switch (evt) {
        case 'blog-info': return { ok: true, value: await this.getBlogInfo(arg) }
        case 'blog-new-post': return { ok: true, value: await this.createPost(arg) }
        case 'blog-save-details': return { ok: true, value: await this.saveDetails(arg) }
        case 'blog-add-image': return { ok: true, value: await this.addImage(arg) }
        case 'publish-status': return { ok: true, value: await this.getStatus(arg) }
        default: return { ok: true, value: await this.publishAndNotify(arg) }
      }
    } catch (err: unknown) {
      this._app.log.error(`[Application] ${evt} failed: ${err instanceof Error ? err.message : String(err)}`)
      return { ok: false, error: this.describeError(err) }
    }
  }

  // BLOG POSTS

  /**
   * Looks for a blog, first around the active document, then in the workspaces.
   */
  private async getBlogInfo ({ filePath }: BlogInfoRequest): Promise<BlogInfo|undefined> {
    const { openWorkspaces, openFiles } = this._app.config.get().app
    const candidates = [ ...(filePath !== undefined ? [filePath] : []), ...openWorkspaces, ...openFiles ]
    let root: string|undefined
    for (const candidate of candidates) {
      root = findEnclosingBlog(candidate)
      if (root !== undefined) {
        break
      }
    }

    if (root === undefined) {
      return undefined
    }

    const counts = new Map<string, number>()
    for (const folder of [ POSTS, DRAFTS ]) {
      const dir = path.join(root, folder)
      const files = await fs.readdir(dir).catch(() => [])
      const headers = await Promise.all(files.filter(file => /\.(?:md|markdown)$/i.test(file)).map(async file => {
        return readFrontMatter(await fs.readFile(path.join(dir, file), 'utf-8').catch(() => ''))
      }))
      for (const category of headers.flatMap(readCategories)) {
        counts.set(category, (counts.get(category) ?? 0) + 1)
      }
    }

    return {
      root,
      name: path.basename(root),
      categories: [...counts].sort((a, b) => b[1] - a[1]).map(([category]) => category),
      post: filePath !== undefined && isPost(root, filePath)
        ? readPostFields(await this.readDocument(filePath))
        : undefined
    }
  }

  private async createPost ({ root, fields, windowId, leafId }: NewPostRequest): Promise<string> {
    if (!isBlog(root)) {
      throw new UserFacingError(trans('This folder does not contain a blog.'))
    }

    const title = fields.title.trim()
    if (title === '') {
      throw new UserFacingError(trans('Please enter a title.'))
    }

    const date = fields.date !== '' ? fields.date : toISODate(new Date())
    const template = await fs.readFile(path.join(root, '_templates', 'new-post.md'), 'utf-8').catch(() => undefined)
    const slug = slugify(title)
    const dir = path.join(root, DRAFTS)
    const target = path.join(dir, `${date}-${slug !== '' ? slug : 'untitled'}.md`)

    await fs.mkdir(dir, { recursive: true })
    try {
      // The flag makes this fail if the file exists, so we never overwrite
      await fs.writeFile(target, renderNewPost(template, { ...fields, title, date }), { flag: 'wx' })
    } catch (err: any) {
      if (err.code === 'EEXIST') {
        throw new UserFacingError(trans('You already have a draft with this title and date.'))
      }
      throw err
    }

    this.showFolder(dir)
    await this._app.documents.openFile(windowId, leafId, target, true)
    return target
  }

  private async saveDetails ({ filePath, fields }: SavePostDetailsRequest): Promise<void> {
    const title = fields.title.trim()
    if (title === '') {
      throw new UserFacingError(trans('Please enter a title.'))
    }
    await this.saveDocument(filePath)
    const content = await fs.readFile(filePath, 'utf-8')
    await this.replaceDocument(filePath, updatePostFields(content, { ...fields, title }))
  }

  /**
   * Makes an image available to the website.
   *
   * @return  {Promise<string>}  Its address on the website
   */
  private async addImage ({ root, imagePath }: AddImageRequest): Promise<string> {
    if (!isBlog(root)) {
      throw new UserFacingError(trans('This folder does not contain a blog.'))
    }

    let target = imagePath
    if (!isInside(path.join(root, 'assets'), imagePath)) {
      const { name, ext } = path.parse(imagePath)
      const slug = slugify(name)
      const baseName = slug !== '' ? slug : 'image'
      const image = await fs.readFile(imagePath)
      await fs.mkdir(path.join(root, IMAGES), { recursive: true })
      for (let i = 1; ; i++) {
        target = path.join(root, IMAGES, `${baseName}${i > 1 ? `-${i}` : ''}${ext.toLowerCase()}`)
        try {
          await fs.copyFile(imagePath, target, FS_CONSTANTS.COPYFILE_EXCL)
          break
        } catch (err: any) {
          if (err.code !== 'EEXIST') {
            throw err
          } else if (image.equals(await fs.readFile(target))) {
            break // The same image is there already
          }
        }
      }
    }
    return '/' + encodeURI(path.relative(root, target).split(path.sep).join('/'))
  }

  // PUBLISHING

  private async getStatus ({ filePath }: PublishStatusRequest): Promise<PublishStatus> {
    const repo = await this.getRepository(filePath)
    const relPath = this.relativePath(repo, filePath)
    const content = await this.readDocument(filePath)
    const changes = await listChangedFiles(repo.root)
    const { title, date } = readPostFields(content)

    return {
      kind: this.getKind(filePath, content),
      title: title !== '' ? title : path.basename(filePath),
      path: relPath,
      documentChanged: changes.includes(relPath) || this._app.documents.isModified(filePath),
      date: date !== '' ? date : undefined,
      otherChanges: changes.filter(file => file !== relPath).map(file => ({
        path: file,
        usedByDocument: !/\.(?:md|markdown)$/i.test(file) && mentionsFile(content, file)
      })),
      repository: repo.remoteURL.replace(/\/+$/, '').replace(/\.git$/, '').split(/[/:]/).slice(-2).join('/'),
      branch: repo.branch,
      unpushedCommits: await countUnpushedCommits(repo)
    }
  }

  /**
   * Publishing takes a while, so the user may do something else meanwhile
   */
  private async publishAndNotify (arg: PublishRequest): Promise<PublishResult> {
    if (this.running) {
      throw new UserFacingError(trans('Publishing is still in progress.'))
    }

    this.running = true
    try {
      const result = await this.publish(arg)
      showNativeNotification(result.message)
      return result
    } catch (err: unknown) {
      showNativeNotification(this.describeError(err))
      throw err
    } finally {
      this.running = false
    }
  }

  private async publish ({ filePath, mode, useToday, include, windowId, leafId }: PublishRequest): Promise<PublishResult> {
    const repo = await this.getRepository(filePath)
    await assertNothingInProgress(repo.root)

    if (mode === 'pull') {
      const newCommits = await pull(repo)
      return { message: newCommits > 0 ? trans('You now have the newest version.') : trans('You already have the newest version.') }
    }

    // Check this first, since a draft would otherwise be moved in vain
    await assertIdentity(repo.root)
    await this.saveDocument(filePath)
    for (const file of include) {
      await this.saveDocument(path.join(repo.root, file))
    }

    let content = await fs.readFile(filePath, 'utf-8')
    const paths = [ ...include, this.relativePath(repo, filePath) ]
    if (mode === 'publish' && this.getKind(filePath, content) === 'draft') {
      filePath = await this.turnIntoPost(filePath, content, useToday, windowId, leafId)
      content = await fs.readFile(filePath, 'utf-8')
      paths.push(this.relativePath(repo, filePath))
    }

    const kind = this.getKind(filePath, content)
    const title = readPostFields(content).title || path.basename(filePath)
    const unpushedCommits = await countUnpushedCommits(repo)
    const action = mode === 'publish' ? 'publish' : (kind === 'draft' ? 'draft' : 'update')
    // Commits that are still waiting may need a new build of the website
    const suffix = kind === 'draft' && include.length === 0 && unpushedCommits === 0 ? SKIP_BUILD : ''
    const committed = await commitFiles(repo.root, paths, `${action}: ${title}${suffix}`)

    if (!committed && unpushedCommits === 0) {
      return { message: trans('There is nothing new to send.') }
    }

    await pullAndPush(repo)
    this._app.log.info(`[Application] Sent ${paths.join(', ')} to ${repo.remoteURL}`)

    if (kind !== 'live') {
      return { message: trans('“%s” is saved on GitHub.', title) }
    }
    return {
      message: trans('“%s” is on its way to your website. This usually takes a few minutes.', title),
      url: await this.getURL(filePath, content)
    }
  }

  /**
   * Moves a draft to the published posts, and removes the note that hides it.
   *
   * @return  {Promise<string>}  The new path
   */
  private async turnIntoPost (filePath: string, content: string, useToday: boolean, windowId: string, leafId?: string): Promise<string> {
    const root = findEnclosingBlog(filePath)
    if (root === undefined) {
      throw new UserFacingError(trans('This folder does not contain a blog.'))
    }

    const fields = readPostFields(content)
    const today = toISODate(new Date())
    const date = useToday || fields.date === '' ? today : fields.date
    const newContent = prepareForPublishing(content, date !== fields.date ? date : undefined)
    const name = postFileName(path.basename(filePath), fields.title, date, date !== fields.date)
    const target = isInside(path.join(root, DRAFTS), filePath)
      ? path.join(root, POSTS, name)
      : path.join(path.dirname(filePath), name)

    if (target === filePath) {
      await this.replaceDocument(filePath, newContent)
      return filePath
    }

    try {
      await fs.writeFile(target, newContent, { flag: 'wx' })
    } catch (err: any) {
      if (err.code === 'EEXIST') {
        throw new UserFacingError(trans('There already is a published post named %s.', name))
      }
      throw err
    }

    // Open the post before closing the draft, since this may be the only tab
    this.showFolder(path.dirname(target))
    await this._app.documents.openFile(windowId, leafId, target, true)
    await this._app.documents.closeFileEverywhere(filePath)
    await fs.unlink(filePath)
    return target
  }

  // HELPERS

  private getKind (filePath: string, content: string): PublishStatus['kind'] {
    const root = findEnclosingBlog(filePath)
    if (root === undefined) {
      return 'file'
    } else if (isInside(path.join(root, DRAFTS), filePath)) {
      return 'draft'
    }

    const isPage = isInside(path.join(root, '_pages'), filePath)
    if (!isPage && !isInside(path.join(root, POSTS), filePath)) {
      return 'file'
    }
    return readFrontMatter(content).published === false ? (isPage ? 'file' : 'draft') : 'live'
  }

  private async getURL (filePath: string, content: string): Promise<string|undefined> {
    const root = findEnclosingBlog(filePath)
    if (root === undefined) {
      return undefined
    }

    try {
      const config = parseYAML(await fs.readFile(path.join(root, '_config.yml'), 'utf-8'))
      return getPublicURL(config ?? {}, path.relative(root, filePath).split(path.sep).join('/'), readFrontMatter(content))
    } catch (_err) {
      return undefined // Only a convenience, so the user does not need to know
    }
  }

  private async getRepository (filePath: string): Promise<Repository> {
    if (process.env.GIT_SUPPORT === '0') {
      throw new GitError('missing', 'Git is not installed')
    }

    const repo = await findRepository(path.dirname(filePath))
    if (repo === undefined) {
      throw new UserFacingError(trans('This file is not in a folder that is connected to GitHub.'))
    }
    return repo
  }

  /** Returns the path as Git lists it */
  private relativePath (repo: Repository, filePath: string): string {
    // macOS may hand out decomposed characters, while Git uses composed ones
    return path.relative(repo.root, filePath).split(path.sep).join('/').normalize('NFC')
  }

  private async readDocument (filePath: string): Promise<string> {
    if (this._app.documents.isModified(filePath)) {
      return (await this._app.documents.getDocument(filePath)).content
    }
    return await fs.readFile(filePath, 'utf-8')
  }

  private async saveDocument (filePath: string): Promise<void> {
    if (this._app.documents.isModified(filePath) && !await this._app.documents.saveFile(filePath)) {
      throw new UserFacingError(trans('Could not save %s.', path.basename(filePath)))
    }
  }

  /** Changes a saved document that is open in the editor */
  private async replaceDocument (filePath: string, content: string): Promise<void> {
    await this._app.fsal.writeTextFile(filePath, content)
    await this._app.documents.reloadFile(filePath)
  }

  /** Adds a folder to the file manager, unless it is there already */
  private showFolder (dir: string): void {
    if (!this._app.config.get().app.openWorkspaces.some(workspace => isInside(workspace, dir))) {
      this._app.config.addPath(dir)
    }
  }

  private describeError (err: unknown): string {
    if (err instanceof UserFacingError) {
      return err.message
    } else if (!(err instanceof GitError)) {
      return trans('This did not work: %s', err instanceof Error ? err.message : String(err))
    }

    switch (err.kind) {
      case 'missing':
        return process.platform === 'darwin'
          ? trans('Git is not installed. Open the Terminal app, enter “git --version”, and accept the installation. Then restart Zettlr.')
          : trans('Git is not installed. Download it from git-scm.com, install it, and restart Zettlr.')
      case 'auth':
        return trans('GitHub did not accept the sign-in. Nothing is lost: your text is saved on this computer. To send it now, click “Push origin” in GitHub Desktop. To let Zettlr send it, install GitHub CLI from cli.github.com, enter “gh auth login” in a terminal once, and try again.')
      case 'offline':
        return trans('Could not reach GitHub. Your text is saved on this computer. Try again when you are online.')
      case 'identity':
        return trans('Git does not know your name yet. Open GitHub Desktop, enter your name and email under Settings → Git, and try again.')
      case 'conflict':
        return trans('The same lines were changed here and on GitHub. Nothing was overwritten. Open GitHub Desktop and click “Pull origin” to choose which version to keep.')
      case 'unsaved':
        return trans('A file that you have not published yet was also changed on GitHub. Nothing was overwritten. Include this file under “Other changes”, or open GitHub Desktop to sort it out.')
      case 'unfinished':
        return trans('Another program is still combining two versions of your files. Finish this in GitHub Desktop, and try again.')
      case 'detached':
        return trans('This folder shows an older version of your files. Switch to a branch such as “main” in GitHub Desktop, and try again.')
      case 'no-remote':
        return trans('This folder is not connected to GitHub yet. Use “Publish repository” in GitHub Desktop first.')
      default:
        return trans('Git reported a problem: %s', err.message.slice(0, 300))
    }
  }
}
