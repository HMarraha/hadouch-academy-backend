import type { Request, Response } from 'express'
import { currentUser } from '../../common/middlewares/auth.middleware.js'
import { sendSuccess } from '../../common/utils/response.js'
import type { CreateReplyInput, CreateThreadInput } from './forums.schema.js'
import { forumsService } from './forums.service.js'

type IdParams = { id: string }

export const forumsController = {
  async list(req: Request, res: Response) {
    sendSuccess(res, 200, 'OK', { threads: await forumsService.list(req.user) })
  },

  async create(req: Request, res: Response) {
    const thread = await forumsService.create(currentUser(req), req.body as CreateThreadInput)
    sendSuccess(res, 201, 'Thread created', { thread })
  },

  async reply(req: Request<IdParams>, res: Response) {
    const thread = await forumsService.reply(currentUser(req), req.params.id, req.body as CreateReplyInput)
    sendSuccess(res, 201, 'Reply posted', { thread })
  },

  async upvote(req: Request<IdParams>, res: Response) {
    const thread = await forumsService.toggleUpvote(currentUser(req), req.params.id)
    sendSuccess(res, 200, 'OK', { thread })
  },
}
