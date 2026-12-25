/**
 * @ignore
 * BEGIN HEADER
 *
 * Contains:        Git utilities
 * CVM-Role:        Utility
 * License:         GNU GPL v3
 *
 * Description:     A small wrapper around the Git program to commit files and
 *                  to exchange changes with the server. It never discards
 *                  changes and never overwrites anything on the server.
 *
 * END HEADER
 */

import { spawn } from 'child_process'
import path from 'path'

/** Allows time to sign in, which Git for Windows asks for in a new window */
const NETWORK_TIMEOUT = 5 * 60 * 1000

export type GitErrorKind = 'missing'|'auth'|'offline'|'identity'|'conflict'|'unsaved'|'unfinished'|'detached'|'no-remote'|'other'

export class GitError extends Error {
  constructor (readonly kind: GitErrorKind, message: string) {
    super(message)
  }
}

export interface Repository {
  /** Absolute path to the root folder */
  root: string
  branch: string
  remote: string
  /** The branch on the server, e.g., refs/heads/main */
  remoteRef: string
  /** Address of the server, without any credentials */
  remoteURL: string
}

interface GitOutput { code: number, stdout: string, stderr: string }

async function run (cwd: string, args: string[], timeout?: number): Promise<GitOutput> {
  return await new Promise((resolve, reject) => {
    const proc = spawn('git', args, {
      cwd,
      timeout,
      windowsHide: true,
      stdio: [ 'ignore', 'pipe', 'pipe' ],
      env: {
        ...process.env,
        LC_ALL: 'C', // We have to recognize some messages
        GIT_TERMINAL_PROMPT: '0', // There is no terminal to answer in
        GIT_EDITOR: 'true',
        GIT_LITERAL_PATHSPECS: '1' // File names may contain, e.g., brackets
      }
    })
    const stdout: Buffer[] = []
    const stderr: Buffer[] = []
    proc.stdout.on('data', data => stdout.push(data))
    proc.stderr.on('data', data => stderr.push(data))
    proc.on('error', (err: NodeJS.ErrnoException) => {
      reject(err.code === 'ENOENT' ? new GitError('missing', 'Git not found') : err)
    })
    proc.on('close', code => resolve({
      code: code ?? 1,
      stdout: Buffer.concat(stdout).toString('utf-8'),
      stderr: Buffer.concat(stderr).toString('utf-8')
    }))
  })
}

/** Finds out what went wrong from the output of Git */
export function classifyGitError (output: string): GitErrorKind {
  if (/authentication failed|could not read (?:username|password)|terminal prompts disabled|permission denied|permission to .* denied|repository not found|returned error: 40[13]/i.test(output)) {
    return 'auth'
  } else if (/could not resolve host|failed to connect|couldn't connect|network is unreachable|connection (?:timed out|refused|reset)|operation timed out/i.test(output)) {
    return 'offline'
  } else if (/tell me who you are|empty ident|no email was given|auto-detect email/i.test(output)) {
    return 'identity'
  } else if (/would be overwritten by merge/i.test(output)) {
    return 'unsaved'
  }
  return 'other'
}

/** Removes user names and passwords from addresses */
function withoutCredentials (text: string): string {
  return text.replace(/(https?:\/\/)[^/@\s]+@/g, '$1')
}

/** Runs Git and throws an error if it did not succeed */
async function git (cwd: string, args: string[], timeout?: number): Promise<string> {
  const { code, stdout, stderr } = await run(cwd, args, timeout)
  if (code !== 0) {
    const output = withoutCredentials(`${stderr}\n${stdout}`.trim())
    throw new GitError(classifyGitError(output), output)
  }
  return stdout
}

/** Runs Git and returns undefined if it did not succeed */
async function tryGit (cwd: string, args: string[]): Promise<string|undefined> {
  const { code, stdout } = await run(cwd, args)
  return code === 0 ? stdout.replace(/\r?\n$/, '') : undefined
}

/**
 * Finds the repository a folder belongs to.
 *
 * @return  {Promise<Repository|undefined>}  Undefined, if there is none
 */
