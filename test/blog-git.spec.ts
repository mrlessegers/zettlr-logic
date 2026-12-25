import { deepStrictEqual, ok, rejects, strictEqual } from 'assert'
import { execFileSync } from 'child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'fs'
import { tmpdir } from 'os'
import path from 'path'
import {
  classifyGitError,
  commitFiles,
  countUnpushedCommits,
  findRepository,
  GitError,
  listChangedFiles,
  pullAndPush,
  type Repository
} from '../source/app/service-providers/commands/blog/git'

describe('Blog: Git', function () {
  this.timeout(30000)
  let dir: string
  let here: string
  let there: string
  let repo: Repository

  const git = (cwd: string, ...args: string[]): string => execFileSync('git', args, { cwd, encoding: 'utf-8', stdio: 'pipe' })
  const write = (cwd: string, file: string, text: string): void => writeFileSync(path.join(cwd, file), text)
  const onServer = (): string[] => git(dir, '--git-dir=server.git', 'ls-tree', '--name-only', '-z', 'main').split('\0').filter(Boolean)

  // Simulates a change from another device
  const changeThere = (file: string, text: string): void => {
    git(there, 'pull', '-q')
    write(there, file, text)
    git(there, 'add', '.')
    git(there, 'commit', '-qm', 'Change')
    git(there, 'push', '-q')
  }

  beforeEach(async () => {
    dir = mkdtempSync(path.join(tmpdir(), 'zettlr-git-'))
    here = path.join(dir, 'here')
    there = path.join(dir, 'there')
    git(dir, 'init', '-q', '--bare', '-b', 'main', 'server.git')
    for (const clone of [ here, there ]) {
      git(dir, 'clone', '-q', 'server.git', clone)
      git(clone, 'config', 'user.name', 'Test')
      git(clone, 'config', 'user.email', 'test@example.com')
      git(clone, 'config', 'commit.gpgsign', 'false')
      git(clone, 'checkout', '-q', '-B', 'main')
      if (clone === here) {
        write(here, 'post.md', 'One\n')
        git(here, 'add', '.')
        git(here, 'commit', '-qm', 'First')
        git(here, 'push', '-qu', 'origin', 'main')
      }
    }
    git(there, 'fetch', '-q')
    git(there, 'reset', '-q', '--hard', 'origin/main')
    git(there, 'branch', '-q', '-u', 'origin/main')
    repo = await findRepository(here) as Repository
  })

  afterEach(() => { rmSync(dir, { recursive: true, force: true }) })

  it('sends only the selected files, including deletions and unusual names', async () => {
    write(here, 'Filipiñana [1].md', 'New\n')
    write(here, 'private.md', 'Private\n')
    rmSync(path.join(here, 'post.md'))
    strictEqual(await commitFiles(here, [ 'Filipiñana [1].md', 'post.md', 'missing.md' ], 'Test'), true)
    strictEqual(await countUnpushedCommits(repo), 1)
    await pullAndPush(repo)
    strictEqual(await countUnpushedCommits(repo), 0)
    deepStrictEqual(onServer(), ['Filipiñana [1].md'])
    deepStrictEqual(await listChangedFiles(here), ['private.md'])
    strictEqual(await commitFiles(here, ['post.md'], 'Test'), false)
  })

  it('combines changes from another device', async () => {
    changeThere('other.md', 'Other\n')
    write(here, 'post.md', 'Two\n')
    await commitFiles(here, ['post.md'], 'Test')
    await pullAndPush(repo)
    ok(existsSync(path.join(here, 'other.md')))
    strictEqual(git(dir, '--git-dir=server.git', 'show', 'main:post.md'), 'Two\n')
  })

  it('overwrites nothing if both sides changed the same lines', async () => {
    changeThere('post.md', 'There\n')
    write(here, 'post.md', 'Here\n')
    write(here, 'private.md', 'Private\n')
    await commitFiles(here, ['post.md'], 'Test')
    await rejects(pullAndPush(repo), (err: GitError) => err.kind === 'conflict')
    strictEqual(readFileSync(path.join(here, 'post.md'), 'utf-8'), 'Here\n')
    deepStrictEqual(await listChangedFiles(here), ['private.md'])
    strictEqual(git(dir, '--git-dir=server.git', 'show', 'main:post.md'), 'There\n')
  })

  it('keeps unsent changes that the server would replace', async () => {
    changeThere('post.md', 'There\n')
    write(here, 'post.md', 'Here\n')
    await rejects(pullAndPush(repo), (err: GitError) => err.kind === 'unsaved')
    strictEqual(readFileSync(path.join(here, 'post.md'), 'utf-8'), 'Here\n')
  })

  it('recognizes folders without a repository', async () => {
    strictEqual(await findRepository(dir), undefined)
  })

  it('recognizes common problems', () => {
    strictEqual(classifyGitError("fatal: could not read Username for 'https://github.com': terminal prompts disabled"), 'auth')
    strictEqual(classifyGitError("fatal: unable to access 'https://github.com/a/b/': Could not resolve host: github.com"), 'offline')
    strictEqual(classifyGitError('Author identity unknown\n\n*** Please tell me who you are.'), 'identity')
  })
})
