import { z } from 'zod'

export const COURSE_CATEGORIES = ['Languages', 'Technology', 'Business'] as const
export const BILLING_UNITS = ['month', 'level', 'course'] as const

const text = (max: number) => z.string().trim().max(max)
const int = (label: string, min: number, max: number) =>
  z.coerce
    .number({ error: `${label} is required.` })
    .refine((n) => Number.isFinite(n) && n >= min && n <= max, { message: `${label} must be between ${min} and ${max}.` })
    .transform(Math.round)

const outcomes = z
  .array(z.unknown())
  .transform((items) =>
    items
      .filter((i): i is string => typeof i === 'string')
      .map((s) => s.trim().slice(0, 240))
      .filter(Boolean)
      .slice(0, 8),
  )

/** Site-relative path (/images/…) or an https URL. */
const imageUrl = text(500)
  .refine((v) => v === '' || v.startsWith('/') || /^https:\/\//.test(v), {
    message: 'Image must be a site path (/images/…) or an https:// URL.',
  })
  .transform((v) => v || null)

const courseFields = {
  code: text(24)
    .transform((s) => s.toUpperCase())
    .pipe(z.string().regex(/^[A-Z0-9-]{2,24}$/, 'Course code: 2–24 letters, digits or hyphens.')),
  title: text(140).min(2, 'Course title is required.'),
  subtitle: text(240).min(2, 'Short description is required.'),
  category: z.enum(COURSE_CATEGORIES, { error: 'Category must be Languages, Technology or Business.' }),
  level: text(60).min(1, 'Level is required (e.g. A1 → B2).'),
  /** price in dirhams, stored as centimes */
  priceMad: z.coerce
    .number({ error: 'Price is required.' })
    .refine((n) => Number.isFinite(n) && n >= 0 && n <= 100_000, { message: 'Price must be between 0 and 100 000 DH.' })
    .transform((n) => Math.round(n * 100)),
  billingUnit: z.enum(BILLING_UNITS).catch('month'),
  durationLabel: text(120).min(2, 'Duration is required (e.g. 4 levels · 3 months each).'),
  hoursPerWeek: int('Hours per week', 1, 40),
  imageUrl: imageUrl.optional(),
  overview: text(2000).min(2, 'Overview is required.'),
  outcomes: outcomes.optional(),
  published: z.boolean().optional(),
}

export const createCourseSchema = z.object(courseFields)

export const updateCourseSchema = z.object(courseFields).partial()

const moduleTarget = {
  moduleId: text(80).optional(),
  newModuleTitle: text(140).optional(),
}

export const uploadStudyFileSchema = z.object({
  ...moduleTarget,
  title: text(140).min(3, 'Please enter a document or unit title (min 3 characters).'),
  summary: text(400).optional(),
  type: z.enum(['Lecture', 'Reading', 'Lab']).catch('Reading'),
  fileName: z.string().optional(),
  fileDataBase64: z.string({ error: 'File payload is empty.' }).min(1, 'File payload is empty.'),
})

export const publishLabSchema = z.object({
  ...moduleTarget,
  title: text(140).min(3, 'Exercise title must be at least 3 characters.'),
  exercisePrompt: text(1500).min(10, 'Please include clear exercise instructions (min 10 characters).'),
  deadlineAt: text(32).refine((s) => s.length > 0 && !Number.isNaN(new Date(s).getTime()), {
    message: 'Please provide a valid PDF submission deadline.',
  }),
  durationMinutes: z.coerce.number().catch(90).transform((n) => Math.min(240, Math.max(15, Math.round(n) || 90))),
  fileName: z.string().optional(),
  fileDataBase64: z.string().optional(),
})

export type CreateCourseInput = z.infer<typeof createCourseSchema>
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>
export type UploadStudyFileInput = z.infer<typeof uploadStudyFileSchema>
export type PublishLabInput = z.infer<typeof publishLabSchema>
