import { z } from 'zod'

const text = (max: number) => z.string().trim().max(max)

const groupFields = {
  name: text(60).min(1, 'Group name is required (e.g. Group A).'),
  /** null / '' = no professor assigned yet */
  professorId: text(120)
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? undefined : v || null)),
  schedule: text(120).min(3, 'Timetable is required (e.g. Mon & Wed · 18:00 – 20:00).'),
  room: text(80).min(1, 'Room is required.'),
  capacity: z.coerce
    .number({ error: 'Capacity is required.' })
    .int('Capacity must be a whole number.')
    .min(1, 'Capacity must be between 1 and 200.')
    .max(200, 'Capacity must be between 1 and 200.'),
  startDate: z
    .union([z.literal(''), z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must use YYYY-MM-DD.')])
    .nullable()
    .optional()
    .transform((v) => (v === undefined ? undefined : v || null)),
}

export const createGroupSchema = z.object({
  courseId: text(80).min(1, 'Course is required.'),
  ...groupFields,
})

export const updateGroupSchema = z.object(groupFields).partial()

export type CreateGroupInput = z.infer<typeof createGroupSchema>
export type UpdateGroupInput = z.infer<typeof updateGroupSchema>
