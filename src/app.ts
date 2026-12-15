import express from 'express'
import cors from 'cors'
import { errorMiddleware } from './common/middlewares/error.middleware.js'

export const app = express()

app.use(cors({ origin: process.env.CORS_ORIGIN }))
app.use(express.json())

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

// fhal dima lakheri
app.use(errorMiddleware)
