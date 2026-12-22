import { z } from 'zod'
import { normalizeUsername } from '../../common/utils/security.js'

const password = (label = 'Password') =>
  z
    .string({ error: `${label} is required.` })
    .min(8, `${label} must be at least 8 characters.`)
    .max(128, `${label} must be at most 128 characters.`)

export const usernameField = z
  .string({ error: 'Username is required.' })
  .transform(normalizeUsername)
  .pipe(
    z
      .string()
      .min(3, 'Username must be 3 to 32 characters (letters, numbers, dot, underscore, hyphen).')
      .max(32, 'Username must be 3 to 32 characters (letters, numbers, dot, underscore, hyphen).'),
  )

/** Phone numbers are kept as typed, but must contain 8–15 digits (+212 6 12 34 56 78, 0612345678 …). */
export const phoneField = z
  .string({ error: 'Phone number is required.' })
  .trim()
  .max(30)
  .refine((v) => /^\+?[\d\s().-]+$/.test(v) && v.replace(/\D/g, '').length >= 8 && v.replace(/\D/g, '').length <= 15, {
    message: 'Please enter a valid phone number.',
  })

export const loginSchema = z.preprocess(
  (raw) => {
    const body = (raw ?? {}) as Record<string, unknown>
    return { identifier: body.identifier ?? body.username ?? body.email, password: body.password }
  },
  z.object({
    identifier: z
      .string({ error: 'Username (or email) and password are required.' })
      .trim()
      .toLowerCase()
      .min(1, 'Username (or email) and password are required.')
      .max(160),
    password: z
      .string({ error: 'Username (or email) and password are required.' })
      .min(1, 'Username (or email) and password are required.'),
  }),
)

/** Public sign-up form: always creates a pending student account. */
export const registerSchema = z.object({
  name: z.string({ error: 'Full name is required.' }).trim().min(3, 'Full name is required.').max(100),
  email: z.email('A valid email address is required.').trim().toLowerCase().max(160),
  phone: phoneField,
  username: usernameField,
  password: password(),
  requestedCourseId: z
    .string()
    .trim()
    .max(80)
    .optional()
    .transform((v) => v || null),
  note: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => v || null),
})

export const changePasswordSchema = z.object({
  currentPassword: z.string({ error: 'Current password is required.' }).min(1, 'Current password is required.'),
  newPassword: password('New password'),
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
