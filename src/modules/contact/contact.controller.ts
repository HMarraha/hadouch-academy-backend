import type { Request, Response } from 'express'
import { sendSuccess } from '../../common/utils/response.js'
import type { ContactInput } from './contact.schema.js'
import { contactService } from './contact.service.js'

export const contactController = {
  async submit(req: Request, res: Response) {
    sendSuccess(res, 201, 'Inquiry received', await contactService.submit(req.body as ContactInput))
  },

  mapsConfig(_req: Request, res: Response) {
    sendSuccess(res, 200, 'OK', contactService.mapsConfig())
  },
}
