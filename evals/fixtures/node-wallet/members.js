// Members and their balance, in a JSON file.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const FILE = process.env.MEMBERS_FILE ?? './data/members.json'
const SEED = {
  'USER-1': { id: 'USER-1', name: 'Budi Santoso', balance: 0 },
  'USER-2': { id: 'USER-2', name: 'Siti Aminah', balance: 50000 },
}

function load() {
  return existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : structuredClone(SEED)
}

function save(members) {
  mkdirSync(dirname(FILE), { recursive: true })
  writeFileSync(FILE, JSON.stringify(members, null, 2))
}

export function getMember(id) {
  return load()[id] ?? null
}

export function updateMember(id, changes) {
  const members = load()
  if (!members[id]) return null
  members[id] = { ...members[id], ...changes }
  save(members)
  return members[id]
}
