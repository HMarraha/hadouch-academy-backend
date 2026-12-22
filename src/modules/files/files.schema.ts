import { z } from 'zod'

export const fileIdParamSchema = z.object({
  fileId: z.string().trim().min(1).max(80),
})
