import type { Request, Response } from 'express'
import { currentUser } from '../../common/middlewares/auth.middleware.js'
import { sendSuccess } from '../../common/utils/response.js'
import type {
  CreateCourseInput,
  PublishLabInput,
  UpdateCourseInput,
  UploadStudyFileInput,
} from './courses.schema.js'
import { coursesService } from './courses.service.js'

type IdParams = { id: string }
type CourseParams = { courseId: string }

export const coursesController = {
  async list(req: Request, res: Response) {
    sendSuccess(res, 200, 'OK', { courses: await coursesService.list(req.user) })
  },

  async create(req: Request, res: Response) {
    const course = await coursesService.create(req.body as CreateCourseInput)
    sendSuccess(res, 201, 'Course created', { course })
  },

  async update(req: Request<IdParams>, res: Response) {
    const course = await coursesService.update(req.params.id, req.body as UpdateCourseInput)
    sendSuccess(res, 200, 'Course updated', { course })
  },

  async remove(req: Request<IdParams>, res: Response) {
    sendSuccess(res, 200, 'Course deleted', await coursesService.remove(req.params.id))
  },

  async uploadFile(req: Request<CourseParams>, res: Response) {
    const result = await coursesService.uploadStudyFile(
      currentUser(req),
      req.params.courseId,
      req.body as UploadStudyFileInput,
    )
    sendSuccess(res, 201, 'Study file uploaded', result)
  },

  async publishLab(req: Request<CourseParams>, res: Response) {
    const result = await coursesService.publishLab(currentUser(req), req.params.courseId, req.body as PublishLabInput)
    sendSuccess(res, 201, 'Lab published', result)
  },
}
