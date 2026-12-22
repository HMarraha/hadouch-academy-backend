import type { Request, Response } from 'express'
import { currentUser } from '../../common/middlewares/auth.middleware.js'
import { sendSuccess } from '../../common/utils/response.js'
import type { CreateUserInput, ResetPasswordInput, ResolveInquiryInput, SetStatusInput } from './director.schema.js'
import { directorService } from './director.service.js'

type IdParams = { id: string }

export const directorController = {
  async overview(_req: Request, res: Response) {
    sendSuccess(res, 200, 'OK', await directorService.overview())
  },

  async approveRegistration(req: Request<IdParams>, res: Response) {
    const result = await directorService.approveRegistration(currentUser(req), req.params.id)
    sendSuccess(res, 200, 'Registration approved', result)
  },

  async rejectRegistration(req: Request<IdParams>, res: Response) {
    sendSuccess(res, 200, 'Registration rejected', await directorService.rejectRegistration(req.params.id))
  },

  async createUser(req: Request, res: Response) {
    const result = await directorService.createUser(currentUser(req), req.body as CreateUserInput)
    sendSuccess(res, 201, 'Account created', result)
  },

  async setStatus(req: Request<IdParams>, res: Response) {
    const result = await directorService.setStatus(currentUser(req), req.params.id, req.body as SetStatusInput)
    sendSuccess(res, 200, 'Account updated', result)
  },

  async resetPassword(req: Request<IdParams>, res: Response) {
    const { newPassword } = req.body as ResetPasswordInput
    sendSuccess(res, 200, 'Password updated', await directorService.resetPassword(req.params.id, newPassword))
  },

  async deleteUser(req: Request<IdParams>, res: Response) {
    sendSuccess(res, 200, 'Account deleted', await directorService.deleteUser(currentUser(req), req.params.id))
  },

  async resolveInquiry(req: Request<IdParams>, res: Response) {
    const result = await directorService.resolveInquiry(currentUser(req), req.params.id, req.body as ResolveInquiryInput)
    sendSuccess(res, 200, 'Inquiry updated', result)
  },
}
