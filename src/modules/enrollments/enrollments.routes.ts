import { Router } from 'express'
import { requireAuth, requireDirector, requireFaculty } from '../../common/middlewares/auth.middleware.js'
import { validateBody } from '../../common/middlewares/validate.middleware.js'
import { enrollmentsController } from './enrollments.controller.js'
import { enrollSchema, moveSchema, progressSchema } from './enrollments.schema.js'

/** Mounted at /api/enrollments */
export const enrollmentsRoutes = Router()

enrollmentsRoutes.use(requireAuth)
enrollmentsRoutes.get('/', enrollmentsController.list)
enrollmentsRoutes.post('/:courseId/progress', validateBody(progressSchema), enrollmentsController.updateProgress)

/** Mounted at /api/professor */
export const professorRoutes = Router()

professorRoutes.get('/students', requireAuth, requireFaculty, enrollmentsController.roster)

/** Mounted at /api/director/enrollments */
export const directorEnrollmentsRoutes = Router()

directorEnrollmentsRoutes.use(requireAuth, requireDirector)
directorEnrollmentsRoutes.post('/', validateBody(enrollSchema), enrollmentsController.enroll)
directorEnrollmentsRoutes.patch('/:id', validateBody(moveSchema), enrollmentsController.move)
directorEnrollmentsRoutes.delete('/:id', enrollmentsController.remove)
