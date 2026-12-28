import express from 'express'
import { createCheckout, handleCallback } from './coolpay.js'
import { createOrder, getOrder } from './store.js'

const app = express()
app.use(express.json())
app.use(express.static('public'))

const PRODUCTS = {
  'lapis-legit': { name: 'Kue lapis legit', price: 180000 },
  'bolu-pandan': { name: 'Bolu pandan', price: 35000 },
}
const SHIPPING_FEE = 4500

// The customer presses "Pesan": the order is created and waits for payment.
app.post('/api/orders', (req, res) => {
  const lines = Array.isArray(req.body?.items) ? req.body.items : []
  const items = lines
    .filter((line) => PRODUCTS[line.id] && Number.isInteger(line.qty) && line.qty > 0)
    .map((line) => ({ name: PRODUCTS[line.id].name, qty: line.qty, price: PRODUCTS[line.id].price }))
  if (items.length === 0) return res.status(422).json({ error: 'empty_order' })
  const order = createOrder({ items, shippingFee: SHIPPING_FEE, customer: { name: req.body.name ?? '', email: req.body.email ?? '' } })
  res.status(201).json(order)
})

app.get('/api/orders/:number', (req, res) => {
  const order = getOrder(req.params.number)
  if (!order) return res.status(404).json({ error: 'not_found' })
  res.json(order)
})

// The customer presses "Bayar": the server creates the checkout session and returns only the token.
app.post('/api/orders/:number/checkout', async (req, res) => {
  const order = getOrder(req.params.number)
  if (!order) return res.status(404).json({ error: 'not_found' })
  if (order.status !== 'pending') return res.status(409).json({ error: 'order_not_pending' })
  try {
    res.json({ token: await createCheckout(order) })
  } catch (err) {
    res.status(502).json({ error: err.message })
  }
})

app.post('/coolpay/callback', handleCallback)

const port = Number(process.env.PORT) || 3000
app.listen(port, () => console.log(`Toko Kue di http://localhost:${port}`))
