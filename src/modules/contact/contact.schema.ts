import { z } from 'zod'

export const contactSchema = z.object({
  name: z.string({ error: 'Please enter your full name.' }).trim().min(2, 'Please enter your full name.').max(100),
  email: z.email('Please enter a valid email address.').trim().toLowerCase().max(160),
  phone: z.string().trim().max(40).optional().default(''),
  subject: z.string().trim().max(160).optional().default(''),
  message: z
    .string({ error: 'Please enter a message of at least 10 characters.' })
    .trim()
    .min(10, 'Please enter a message of at least 10 characters.')
    .max(2500),
})

export type ContactInput = z.infer<typeof contactSchema>
