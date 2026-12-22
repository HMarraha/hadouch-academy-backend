import { Router } from 'express'
import { requireAuth, requireFaculty } from '../../common/middlewares/auth.middleware.js'
import { validateBody } from '../../common/middlewares/validate.middleware.js'
import { submissionsController } from './submissions.controller.js'
import { reviewSubmissionSchema, submitLabSchema } from './submissions.schema.js'

/** Mounted at /api */
export const submissionsRoutes = Router()

submissionsRoutes.get('/submissions', requireAuth, submissionsController.list)
submissionsRoutes.patch(
  '/submissions/:submissionId',
  requireAuth,
  requireFaculty,
  validateBody(reviewSubmissionSchema),
  submissionsController.review,
)
submissionsRoutes.post(
  '/courses/:courseId/lessons/:lessonId/submissions',
  requireAuth,
  validateBody(submitLabSchema),
  submissionsController.submit,
)
