import { z } from 'zod'

export const FORUM_CATEGORIES = ['Question', 'Study Group', 'Resource', 'Announcement'] as const
const DESCRIPTIVE = 'Please provide a descriptive thread title and message body.'

export const createThreadSchema = z.object({
  title: z.string({ error: DESCRIPTIVE }).trim().min(4, DESCRIPTIVE).max(160),
  body: z.string({ error: DESCRIPTIVE }).trim().min(8, DESCRIPTIVE).max(2500),
  courseId: z.string().trim().max(60).optional().nullable(),
  category: z.enum(FORUM_CATEGORIES, { error: 'Invalid forum category.' }),
})

export const createReplySchema = z.object({
  body: z.string({ error: 'Reply cannot be empty.' }).trim().min(2, 'Reply cannot be empty.').max(2000),
})

export type CreateThreadInput = z.infer<typeof createThreadSchema>
export type CreateReplyInput = z.infer<typeof createReplySchema>
