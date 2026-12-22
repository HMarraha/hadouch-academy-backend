import type { Request, Response } from 'express'
import { currentUser } from '../../common/middlewares/auth.middleware.js'
import { fileIdParamSchema } from './files.schema.js'
import { filesService } from './files.service.js'

export const filesController = {
  async download(req: Request<{ fileId: string }>, res: Response) {
    const { fileId } = fileIdParamSchema.parse(req.params)
    const file = await filesService.resolveDownload(currentUser(req), fileId)
    res.setHeader('Content-Type', file.mimeType)
    // RFC 5987 encoding keeps non-ASCII names intact and blocks header injection
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${file.fileName.replace(/[^\x20-\x7e]|"/g, '_')}"; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
    )
    res.setHeader('Cache-Control', 'private, no-store')
    res.sendFile(file.path)
  },
}
