import type { Request, Response } from 'express'
import { currentUser } from '../../common/middlewares/auth.middleware.js'
import { sendSuccess } from '../../common/utils/response.js'
import type { ChangePasswordInput, LoginInput, RegisterInput } from './auth.schema.js'
import { authService } from './auth.service.js'

export const authController = {
  async me(req: Request, res: Response) {
    sendSuccess(res, 200, 'OK', await authService.me(currentUser(req)))
  },

  async login(req: Request, res: Response) {
    sendSuccess(res, 200, 'Signed in', await authService.login(req.body as LoginInput))
  },

  async register(req: Request, res: Response) {
    const result = await authService.register(req.body as RegisterInput)
    sendSuccess(res, 201, 'Registration received. The administration will review it shortly.', result)
  },

  async changePassword(req: Request, res: Response) {
    const result = await authService.changePassword(currentUser(req), req.body as ChangePasswordInput)
    sendSuccess(res, 200, 'Password updated', result)
  },
}
