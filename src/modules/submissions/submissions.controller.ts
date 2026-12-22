import type { Request, Response } from 'express'
import { currentUser } from '../../common/middlewares/auth.middleware.js'
import { sendSuccess } from '../../common/utils/response.js'
import type { ReviewSubmissionInput, SubmitLabInput } from './submissions.schema.js'
import { submissionsService } from './submissions.service.js'

export const submissionsController = {
  async list(req: Request, res: Response) {
    const courseId = typeof req.query.courseId === 'string' ? req.query.courseId.slice(0, 80) : undefined
    sendSuccess(res, 200, 'OK', { submissions: await submissionsService.list(currentUser(req), courseId) })
  },

  async submit(req: Request<{ courseId: string; lessonId: string }>, res: Response) {
    const submission = await submissionsService.submit(
      currentUser(req),
      req.params.courseId,
      req.params.lessonId,
      req.body as SubmitLabInput,
    )
    sendSuccess(res, 201, 'Submission received', { submission })
  },

  async review(req: Request<{ submissionId: string }>, res: Response) {
    const submission = await submissionsService.review(
      currentUser(req),
      req.params.submissionId,
      req.body as ReviewSubmissionInput,
    )
    sendSuccess(res, 200, 'Submission reviewed', { submission })
  },
}
