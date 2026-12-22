import { z } from 'zod'

export const CALENDAR_TYPES = ['Lecture', 'Seminar / Lab', 'Exam / Deadline', 'Office Hours', 'Personal Study'] as const
const REQUIRED = 'Valid title, date (YYYY-MM-DD), and start time (HH:MM) are required.'

export const createEventSchema = z.object({
  title: z.string({ error: REQUIRED }).trim().min(1, REQUIRED).max(120),
  date: z.string({ error: REQUIRED }).trim().regex(/^\d{4}-\d{2}-\d{2}$/, REQUIRED),
  startTime: z.string({ error: REQUIRED }).trim().regex(/^\d{2}:\d{2}$/, REQUIRED),
  endTime: z.string().trim().max(10).optional(),
  location: z.string().trim().max(100).optional(),
  description: z.string().trim().max(400).optional(),
  courseId: z.string().trim().max(60).optional().nullable(),
  type: z.enum(CALENDAR_TYPES).catch('Personal Study'),
})

export type CreateEventInput = z.infer<typeof createEventSchema>
