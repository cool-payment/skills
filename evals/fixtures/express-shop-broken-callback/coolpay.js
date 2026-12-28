// CoolPay popup checkout for Toko Kue.
import { createHmac } from 'node:crypto'
import { getOrder, updateOrder } from './store.js'

const API = 'https://api.coolpay.id'

export async function createCheckout(order) {
  const attempt = (order.coolpay?.attempt ?? 0) + 1
  const res = await fetch(`${API}/v1/checkout/sessions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.COOLPAY_SECRET_KEY}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': `order-${order.number}-${order.total}-${attempt}`,
    },
    body: JSON.stringify({
      merchant_ref: order.number,
      amount: order.total,
      shipping_fee: order.shippingFee,
      items: order.items,
      customer: order.customer,
      expires_in: 3600,
    }),
  })
  const session = await res.json()
  if (!res.ok) throw new Error(session.errorCode ?? 'coolpay_error')
  updateOrder(order.number, { coolpay: { sessionId: session.id, token: session.token, amount: order.total, mode: session.mode, expiresAt: session.expires_at, attempt } })
  return session.token
}

export function handleCallback(req, res) {
  const signature = createHmac('sha256', process.env.COOLPAY_SECRET_KEY).update(JSON.stringify(req.body)).digest('hex')
  if (signature !== req.get('X-CoolPay-Signature')) {
    return res.status(401).json({ error: 'invalid_signature' })
  }
  const event = req.body
  const order = getOrder(event.merchant_ref)
  if (order && event.event === 'payment.succeeded' && event.amount === order.total) {
    updateOrder(order.number, { status: 'paid', paidAt: event.paid_at, coolpayReference: event.reference })
  }
  res.json({ received: true })
}
