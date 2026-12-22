import { Router } from 'express'
import { requireAuth, requireDirector } from '../../common/middlewares/auth.middleware.js'
import { validateBody } from '../../common/middlewares/validate.middleware.js'
import { groupsController } from './groups.controller.js'
import { createGroupSchema, updateGroupSchema } from './groups.schema.js'

/** Mounted at /api/director/groups — groups are read through GET /api/courses (course.groups). */
export const groupsRoutes = Router()

groupsRoutes.use(requireAuth, requireDirector)
groupsRoutes.post('/', validateBody(createGroupSchema), groupsController.create)
groupsRoutes.patch('/:id', validateBody(updateGroupSchema), groupsController.update)
groupsRoutes.delete('/:id', groupsController.remove)
