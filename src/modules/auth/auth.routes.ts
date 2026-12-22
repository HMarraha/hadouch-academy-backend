import { Router } from 'express'
import { requireAuth } from '../../common/middlewares/auth.middleware.js'
import { authRateLimit, registerRateLimit } from '../../common/middlewares/rate-limit.middleware.js'
import { validateBody } from '../../common/middlewares/validate.middleware.js'
import { authController } from './auth.controller.js'
import { changePasswordSchema, loginSchema, registerSchema } from './auth.schema.js'

/** Mounted at /api/auth */
export const authRoutes = Router()

authRoutes.get('/me', requireAuth, authController.me)
authRoutes.post('/login', authRateLimit, validateBody(loginSchema), authController.login)
authRoutes.post('/register', registerRateLimit, validateBody(registerSchema), authController.register)
authRoutes.post(
  '/change-password',
  requireAuth,
  authRateLimit,
  validateBody(changePasswordSchema),
  authController.changePassword,
)
