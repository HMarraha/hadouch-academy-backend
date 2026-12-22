import { Router } from 'express'
import { contactRateLimit } from '../../common/middlewares/rate-limit.middleware.js'
import { validateBody } from '../../common/middlewares/validate.middleware.js'
import { contactController } from './contact.controller.js'
import { contactSchema } from './contact.schema.js'

/** Mounted at /api */
export const contactRoutes = Router()

contactRoutes.post('/contact', contactRateLimit, validateBody(contactSchema), contactController.submit)
contactRoutes.get('/maps-config', contactController.mapsConfig)
