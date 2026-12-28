#!/usr/bin/env node
// Checks the repository before a commit and in CI. No dependencies, no network.
//
//   node scripts/validate.mjs
//
// It checks: the SKILL.md frontmatter against the Agent Skills format, the size budget, that every file the skill
// points at exists, that the bundled docs are untouched since the last sync, that every sentence the hand-written
// references repeat from the docs is still in the docs (facts.json), the callback test vector, the version numbers,
// and that no credential or long dash slipped in.

import { createHash, createHmac } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SKILL = join(ROOT, 'skills/coolpay')
const DOCS = join(SKILL, 'references/docs')
const problems = []
const fail = (message) => problems.push(message)
const read = (path) => readFileSync(path, 'utf8')
const rel = (path) => relative(ROOT, path)
const sha256 = (text) => createHash('sha256').update(text).digest('hex')

function walk(dir, skip = () => false) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (skip(path)) return []
    return statSync(path).isDirectory() ? walk(path, skip) : [path]
  })
}

// 1. Frontmatter (https://agentskills.io/specification).
const skillText = read(join(SKILL, 'SKILL.md'))
const front = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(skillText)
if (!front) fail('SKILL.md: no YAML frontmatter.')
const frontmatter = front?.[1] ?? ''
const body = front?.[2] ?? ''
const field = (name) => new RegExp(`^${name}:[ \\t]*(.*)$`, 'm').exec(frontmatter)?.[1]?.trim()
const name = field('name')
const description = field('description')
if (name !== 'coolpay') fail(`SKILL.md: name is "${name}", the folder is "coolpay".`)
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name ?? '') || (name ?? '').length > 64) fail('SKILL.md: name must be lowercase letters, digits, and single hyphens, at most 64 characters.')
if (!description) fail('SKILL.md: description is missing.')
else if (description.length > 1024) fail(`SKILL.md: description is ${description.length} characters, the limit is 1024.`)
if ((field('compatibility') ?? '').length > 500) fail('SKILL.md: compatibility is over 500 characters.')
const version = /^\s+version:\s*"?([^"\n]+)"?\s*$/m.exec(frontmatter)?.[1]
if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) fail('SKILL.md: metadata.version must look like 1.2.3.')

// 2. Size budget: the body is loaded whole when the skill starts.
const bodyLines = body.split('\n').length
if (bodyLines > 500) fail(`SKILL.md: the body is ${bodyLines} lines, keep it under 500.`)
if (body.length / 4 > 5000) fail(`SKILL.md: the body is about ${Math.round(body.length / 4)} tokens, keep it under 5000.`)

// 3. Every file a hand-written page points at exists.
const handWritten = [join(SKILL, 'SKILL.md'), ...walk(join(SKILL, 'references'), (path) => path === DOCS)]
for (const file of handWritten) {
  const text = read(file)
  for (const match of text.matchAll(/`((?:references|assets|docs)\/[A-Za-z0-9._/-]+\.(?:md|json|txt))`/g)) {
    const target = match[1].startsWith('docs/') ? join(SKILL, 'references', match[1]) : join(SKILL, match[1])
    if (!existsSync(target)) fail(`${rel(file)}: points at ${match[1]}, which does not exist.`)
  }
  for (const match of text.matchAll(/`([a-z0-9-]+\.md)`/g)) {
    if (file === join(SKILL, 'SKILL.md')) continue
    if (!existsSync(join(dirname(file), match[1])) && !existsSync(join(DOCS, match[1]))) fail(`${rel(file)}: points at ${match[1]}, which does not exist.`)
  }
}

// 4. The bundled docs are exactly what the last sync copied.
const manifestPath = join(DOCS, 'MANIFEST.json')
if (!existsSync(manifestPath)) fail('references/docs/MANIFEST.json is missing: run node scripts/sync-docs.mjs.')
else {
  const manifest = JSON.parse(read(manifestPath))
  for (const [file, hash] of Object.entries(manifest.files)) {
    const path = join(DOCS, file)
    if (!existsSync(path)) fail(`references/docs/${file} is in the manifest but not in the folder.`)
    else if (sha256(read(path)) !== hash) fail(`references/docs/${file} was edited by hand. It is generated: run node scripts/sync-docs.mjs instead.`)
  }
  for (const file of readdirSync(DOCS)) {
    if (!['MANIFEST.json', 'README.md'].includes(file) && !(file in manifest.files)) fail(`references/docs/${file} is not in the manifest.`)
  }
}

// 5. Facts the hand-written references repeat from the docs are still there, word for word.
const facts = JSON.parse(read(join(ROOT, 'scripts/facts.json')))
for (const fact of facts) {
  const path = join(DOCS, fact.page)
  if (!existsSync(path)) fail(`facts.json: ${fact.page} is not bundled (needed for "${fact.claim}").`)
  else if (!read(path).includes(fact.text)) fail(`The docs no longer say "${fact.text}" in ${fact.page}. Review: ${fact.used_in.join(', ')} (${fact.claim}).`)
  for (const file of fact.used_in) if (!existsSync(join(SKILL, file))) fail(`facts.json: ${file} does not exist.`)
}

// 6. The callback test vector signs correctly.
const vector = JSON.parse(read(join(SKILL, 'assets/callback-signature-vector.json')))
const sign = (text) => `sha256=${createHmac('sha256', vector.secret).update(text, 'utf8').digest('hex')}`
for (const item of vector.cases) {
  const valid = item.signature === sign(item.body)
  if (item.name.startsWith('valid') !== valid) fail(`callback-signature-vector.json: case "${item.name}" should be ${item.name.startsWith('valid') ? 'valid' : 'invalid'}.`)
}

// 7. One version everywhere.
const plugin = JSON.parse(read(join(ROOT, '.claude-plugin/plugin.json')))
if (plugin.version !== version) fail(`plugin.json says ${plugin.version}, SKILL.md says ${version}.`)
const changelogVersion = /^## \[(\d+\.\d+\.\d+)\]/m.exec(read(join(ROOT, 'CHANGELOG.md')))?.[1]
if (changelogVersion !== version) fail(`CHANGELOG.md starts at ${changelogVersion}, SKILL.md says ${version}.`)
const evaluations = JSON.parse(read(join(ROOT, 'evals/evaluations.json')))
if (evaluations.skill_version !== version) fail(`evals/evaluations.json was written for ${evaluations.skill_version}, SKILL.md says ${version}.`)

// 8. No credential, no long dash.
const KEY = /cp_(?:test|live)_(?:sk|whsec)_[A-Za-z0-9_-]{16,}/g
const everything = walk(ROOT, (path) => /(^|\/)(\.git|node_modules|runs|\.venv)$/.test(path) || path === join(ROOT, 'contract'))
for (const file of everything) {
  if (/\.(png|jpg|jpeg)$/.test(file)) continue
  const text = read(file)
  for (const match of text.matchAll(KEY)) if (!match[0].includes('EXAMPLE')) fail(`${rel(file)}: looks like a real key or callback secret (${match[0].slice(0, 18)}...).`)
  if (/[\u2013\u2014]/.test(text) && !file.startsWith(DOCS)) fail(`${rel(file)}: has a long dash. Use a comma, a colon, or a full stop.`)
}

if (problems.length > 0) {
  console.error([`${problems.length} problem(s):`, ...problems.map((p) => `- ${p}`)].join('\n'))
  process.exit(1)
}
console.log(`OK: skill ${name} ${version}, ${handWritten.length} hand-written pages, ${facts.length} facts, ${vector.cases.length} vector cases, body ${bodyLines} lines.`)
