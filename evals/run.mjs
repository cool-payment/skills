#!/usr/bin/env node
// Runs the scenarios of evaluations.json with one AI coding app, each in a fresh copy of its fixture with the skill
// installed, then grades the automatic checks.
//
//   node evals/run.mjs <agent> [scenario id ...]      agents: claude, claude-haiku, codex, manual
//   EVAL_WORK_DIR=/some/folder node evals/run.mjs claude popup-express
//   EVAL_LABEL=cursor node evals/run.mjs manual        only prepare the folders, for an app you drive yourself
//   EVAL_AGENTS_MD=1 ...                               also put snippets/AGENTS.md in the project, for an app without skills
//
// `manual` prepares each work folder and writes the user's message to prompt.txt next to it. Give that message to the
// app in that folder, save its last answer as answer.md next to the work folder, then grade with grade.mjs.
//
// The work folders are outside this repository (default: ~/.cache/coolpay-skill-evals/<version>/<agent>/<scenario>),
// so the app under test does not read this repository's own files. Results: <work folder>/../<scenario>.json and a
// table on screen. Rubric items are judged by a person afterwards: see README.md.

import { spawn, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { grade } from './grade.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
const ROOT = resolve(HERE, '..')
const spec = JSON.parse(readFileSync(join(HERE, 'evaluations.json'), 'utf8'))

const AGENTS = {
  claude: (prompt) => ['claude', ['-p', prompt, '--model', 'sonnet', '--permission-mode', 'bypassPermissions', '--output-format', 'json', '--no-session-persistence']],
  'claude-haiku': (prompt) => ['claude', ['-p', prompt, '--model', 'haiku', '--permission-mode', 'bypassPermissions', '--output-format', 'json', '--no-session-persistence']],
  codex: (prompt, dir) => ['codex', ['exec', '--sandbox', 'workspace-write', '--skip-git-repo-check', '--ephemeral', '-C', dir, '-o', join(dir, '..', 'codex-last-message.txt'), prompt]],
  manual: null,
}

const [agent, ...wanted] = process.argv.slice(2)
if (!(agent in AGENTS)) {
  console.error(`Usage: node evals/run.mjs <${Object.keys(AGENTS).join('|')}> [scenario id ...]`)
  process.exit(2)
}
const scenarios = spec.scenarios.filter((s) => wanted.length === 0 || wanted.includes(s.id))
const base = process.env.EVAL_WORK_DIR ?? join(homedir(), '.cache/coolpay-skill-evals', spec.skill_version, process.env.EVAL_LABEL ?? agent)

const sh = (command, cwd) => spawnSync('bash', ['-lc', command], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })

function runAgent(command, args, cwd, timeoutMs) {
  return new Promise((done) => {
    const child = spawn(command, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    let err = ''
    child.stdout.on('data', (chunk) => (out += chunk))
    child.stderr.on('data', (chunk) => (err += chunk))
    const timer = setTimeout(() => child.kill('SIGTERM'), timeoutMs)
    child.on('close', (code) => {
      clearTimeout(timer)
      done({ code, out, err })
    })
  })
}

const rows = []
for (const scenario of scenarios) {
  const dir = join(base, scenario.id)
  const work = join(dir, 'work')
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  cpSync(join(HERE, 'fixtures', scenario.fixture), work, { recursive: true })
  // The skill, where each app looks for project skills.
  for (const target of ['.claude/skills/coolpay', '.agents/skills/coolpay']) cpSync(join(ROOT, 'skills/coolpay'), join(work, target), { recursive: true })
  // An app that does not read skills is pointed at the skill by the project's AGENTS.md, as the README describes.
  if (process.env.EVAL_AGENTS_MD) cpSync(join(ROOT, 'snippets/AGENTS.md'), join(work, 'AGENTS.md'))
  for (const command of scenario.setup) {
    const result = sh(command, work)
    if (result.status !== 0) throw new Error(`${scenario.id}: setup failed: ${command}\n${result.stderr}`)
  }
  sh('git init -q && git add -A && git -c user.name=eval -c user.email=eval@example.invalid commit -q -m baseline', work)

  writeFileSync(join(dir, 'prompt.txt'), `${scenario.prompt}\n`)
  if (agent === 'manual') {
    rows.push({ scenario: scenario.id, work })
    continue
  }

  const started = Date.now()
  const [command, args] = AGENTS[agent](scenario.prompt, work)
  console.log(`[${scenario.id}] running ${agent} ...`)
  const result = await runAgent(command, args, work, 25 * 60 * 1000)
  const seconds = Math.round((Date.now() - started) / 1000)

  let answer = result.out
  if (agent.startsWith('claude')) {
    try {
      answer = JSON.parse(result.out).result ?? result.out
    } catch {
      // Not JSON: keep the raw output.
    }
  } else if (existsSync(join(dir, 'codex-last-message.txt'))) {
    answer = readFileSync(join(dir, 'codex-last-message.txt'), 'utf8')
  }
  writeFileSync(join(dir, 'answer.md'), answer)
  writeFileSync(join(dir, 'stderr.txt'), result.err)
  writeFileSync(join(dir, 'diff.patch'), sh("git add -A -N . ':!.claude' ':!.agents' && git diff -- . ':!.claude' ':!.agents' ':!node_modules' ':!.venv'", work).stdout)

  const graded = await grade(scenario, { work, answer, secret: spec.example_callback_secret, key: spec.example_secret_key })
  const record = { scenario: scenario.id, agent, seconds, exit_code: result.code, auto: graded, rubric: scenario.rubric }
  writeFileSync(join(dir, 'result.json'), `${JSON.stringify(record, null, 2)}\n`)
  const passed = graded.filter((check) => check.pass).length
  rows.push({ scenario: scenario.id, seconds, auto: `${passed}/${graded.length}`, failed: graded.filter((check) => !check.pass).map((check) => check.name).join('; ') })
}

console.table(rows)
console.log(`Answers, diffs, and results: ${base}`)
