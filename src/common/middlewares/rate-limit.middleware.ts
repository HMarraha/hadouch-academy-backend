import { rateLimit } from 'express-rate-limit'

const tooMany = (message: string) => ({ success: false, message })

/** Brute-force protection for the login and password endpoints. */
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: tooMany('Too many sign-in attempts. Please wait 15 minutes and try again.'),
})

/** Spam protection for the public sign-up form. */
export const registerRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: tooMany('Too many registrations from this network. Please try again later.'),
})

/** Spam protection for the public contact form. */
export const contactRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: tooMany('Too many inquiries from this network. Please try again later.'),
})
