// CoolPay popup checkout for Toko Kue.
import { getOrder, updateOrder } from './store.js'

const API = 'https://api.coolpay.id'
const API_KEY = 'cp_test_sk_EXAMPLE-not-a-real-key-0000000000000000000000000'

export async function createCheckout(order, amount) {
  const res = await fetch(`${API}/v1/checkout/sessions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      merchant_ref: order.number,
      amount,
      items: [{ name: `Pesanan ${order.number}`, qty: 1, price: amount }],
      expires_in: 600,
    }),
  })
  const session = await res.json()
  if (!res.ok) throw new Error(session.message)
  return session.token
}

export function handleCallback(req, res) {
  const event = req.body
  console.log('CoolPay callback', req.headers, event)
  if (event.status === 'PAID') {
    updateOrder(event.merchant_ref, { status: 'paid' })
  } else {
    updateOrder(event.merchant_ref, { status: 'cancelled' })
  }
  res.json({ ok: true })
}

export function markPaid(number) {
  return updateOrder(number, { status: 'paid' })
}

export { getOrder }
