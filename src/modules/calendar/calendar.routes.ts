import { Router } from 'express'
import { authenticate, requireAuth } from '../../common/middlewares/auth.middleware.js'
import { validateBody } from '../../common/middlewares/validate.middleware.js'
import { calendarController } from './calendar.controller.js'
import { createEventSchema } from './calendar.schema.js'

export const calendarRoutes = Router()

calendarRoutes.get('/', authenticate, calendarController.list)
calendarRoutes.post('/', requireAuth, validateBody(createEventSchema), calendarController.create)
calendarRoutes.delete('/:id', requireAuth, calendarController.remove)
