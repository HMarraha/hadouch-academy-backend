import { prisma } from '../../lib/prisma.js'
import type { AuthUser, UserRole } from '../types/academy.js'

export const isFacultyRole = (role: UserRole) => role === 'professor' || role === 'director'

/** Directors manage every course; professors the courses where they teach a group. */
export function teachesCourse(user: AuthUser, courseId: string): boolean {
  if (user.role === 'director') return true
  if (user.role !== 'professor') return false
  return (user.teachingCourseIds ?? []).includes(courseId)
}

export async function isEnrolled(userId: string, courseId: string): Promise<boolean> {
  const hit = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId } },
    select: { id: true },
  })
  return Boolean(hit)
}

export async function enrolledCourseIds(userId: string): Promise<string[]> {
  const rows = await prisma.enrollment.findMany({ where: { userId }, select: { courseId: true } })
  return rows.map((r) => r.courseId)
}

/**
 * Course ids whose boards / calendars a user can see.
 * null = no restriction (director or anonymous visitor).
 */
export async function scopedCourseIds(user: AuthUser | undefined): Promise<string[] | null> {
  if (!user || user.role === 'director') return null
  if (user.role === 'professor') return user.teachingCourseIds ?? []
  return enrolledCourseIds(user.id)
}
