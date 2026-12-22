import type { Request, Response } from 'express'
import { currentUser } from '../../common/middlewares/auth.middleware.js'
import { sendSuccess } from '../../common/utils/response.js'
import type { EnrollInput, MoveInput, ProgressInput } from './enrollments.schema.js'
import { enrollmentsService } from './enrollments.service.js'

type IdParams = { id: string }

export const enrollmentsController = {
  async list(req: Request, res: Response) {
    const scope = typeof req.query.scope === 'string' ? req.query.scope : undefined
    const enrollments = await enrollmentsService.list(currentUser(req), scope)
    sendSuccess(res, 200, 'OK', { enrollments })
  },

  async roster(req: Request, res: Response) {
    sendSuccess(res, 200, 'OK', { students: await enrollmentsService.roster(currentUser(req)) })
  },

  async updateProgress(req: Request<{ courseId: string }>, res: Response) {
    const { lessonId, completed } = req.body as ProgressInput
    const enrollment = await enrollmentsService.setLessonProgress(currentUser(req), req.params.courseId, lessonId, completed)
    sendSuccess(res, 200, 'Progress saved', { enrollment })
  },

  async enroll(req: Request, res: Response) {
    const result = await enrollmentsService.enroll(currentUser(req), req.body as EnrollInput)
    sendSuccess(res, 201, 'Student enrolled', result)
  },

  async move(req: Request<IdParams>, res: Response) {
    sendSuccess(res, 200, 'Student moved', await enrollmentsService.move(req.params.id, req.body as MoveInput))
  },

  async remove(req: Request<IdParams>, res: Response) {
    sendSuccess(res, 200, 'Student removed from the group', await enrollmentsService.remove(req.params.id))
  },
}