export async function findRepository (dir: string): Promise<Repository|undefined> {
  // Asking for the way up instead of the absolute path retains the path as the
  // rest of the app knows it, even if it contains symbolic links.
  const up = await tryGit(dir, [ 'rev-parse', '--show-cdup' ])
  if (up === undefined) {
    return undefined
  }

  const root = path.resolve(dir, up)
  const branch = await tryGit(root, [ 'symbolic-ref', '--short', '-q', 'HEAD' ])
  if (branch === undefined) {
    throw new GitError('detached', 'No branch is checked out')
  }

  const configured = await tryGit(root, [ 'config', `branch.${branch}.remote` ])
  const remote = configured !== undefined && configured !== '.' ? configured : 'origin'
  const remoteURL = await tryGit(root, [ 'remote', 'get-url', remote ])
  if (remoteURL === undefined) {
    throw new GitError('no-remote', `No remote ${remote}`)
  }

  const mergeRef = configured === remote ? await tryGit(root, [ 'config', `branch.${branch}.merge` ]) : undefined
  return {
    root,
    branch,
    remote,
    remoteRef: mergeRef ?? `refs/heads/${branch}`,
    remoteURL: withoutCredentials(remoteURL)
  }
}

/** Throws an error if a merge or similar was started in another program */
export async function assertNothingInProgress (root: string): Promise<void> {
  for (const ref of [ 'MERGE_HEAD', 'REBASE_HEAD', 'CHERRY_PICK_HEAD' ]) {
    if (await tryGit(root, [ 'rev-parse', '-q', '--verify', ref ]) !== undefined) {
      throw new GitError('unfinished', `${ref} exists`)
    }
  }
}

/** Lists all files that differ from the last commit */
export async function listChangedFiles (root: string): Promise<string[]> {
  const output = await git(root, [ 'status', '--porcelain=v1', '-z', '--untracked-files=all', '--no-renames' ])
  return output.split('\0').filter(entry => entry !== '').map(entry => entry.slice(3))
}

/** Counts the commits that are not on the server yet */
export async function countUnpushedCommits (repo: Repository): Promise<number> {
  const tracking = `refs/remotes/${repo.remote}/${repo.remoteRef.replace(/^refs\/heads\//, '')}`
  const known = await tryGit(repo.root, [ 'rev-parse', '-q', '--verify', tracking ]) !== undefined
  const count = await tryGit(repo.root, [ 'rev-list', '--count', known ? `${tracking}..HEAD` : 'HEAD' ])
  return Number(count ?? 0)
}

/** Throws an error if Git does not know whom to name as the author */
export async function assertIdentity (root: string): Promise<void> {
  await git(root, [ 'var', 'GIT_COMMITTER_IDENT' ])
}

/**
 * Commits only the given files, and leaves all other changes alone.
 *
 * @return  {Promise<boolean>}  Whether there was something to commit
 */
export async function commitFiles (root: string, files: string[], message: string): Promise<boolean> {
  const changed = await listChangedFiles(root)
  const paths = changed.filter(file => files.includes(file))
  if (paths.length === 0) {
    return false
  }

  await git(root, [ 'add', '--all', '--', ...paths ])
  await git(root, [ 'commit', '--only', '-m', message, '--', ...paths ])
  return true
}

/** Merges the newest changes from the server into the current branch */
export async function pull (repo: Repository): Promise<number> {
  const { root, remote, remoteRef } = repo
  try {
    await git(root, [ 'fetch', remote, remoteRef ], NETWORK_TIMEOUT)
  } catch (err: unknown) {
    if (err instanceof GitError && /couldn't find remote ref/i.test(err.message)) {
      return 0 // This branch has never been pushed
    }
    throw err
  }

  const newCommits = Number(await git(root, [ 'rev-list', '--count', 'HEAD..FETCH_HEAD' ]))
  if (newCommits === 0) {
    return 0
  }

  try {
    await git(root, [ 'merge', '--no-edit', 'FETCH_HEAD' ])
  } catch (err: unknown) {
    if (await tryGit(root, [ 'rev-parse', '-q', '--verify', 'MERGE_HEAD' ]) !== undefined) {
      await git(root, [ 'merge', '--abort' ])
      throw new GitError('conflict', 'Merge conflict')
    }
    throw err
  }
  return newCommits
}

/** Gets the newest changes, and then sends all commits to the server */
export async function pullAndPush (repo: Repository): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    await pull(repo)
    try {
      await git(repo.root, [ 'push', repo.remote, `HEAD:${repo.remoteRef}` ], NETWORK_TIMEOUT)
      return
    } catch (err: unknown) {
      // Another device may have sent something in the meantime
      const outrun = err instanceof GitError && /\(fetch first\)|\(non-fast-forward\)/.test(err.message)
      if (!outrun || attempt === 3) {
        throw err
      }
    }
  }
}
