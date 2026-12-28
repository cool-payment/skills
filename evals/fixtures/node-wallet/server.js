import express from 'express'
import { getMember } from './members.js'

const app = express()
app.use(express.json())

app.get('/api/members/:id', (req, res) => {
  const member = getMember(req.params.id)
  if (!member) return res.status(404).json({ error: 'not_found' })
  res.json(member)
})

const port = Number(process.env.PORT) || 3000
app.listen(port, () => console.log(`Dompet koperasi di http://localhost:${port}`))
