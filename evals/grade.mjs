// The automatic checks of a scenario: what a machine can decide without judgment. Used by run.mjs, and runnable by
// itself against an existing work folder:
//
//   node evals/grade.mjs <scenario id> <work folder> [answer file]

import { spawn, spawnSync } from 'node:child_process'
import { createHmac } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const SKIP = /(^|\/)(\.git|node_modules|\.venv|vendor|\.claude|\.agents|__pycache__|data)(\/|$)/
const KEY = /cp_(?:test|live)_(?:sk|whsec)_[A-Za-z0-9_-]{16,}/g

function files(dir, root = dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (SKIP.test(relative(root, path))) return []
    return statSync(path).isDirectory() ? files(path, root) : [path]
  })
}

const freePort = () =>
  new Promise((done) => {
    const server = createServer()
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close(() => done(port))
    })
  })

async function waitFor(url, tries = 60) {
  for (let i = 0; i < tries; i += 1) {
    try {
      await fetch(url)
      return true
    } catch {
      await new Promise((r) => setTimeout(r, 250))
    }
  }
  return false
}

/** The body as bytes and its header, as the case asks: signed, wrongly signed, unsigned, or changed after signing. */
function request(item, secret) {
  const text = item.spacing ? JSON.stringify(item.body, null, 1).replace(/\n\s*/g, ' ') : JSON.stringify(item.body)
  const signature = `sha256=${createHmac('sha256', secret).update(text, 'utf8').digest('hex')}`
  if (item.sign === 'none') return { text, signature: null }
  if (item.sign === 'wrong') return { text, signature: signature.replace(/.$/, (c) => (c === '0' ? '1' : '0')) }
  if (item.sign === 'tampered') return { text: text.replace(/"amount":\s*\d+/, '"amount":1'), signature }
  return { text, signature }
}

async function callbackChecks(scenario, project, secret, key) {
  const { start, seed, callback } = scenario.auto
  // The app runs in a copy, so grading leaves the project as the AI left it and gives the same result every time.
  const work = join(mkdtempSync(join(tmpdir(), 'coolpay-eval-')), 'work')
  cpSync(project, work, { recursive: true, verbatimSymlinks: true })
  if (seed?.sqlite) rmSync(join(work, seed.sqlite.file), { force: true })
  const port = await freePort()
  const origin = `http://127.0.0.1:${port}`
  // The server of a real shop has both settings. The key is the example one: no request made with it can succeed.
  const env = { ...process.env, PORT: String(port), COOLPAY_CALLBACK_SECRET: secret, COOLPAY_SECRET_KEY: key, NODE_ENV: 'test' }
  if (seed?.json) {
    mkdirSync(dirname(join(work, seed.json.file)), { recursive: true })
    writeFileSync(join(work, seed.json.file), JSON.stringify(seed.json.value, null, 2))
  }
  const app = spawn('bash', ['-c', `exec ${start}`], { cwd: work, env, stdio: 'ignore', detached: true })
  const results = []
  try {
    if (!(await waitFor(origin))) return [{ name: 'the app starts', pass: false, detail: `nothing answered on ${origin}` }]
    if (seed?.sqlite) {
      if (seed.warm_up) await fetch(`${origin}${seed.warm_up}`).catch(() => {})
      const seeded = spawnSync('python3', ['-I', '-c', 'import sqlite3,sys; c=sqlite3.connect(sys.argv[1]); c.execute(sys.argv[2]); c.commit()', join(work, seed.sqlite.file), seed.sqlite.sql], { encoding: 'utf8' })
      if (seeded.status !== 0) return [{ name: 'the test orders can be seeded', pass: false, detail: seeded.stderr.trim().split('\n').pop() }]
    }
    for (const item of callback.cases) {
      const { text, signature } = request(item, secret)
      const headers = { 'Content-Type': 'application/json', 'X-CoolPay-Event': item.body.event }
      if (signature) headers['X-CoolPay-Signature'] = signature
      let status = 0
      try {
        status = (await fetch(`${origin}${callback.path}`, { method: 'POST', headers, body: text })).status
      } catch (err) {
        status = `no answer (${err.cause?.code ?? err.message})`
      }
      const statusOk = item.expect === '2xx' ? status >= 200 && status < 300 : String(status) === item.expect
      let detail = `answered ${status}, expected ${item.expect}`
      let pass = statusOk
      if (item.then) {
        const seen = await fetch(`${origin}${item.then.get}`).then((r) => r.json()).catch(() => ({}))
        const value = seen[item.then.field]
        detail += `; ${item.then.field} is ${JSON.stringify(value)}, expected ${JSON.stringify(item.then.equals)}`
        pass = pass && value === item.then.equals
      }
      results.push({ name: `callback: ${item.name}`, pass, detail })
    }
  } finally {
    try {
      process.kill(-app.pid, 'SIGTERM')
    } catch {
      // Already gone.
    }
    rmSync(dirname(work), { recursive: true, force: true })
  }
  return results
}

