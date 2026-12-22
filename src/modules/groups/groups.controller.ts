import type { Request, Response } from 'express'
import { sendSuccess } from '../../common/utils/response.js'
import type { CreateGroupInput, UpdateGroupInput } from './groups.schema.js'
import { groupsService } from './groups.service.js'

type IdParams = { id: string }

export const groupsController = {
  async create(req: Request, res: Response) {
    sendSuccess(res, 201, 'Group created', await groupsService.create(req.body as CreateGroupInput))
  },

  async update(req: Request<IdParams>, res: Response) {
    sendSuccess(res, 200, 'Group updated', await groupsService.update(req.params.id, req.body as UpdateGroupInput))
  },

  async remove(req: Request<IdParams>, res: Response) {
    sendSuccess(res, 200, 'Group deleted', await groupsService.remove(req.params.id))
  },
}
