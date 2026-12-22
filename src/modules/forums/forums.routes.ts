import { Router } from 'express'
import { authenticate, requireAuth } from '../../common/middlewares/auth.middleware.js'
import { validateBody } from '../../common/middlewares/validate.middleware.js'
import { forumsController } from './forums.controller.js'
import { createReplySchema, createThreadSchema } from './forums.schema.js'

export const forumsRoutes = Router()

forumsRoutes.get('/', authenticate, forumsController.list)
forumsRoutes.post('/', requireAuth, validateBody(createThreadSchema), forumsController.create)
forumsRoutes.post('/:id/replies', requireAuth, validateBody(createReplySchema), forumsController.reply)
forumsRoutes.post('/:id/upvote', requireAuth, forumsController.upvote)