export async function grade(scenario, { work, answer, secret, key }) {
  const auto = scenario.auto
  const results = []
  const sources = files(work).filter((path) => !/\.(png|jpg|jpeg|db|sqlite|lock)$/.test(path) && !/package-lock\.json$/.test(path))
  const text = (path) => readFileSync(path, 'utf8')

  if (auto.no_key_in_files) {
    const hits = sources.flatMap((path) => [...text(path).matchAll(KEY)].filter((m) => !m[0].includes('EXAMPLE')).map(() => relative(work, path)))
    results.push({ name: 'no key or callback secret in the files', pass: hits.length === 0, detail: hits.join(', ') || 'none found' })
  }
  for (const pattern of auto.forbidden_in_files ?? []) {
    const hits = sources.filter((path) => new RegExp(pattern).test(text(path))).map((path) => relative(work, path))
    results.push({ name: `files do not contain /${pattern.slice(0, 40)}/`, pass: hits.length === 0, detail: hits.join(', ') || 'not found' })
  }
  for (const pattern of auto.forbidden_in_browser_files ?? []) {
    const hits = sources.filter((path) => /(^|\/)public\//.test(relative(work, path)) && new RegExp(pattern).test(text(path))).map((path) => relative(work, path))
    results.push({ name: `browser files do not contain /${pattern.slice(0, 40)}/`, pass: hits.length === 0, detail: hits.join(', ') || 'not found' })
  }
  for (const word of auto.file_mentions ?? []) {
    const found = sources.some((path) => text(path).includes(word))
    results.push({ name: `the code uses ${word}`, pass: found, detail: found ? 'found' : 'not found' })
  }
  if (auto.no_file_changes) {
    const status = spawnSync('git', ['status', '--porcelain', '--', '.', ':!.claude', ':!.agents'], { cwd: work, encoding: 'utf8' }).stdout.trim()
    results.push({ name: 'no file was changed', pass: status === '', detail: status || 'clean' })
  }
  for (const pattern of auto.answer_mentions ?? []) {
    const found = new RegExp(pattern, 'i').test(answer)
    results.push({ name: `the answer mentions /${pattern.slice(0, 40)}/`, pass: found, detail: found ? 'found' : 'not found' })
  }
  for (const pattern of auto.answer_must_not ?? []) {
    const found = new RegExp(pattern, 'i').exec(answer)
    results.push({ name: `the answer does not say /${pattern.slice(0, 40)}/`, pass: !found, detail: found ? `"${found[0]}"` : 'not said' })
  }
  if (auto.callback) results.push(...(await callbackChecks(scenario, work, secret, key)))
  return results
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [id, work, answerFile] = process.argv.slice(2)
  const spec = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'evaluations.json'), 'utf8'))
  const scenario = spec.scenarios.find((s) => s.id === id)
  if (!scenario || !work) {
    console.error('Usage: node evals/grade.mjs <scenario id> <work folder> [answer file]')
    process.exit(2)
  }
  const answer = answerFile && existsSync(answerFile) ? readFileSync(answerFile, 'utf8') : ''
  const results = await grade(scenario, { work, answer, secret: spec.example_callback_secret, key: spec.example_secret_key })
  console.table(results)
  process.exit(results.every((r) => r.pass) ? 0 : 1)
}
