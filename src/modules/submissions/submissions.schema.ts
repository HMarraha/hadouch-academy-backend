import { z } from 'zod'

export const submitLabSchema = z.object({
  fileName: z.string().optional(),
  fileDataBase64: z.string({ error: 'File payload is empty.' }).min(1, 'File payload is empty.'),
})

export const reviewSubmissionSchema = z.object({
  feedback: z.string().trim().max(600).optional(),
})

export type SubmitLabInput = z.infer<typeof submitLabSchema>
export type ReviewSubmissionInput = z.infer<typeof reviewSubmissionSchema>
