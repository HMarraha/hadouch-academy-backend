import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { env } from './config/env.js'
import { NotFoundError } from './common/errors/http-errors.js'
import { errorMiddleware } from './common/middlewares/error.middleware.js'
import { prisma } from './lib/prisma.js'
import { authRoutes } from './modules/auth/auth.routes.js'
import { calendarRoutes } from './modules/calendar/calendar.routes.js'
import { contactRoutes } from './modules/contact/contact.routes.js'
import { coursesRoutes } from './modules/courses/courses.routes.js'
import { directorRoutes } from './modules/director/director.routes.js'
import {
  directorEnrollmentsRoutes,
  enrollmentsRoutes,
  professorRoutes,
} from './modules/enrollments/enrollments.routes.js'
import { filesRoutes } from './modules/files/files.routes.js'
import { forumsRoutes } from './modules/forums/forums.routes.js'
import { groupsRoutes } from './modules/groups/groups.routes.js'
import { submissionsRoutes } from './modules/submissions/submissions.routes.js'

export const app = express()

app.disable('x-powered-by')
// behind nginx / a load balancer in production: trust the first proxy so rate limits see the real client IP
app.set('trust proxy', 1)

app.use(helmet())
app.use(cors({ origin: env.corsOrigins, exposedHeaders: ['Content-Disposition'] }))
// uploads travel as base64 inside JSON (8 MB file ≈ 11 MB encoded)
app.use(express.json({ limit: '12mb' }))

app.get('/api/health', async (_req, res) => {
  const db = await prisma.$queryRaw`SELECT 1`.then(() => 'ok').catch(() => 'down')
  res.status(db === 'ok' ? 200 : 503).json({ status: db === 'ok' ? 'ok' : 'degraded', db })
})

app.use('/api/auth', authRoutes)
app.use('/api/courses', coursesRoutes)
app.use('/api/director/groups', groupsRoutes)
app.use('/api/director/enrollments', directorEnrollmentsRoutes)
app.use('/api/director', directorRoutes)
app.use('/api/professor', professorRoutes)
app.use('/api/enrollments', enrollmentsRoutes)
app.use('/api/calendar', calendarRoutes)
app.use('/api/forums', forumsRoutes)
app.use('/api/files', filesRoutes)
app.use('/api', submissionsRoutes)
app.use('/api', contactRoutes)

app.use((_req, _res, next) => next(new NotFoundError('API endpoint not found.')))

// fhal dima lakheri
app.use(errorMiddleware)
