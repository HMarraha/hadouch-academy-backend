import type { Request, Response } from 'express'
import { currentUser } from '../../common/middlewares/auth.middleware.js'
import { sendSuccess } from '../../common/utils/response.js'
import type { CreateEventInput } from './calendar.schema.js'
import { calendarService } from './calendar.service.js'

export const calendarController = {
  async list(req: Request, res: Response) {
    sendSuccess(res, 200, 'OK', { events: await calendarService.list(req.user) })
  },

  async create(req: Request, res: Response) {
    const event = await calendarService.create(currentUser(req), req.body as CreateEventInput)
    sendSuccess(res, 201, 'Event created', { event })
  },

  async remove(req: Request<{ id: string }>, res: Response) {
    sendSuccess(res, 200, 'Event deleted', await calendarService.remove(currentUser(req), req.params.id))
  },
}
