import { z } from 'zod'
import { phoneField, usernameField } from '../auth/auth.schema.js'

const newPassword = (label = 'Password') =>
  z
    .string({ error: `${label} must be between 8 and 128 characters.` })
    .min(8, `${label} must be between 8 and 128 characters.`)
    .max(128, `${label} must be between 8 and 128 characters.`)

/** The director creates staff and walk-in students directly as active accounts. */
export const createUserSchema = z.object({
  name: z.string({ error: 'Full name is required.' }).trim().min(2, 'Full name is required.').max(100),
  username: usernameField,
  email: z.email('Valid email address is required.').trim().toLowerCase().max(160),
  phone: z
    .union([z.literal(''), phoneField])
    .optional()
    .transform((v) => v || null),
  password: newPassword(),
  role: z.enum(['student', 'professor', 'director'], { error: 'Role must be student, professor or director.' }),
})

export const resetPasswordSchema = z.object({
  newPassword: newPassword('New password'),
})

export const setStatusSchema = z.object({
  status: z.enum(['active', 'disabled'], { error: 'Status must be active or disabled.' }),
})

export const resolveInquirySchema = z.object({
  resolved: z.boolean().default(true),
})

export type CreateUserInput = z.infer<typeof createUserSchema>
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>
export type SetStatusInput = z.infer<typeof setStatusSchema>
export type ResolveInquiryInput = z.infer<typeof resolveInquirySchema>
