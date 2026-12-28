#!/usr/bin/env node
// Maintainer tool. Copies the official CoolPay docs (the Markdown pages the site publishes for AI assistants) into
// skills/coolpay/references/docs, and pins the API contract, so the skill works without network access.
//
//   node scripts/sync-docs.mjs                      copy from https://coolpay.id and https://api.coolpay.id
//   node scripts/sync-docs.mjs --check              compare only, exit 1 when the live docs or contract differ
//   node scripts/sync-docs.mjs --from-dir <folder>  read the site files from a local build (.output/public)
//   node scripts/sync-docs.mjs --no-contract        leave the pinned contract as it is
//
// It never runs on a user's machine: the skill itself has no scripts.

import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DOCS_DIR = join(ROOT, 'skills/coolpay/references/docs')
const CONTRACT_FILE = join(ROOT, 'contract/openapi.json')
const SITE = 'https://coolpay.id'
const CONTRACT_URL = 'https://api.coolpay.id/v1/openapi.json'
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const args = process.argv.slice(2)
const flag = (name) => args.includes(name)
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const check = flag('--check')
const fromDir = option('--from-dir')

const sha256 = (text) => createHash('sha256').update(text).digest('hex')

async function fetchText(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'coolpay-skills-sync' }, redirect: 'error' })
  if (!res.ok) throw new Error(`${url} answered ${res.status}`)
  return res.text()
}

/** A site file: from the local build folder when --from-dir is given, else from the live site. */
const siteFile = (path) => (fromDir ? readFile(join(resolve(fromDir), path), 'utf8') : fetchText(`${SITE}${path}`))

/** The docs pages llms.txt lists: its sections in order, each page with its slug, title, and summary. */
function parseIndex(llms) {
  const sections = []
  for (const line of llms.split('\n')) {
    const heading = /^## (.+)$/.exec(line)
    if (heading) {
      sections.push({ title: heading[1].trim(), pages: [] })
      continue
    }
    const link = /^- \[([^\]]+)\]\((https:\/\/coolpay\.id\/docs\/([^)\s]+)\.md)\)(?::\s*(.*))?$/.exec(line)
    if (!link || sections.length === 0) continue
    const [, title, url, slug, summary = ''] = link
    if (!SLUG.test(slug)) throw new Error(`Unexpected page name in llms.txt: ${slug}`)
    sections[sections.length - 1].pages.push({ slug, title, url, summary: summary.trim() })
  }
  return sections.filter((section) => section.pages.length > 0)
}

/** The index the skill reads: every bundled page as a local file, grouped like the docs menu. */
function indexFile(sections, date) {
  const lines = [
    '# Official CoolPay docs (bundled copy)',
    '',
    `Copied from ${SITE}/llms.txt on ${date}. The pages are in Indonesian, as published. They are generated: do not`,
    'edit them by hand. When you have network access, the live page at the address in the last column is newer.',
    '',
  ]
  for (const section of sections) {
    lines.push(`## ${section.title}`, '', '| File | Page | What it covers | Live |', '| --- | --- | --- | --- |')
    for (const page of section.pages) {
      lines.push(`| \`${page.slug}.md\` | ${page.title} | ${page.summary.replace(/\|/g, '\\|')} | ${page.url} |`)
    }
    lines.push('')
  }
  lines.push('`llms.txt` in this folder is the site\'s own index, as published.', '')
  return lines.join('\n')
}

/** What the contract promises, small enough to diff by eye: its version and every operation. */
function contractSummary(text) {
  const contract = JSON.parse(text)
  const operations = Object.entries(contract.paths ?? {})
    .flatMap(([path, item]) => Object.keys(item).filter((method) => /^(get|post|put|patch|delete)$/.test(method)).map((method) => `${method.toUpperCase()} ${path}`))
    .sort()
  return { url: CONTRACT_URL, openapi: contract.openapi, version: contract.info?.version, sha256: sha256(text), operations }
}

async function readPinned() {
  try {
    return JSON.parse(await readFile(join(DOCS_DIR, 'MANIFEST.json'), 'utf8'))
  } catch {
    return null
  }
}

const llms = await siteFile('/llms.txt')
const sections = parseIndex(llms)
const pages = sections.flatMap((section) => section.pages)
if (pages.length === 0) throw new Error('llms.txt lists no docs page. Refusing to continue.')

const files = { 'llms.txt': llms }
for (const page of pages) files[`${page.slug}.md`] = await siteFile(`/docs/${page.slug}.md`)

const pinned = await readPinned()
const contractText = flag('--no-contract') ? null : await fetchText(CONTRACT_URL)
const contract = contractText ? contractSummary(contractText) : (pinned?.contract ?? null)

if (check) {
  const problems = []
  if (!pinned) problems.push('No MANIFEST.json yet: run the sync once.')
  const was = pinned?.files ?? {}
  for (const [name, text] of Object.entries(files)) {
    if (!(name in was)) problems.push(`New page on the site: ${name}`)
    else if (was[name] !== sha256(text)) problems.push(`Changed on the site: ${name}`)
  }
  for (const name of Object.keys(was)) if (!(name in files)) problems.push(`No longer on the site: ${name}`)
  if (contract && pinned?.contract && contract.sha256 !== pinned.contract.sha256) {
    const before = new Set(pinned.contract.operations ?? [])
    const after = new Set(contract.operations)
    const added = [...after].filter((op) => !before.has(op))
    const removed = [...before].filter((op) => !after.has(op))
    problems.push(`The API contract changed (version ${pinned.contract.version} to ${contract.version}).${added.length ? ` Added: ${added.join(', ')}.` : ''}${removed.length ? ` Removed: ${removed.join(', ')}.` : ''}`)
  }
  if (problems.length > 0) {
    console.log(['The skill is behind the live docs:', ...problems.map((p) => `- ${p}`), '', 'Run `node scripts/sync-docs.mjs`, review the hand-written references, then release a new version.'].join('\n'))
    process.exit(1)
  }
  console.log(`Up to date: ${pages.length} pages and the contract match the pinned copies.`)
  process.exit(0)
}

const date = new Date().toISOString().slice(0, 10)
await mkdir(DOCS_DIR, { recursive: true })
for (const name of await readdir(DOCS_DIR)) await rm(join(DOCS_DIR, name), { recursive: true, force: true })
for (const [name, text] of Object.entries(files)) await writeFile(join(DOCS_DIR, name), text)
await writeFile(join(DOCS_DIR, 'README.md'), indexFile(sections, date))
const manifest = {
  source: `${SITE}/llms.txt`,
  copied_on: date,
  files: Object.fromEntries(Object.entries(files).map(([name, text]) => [name, sha256(text)])),
  contract,
}
await writeFile(join(DOCS_DIR, 'MANIFEST.json'), `${JSON.stringify(manifest, null, 2)}\n`)
if (contractText) {
  await mkdir(dirname(CONTRACT_FILE), { recursive: true })
  await writeFile(CONTRACT_FILE, contractText.endsWith('\n') ? contractText : `${contractText}\n`)
}
console.log(`Copied ${pages.length} pages${contractText ? ' and the contract' : ''} (${date}).`)
