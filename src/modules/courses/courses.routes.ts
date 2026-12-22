import { Router } from 'express'
import { authenticate, requireAuth, requireDirector, requireFaculty } from '../../common/middlewares/auth.middleware.js'
import { validateBody } from '../../common/middlewares/validate.middleware.js'
import { coursesController } from './courses.controller.js'
import { createCourseSchema, publishLabSchema, updateCourseSchema, uploadStudyFileSchema } from './courses.schema.js'

/** Mounted at /api/courses */
export const coursesRoutes = Router()

// public catalog; the director also sees unpublished courses
coursesRoutes.get('/', authenticate, coursesController.list)

// the catalog itself is managed by the director
coursesRoutes.post('/', requireAuth, requireDirector, validateBody(createCourseSchema), coursesController.create)
coursesRoutes.patch('/:id', requireAuth, requireDirector, validateBody(updateCourseSchema), coursesController.update)
coursesRoutes.delete('/:id', requireAuth, requireDirector, coursesController.remove)

// course material: the professors of the course, or the director
coursesRoutes.post(
  '/:courseId/files',
  requireAuth,
  requireFaculty,
  validateBody(uploadStudyFileSchema),
  coursesController.uploadFile,
)
coursesRoutes.post(
  '/:courseId/labs',
  requireAuth,
  requireFaculty,
  validateBody(publishLabSchema),
  coursesController.publishLab,
)
