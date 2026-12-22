import crypto from 'node:crypto'
import { env } from '../../config/env.js'
import type { UserRole } from '../types/academy.js'

// ─── Passwords (scrypt, salted) ──────────────────────────────────────────────

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

/** Hash that can never match a password — for accounts that must not log in with one. */
export const UNUSABLE_PASSWORD_HASH = '!'

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex, ...rest] = storedHash.split(':')
  if (!salt || !keyHex || rest.length > 0) return false
  const keyBuf = Buffer.from(keyHex, 'hex')
  const derivedBuf = crypto.scryptSync(password, salt, 64)
  if (keyBuf.length !== derivedBuf.length) return false
  return crypto.timingSafeEqual(keyBuf, derivedBuf)
}

export function safeEqual(a: string, b: string): boolean {
  const da = crypto.createHash('sha256').update(a).digest()
  const db = crypto.createHash('sha256').update(b).digest()
  return crypto.timingSafeEqual(da, db)
}

// ─── Session tokens (HMAC-SHA256 signed, JWT-like) ──────────────────────────

interface TokenPayload {
  sub: string
  role: UserRole
  exp: number
}

export function signToken(userId: string, role: UserRole): string {
  const payload: TokenPayload = { sub: userId, role, exp: Date.now() + env.tokenTtlMs }
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const signature = crypto.createHmac('sha256', env.sessionSecret).update(encoded).digest('base64url')
  return `${encoded}.${signature}`
}

/** Returns the user id carried by a valid, unexpired token. */
export function verifyToken(token: string): string | null {
  const [encoded, signature, ...rest] = token.split('.')
  if (!encoded || !signature || rest.length > 0) return null

  const expected = crypto.createHmac('sha256', env.sessionSecret).update(encoded).digest('base64url')
  const sigBuf = Buffer.from(signature)
  const expBuf = Buffer.from(expected)
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload
    if (typeof parsed?.exp !== 'number' || parsed.exp < Date.now() || !parsed.sub) return null
    return parsed.sub
  } catch {
    return null
  }
}

// ─── Identifiers ─────────────────────────────────────────────────────────────

export const shortId = (prefix: string, len = 8) => `${prefix}-${crypto.randomUUID().slice(0, len)}`

export const randomInt = (min: number, max: number) => crypto.randomInt(min, max)

export function generateMatriculationId(): string {
  return `HA-${new Date().getFullYear()}-${crypto.randomInt(100000, 999999)}`
}

export function normalizeUsername(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '')
}
