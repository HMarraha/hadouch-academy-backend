import { Router } from 'express'
import { requireAuth } from '../../common/middlewares/auth.middleware.js'
import { filesController } from './files.controller.js'

export const filesRoutes = Router()

filesRoutes.get('/:fileId', requireAuth, filesController.download)
