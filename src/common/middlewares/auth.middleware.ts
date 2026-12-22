import type { NextFunction, Request, Response } from 'express'
import { prisma } from '../../lib/prisma.js'
import { ForbiddenError, UnauthorizedError } from '../errors/http-errors.js'
import type { AuthUser } from '../types/academy.js'
import { verifyToken } from '../utils/security.js'

/**
 * Loads an active user (with the groups they teach) into the AuthUser shape.
 * Pending and disabled accounts resolve to null, so their tokens stop working at once.
 */
export async function findAuthUser(userId: string): Promise<AuthUser | null> {
  const found = await prisma.user.findUnique({
    where: { id: userId },
    include: { teachingGroups: { select: { id: true, courseId: true } } },
  })
  if (!found || found.status !== 'active') return null
  const user: AuthUser = {
    id: found.id,
    username: found.username,
    name: found.name,
    email: found.email,
    role: found.role,
    matriculationId: found.matriculationId,
  }
  if (found.role === 'professor') {
    user.teachingGroupIds = found.teachingGroups.map((g) => g.id)
    user.teachingCourseIds = [...new Set(found.teachingGroups.map((g) => g.courseId))]
  }
  return user
}

async function userFromRequest(req: Request): Promise<AuthUser | null> {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) return null
  const userId = verifyToken(header.slice('Bearer '.length).trim())
  // The user is re-read on every request: deleted accounts and role changes apply immediately.
  return userId ? findAuthUser(userId) : null
}

/** Attaches req.user when a valid token is sent; never rejects. For public routes with per-user views. */
export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  req.user = (await userFromRequest(req)) ?? undefined
  next()
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const user = await userFromRequest(req)
  if (!user) throw new UnauthorizedError('Authentication required. Please sign in to continue.')
  req.user = user
  next()
}

export function requireFaculty(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== 'professor' && req.user?.role !== 'director') {
    throw new ForbiddenError('Professor or Director permissions required.')
  }
  next()
}

export function requireDirector(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== 'director') {
    throw new ForbiddenError('Director administration permissions required.')
  }
  next()
}

/** Non-null req.user inside handlers mounted behind requireAuth. */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw new UnauthorizedError('Authentication required. Please sign in to continue.')
  return req.user
}
