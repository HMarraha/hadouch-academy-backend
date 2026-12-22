import crypto from 'node:crypto'
import path from 'node:path'

const isProduction = process.env.NODE_ENV === 'production'

function readSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim()
  if (secret && secret.length >= 32) return secret
  if (isProduction) {
    throw new Error('SESSION_SECRET must be set (min 32 characters) in production.')
  }
  console.warn(
    '[env] SESSION_SECRET is missing or shorter than 32 chars — using a random one. ' +
      'Every restart will sign all users out.',
  )
  return crypto.randomBytes(32).toString('hex')
}

const corsOrigins = (process.env.CORS_ORIGIN ?? 'http://localhost:5175')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)

export const env = {
  isProduction,
  port: Number(process.env.PORT) || 3000,
  corsOrigins,
  sessionSecret: readSessionSecret(),
  tokenTtlMs: 1000 * 60 * 60 * 24 * 7, // 7 days
  uploadsDir: path.resolve(process.env.UPLOADS_DIR ?? 'uploads'),
  googleMapsApiKey:
    process.env.GOOGLE_MAPS_API_KEY?.trim() || process.env.VITE_GOOGLE_MAPS_API_KEY?.trim() || '',
} as const
