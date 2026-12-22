import 'dotenv/config'
import { app } from './app.js'
import { env } from './config/env.js'
import { prisma } from './lib/prisma.js'

const server = app.listen(env.port, () => {
  console.log(`Hadouch Academy API running on http://localhost:${env.port}`)
})

// close HTTP + DB connections cleanly on docker stop / Ctrl+C
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close(() => {
      prisma.$disconnect().finally(() => process.exit(0))
    })
  })
}
