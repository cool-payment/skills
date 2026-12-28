// Orders in a JSON file. Enough for a small shop and for the demo.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const FILE = process.env.ORDERS_FILE ?? './data/orders.json'

function load() {
  if (!existsSync(FILE)) return { next: 1001, orders: {} }
  return JSON.parse(readFileSync(FILE, 'utf8'))
}

function save(db) {
  mkdirSync(dirname(FILE), { recursive: true })
  writeFileSync(FILE, JSON.stringify(db, null, 2))
}

export function createOrder({ items, shippingFee, customer }) {
  const db = load()
  const number = `ORDER-${db.next++}`
  const total = items.reduce((sum, item) => sum + item.qty * item.price, 0) + shippingFee
  const order = { number, items, shippingFee, total, customer, status: 'pending', createdAt: new Date().toISOString() }
  db.orders[number] = order
  save(db)
  return order
}

export function getOrder(number) {
  return load().orders[number] ?? null
}

export function updateOrder(number, changes) {
  const db = load()
  if (!db.orders[number]) return null
  db.orders[number] = { ...db.orders[number], ...changes }
  save(db)
  return db.orders[number]
}
