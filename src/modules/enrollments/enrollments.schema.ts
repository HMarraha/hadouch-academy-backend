import { z } from 'zod'

const id = (label: string) => z.string({ error: `${label} is required.` }).trim().min(1, `${label} is required.`).max(120)

export const progressSchema = z.object({
  lessonId: id('Lesson ID').max(80),
  completed: z.boolean().default(false),
})

/** Director: put a student into a group (the group decides the course). */
export const enrollSchema = z.object({
  userId: id('Student'),
  groupId: id('Group'),
})

/** Director: move a student to another group of the same course. */
export const moveSchema = z.object({
  groupId: id('Group'),
})

export type ProgressInput = z.infer<typeof progressSchema>
export type EnrollInput = z.infer<typeof enrollSchema>
export type MoveInput = z.infer<typeof moveSchema>
