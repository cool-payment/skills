#!/usr/bin/env node
// Packs skills/coolpay into dist/coolpay-<version>.tar.gz, the file a GitHub release carries, and prints the entry of
// the site catalogue that points at it (https://coolpay.id/.well-known/agent-skills/index.json, discovery 0.2.0).
//
//   node scripts/pack.mjs                 build the archive and print the catalogue
//   node scripts/pack.mjs --check-site    compare the live catalogue with the file it points at and with this version
//
// The archive holds the skill folder's files at its top level (SKILL.md first), with fixed dates, owners and modes, so
// the same files give the same archive on the same Node version. The catalogue pins the archive by its sha256: an
// installer refuses a file that differs.

import { createHash } from 'node:crypto'
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SKILL = join(ROOT, 'skills/coolpay')
const CATALOGUE_URL = 'https://coolpay.id/.well-known/agent-skills/index.json'
const SCHEMA = 'https://schemas.agentskills.io/discovery/0.2.0/schema.json'
const BLOCK = 512

const sha256 = (bytes) => `sha256:${createHash('sha256').update(bytes).digest('hex')}`

/** Every file of the skill, SKILL.md first, the rest by path. */
function skillFiles(dir = SKILL) {
  const all = readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? skillFiles(path) : [relative(SKILL, path).split('\\').join('/')]
  })
  return dir === SKILL ? all.sort((a, b) => (a === 'SKILL.md' ? -1 : b === 'SKILL.md' ? 1 : a < b ? -1 : 1)) : all
}

/** One ustar header: a plain file, mode 644, owner 0, date 0. */
function header(path, size) {
  if (Buffer.byteLength(path) > 100) throw new Error(`Path too long for the archive: ${path}`)
  const block = Buffer.alloc(BLOCK)
  const octal = (value, width) => `${value.toString(8).padStart(width - 1, '0')}\0`
  block.write(path, 0)
  block.write(octal(0o644, 8), 100)
  block.write(octal(0, 8), 108)
  block.write(octal(0, 8), 116)
  block.write(octal(size, 12), 124)
  block.write(octal(0, 12), 136)
  block.write('        ', 148)
  block.write('0', 156)
  block.write('ustar\0' + '00', 257)
  const sum = block.reduce((total, byte) => total + byte, 0)
  block.write(`${sum.toString(8).padStart(6, '0')}\0 `, 148)
  return block
}

function archive() {
  const parts = skillFiles().flatMap((path) => {
    const bytes = readFileSync(join(SKILL, path))
    return [header(path, bytes.length), bytes, Buffer.alloc((BLOCK - (bytes.length % BLOCK)) % BLOCK)]
  })
  return gzipSync(Buffer.concat([...parts, Buffer.alloc(BLOCK * 2)]), { level: 9 })
}

function frontmatter() {
  const text = readFileSync(join(SKILL, 'SKILL.md'), 'utf8')
  const block = /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? ''
  const field = (name) => new RegExp(`^${name}:\\s*(.+)$`, 'm').exec(block)?.[1].trim().replace(/^["']|["']$/g, '')
  return { name: field('name'), description: field('description'), version: /^\s+version:\s*"?([0-9.]+)"?/m.exec(block)?.[1] }
}

const { name, description, version } = frontmatter()
if (!name || !description || !version) throw new Error('SKILL.md has no name, description or metadata.version')
const fileName = `${name}-${version}.tar.gz`
const releaseUrl = `https://github.com/cool-payment/skills/releases/download/v${version}/${fileName}`

if (process.argv.includes('--check-site')) {
  const problems = []
  const response = await fetch(CATALOGUE_URL)
  if (!response.ok) {
    problems.push(`${CATALOGUE_URL} answered ${response.status}`)
  } else {
    const entry = (await response.json()).skills?.find((skill) => skill.name === name)
    if (!entry) {
      problems.push(`The site catalogue has no skill named ${name}`)
    } else {
      if (entry.url !== releaseUrl) problems.push(`The site catalogue points at ${entry.url}; this repository is at version ${version} (${releaseUrl})`)
      if (entry.description !== description) problems.push('The description in the site catalogue differs from SKILL.md')
      const file = await fetch(entry.url)
      if (!file.ok) problems.push(`${entry.url} answered ${file.status}`)
      else if (sha256(Buffer.from(await file.arrayBuffer())) !== entry.digest) problems.push(`The file at ${entry.url} does not match the digest in the site catalogue`)
    }
  }
  if (problems.length > 0) {
    console.error(`${problems.length} problem(s):\n${problems.map((problem) => `- ${problem}`).join('\n')}`)
    process.exit(1)
  }
  console.log(`OK: ${CATALOGUE_URL} points at ${fileName} and the file matches its digest.`)
  process.exit(0)
}

const bytes = archive()
mkdirSync(join(ROOT, 'dist'), { recursive: true })
writeFileSync(join(ROOT, 'dist', fileName), bytes)
const catalogue = { $schema: SCHEMA, skills: [{ name, type: 'archive', description, url: releaseUrl, digest: sha256(bytes) }] }
writeFileSync(join(ROOT, 'dist', 'index.json'), `${JSON.stringify(catalogue, null, 2)}\n`)
console.log(`dist/${fileName}: ${skillFiles().length} files, ${bytes.length} bytes, ${sha256(bytes)}`)
console.log('dist/index.json: the site catalogue for this version')
