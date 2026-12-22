import { Router } from 'express'
import { requireAuth, requireDirector } from '../../common/middlewares/auth.middleware.js'
import { validateBody } from '../../common/middlewares/validate.middleware.js'
import { directorController } from './director.controller.js'
import { createUserSchema, resetPasswordSchema, resolveInquirySchema, setStatusSchema } from './director.schema.js'

/** Mounted at /api/director — every route is director-only. */
export const directorRoutes = Router()

directorRoutes.use(requireAuth, requireDirector)

directorRoutes.get('/overview', directorController.overview)
directorRoutes.post('/registrations/:id/approve', directorController.approveRegistration)
directorRoutes.delete('/registrations/:id', directorController.rejectRegistration)
directorRoutes.post('/users', validateBody(createUserSchema), directorController.createUser)
directorRoutes.patch('/users/:id/status', validateBody(setStatusSchema), directorController.setStatus)
directorRoutes.patch('/users/:id/password', validateBody(resetPasswordSchema), directorController.resetPassword)
directorRoutes.delete('/users/:id', directorController.deleteUser)
directorRoutes.patch('/inquiries/:id', validateBody(resolveInquirySchema), directorController.resolveInquiry)
