import { courseInclude, enrollmentInclude } from '../../common/mappers/academy.mapper.js'
import type { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../../lib/prisma.js'

type Tx = Prisma.TransactionClient

export const enrollmentsRepository = {
  findForUser(userId: string) {
    return prisma.enrollment.findMany({ where: { userId }, include: enrollmentInclude, orderBy: { enrolledAt: 'asc' } })
  },

  /** null = every enrollment (director) */
  findForGroups(groupIds: string[] | null) {
    return prisma.enrollment.findMany({
      where: groupIds ? { groupId: { in: groupIds } } : undefined,
      include: enrollmentInclude,
      orderBy: [{ course: { code: 'asc' } }, { enrolledAt: 'asc' }],
    })
  },

  findById(id: string) {
    return prisma.enrollment.findUnique({ where: { id }, include: enrollmentInclude })
  },

  findOne(userId: string, courseId: string, db: Tx | typeof prisma = prisma) {
    return db.enrollment.findUnique({ where: { userId_courseId: { userId, courseId } }, include: enrollmentInclude })
  },

  lessonCountsByCourse(courseIds: string[] | null) {
    return prisma.lesson.findMany({
      where: courseIds ? { module: { courseId: { in: courseIds } } } : undefined,
      select: { module: { select: { courseId: true } } },
    })
  },

  submissionCounts(courseIds: string[] | null) {
    return prisma.labSubmission.groupBy({
      by: ['studentId', 'courseId'],
      where: courseIds ? { courseId: { in: courseIds } } : undefined,
      _count: { _all: true },
    })
  },

  courseLessonIds(courseId: string) {
    return prisma.lesson.findMany({ where: { module: { courseId } }, select: { id: true } })
  },

  updateCompleted(id: string, completedLessonIds: string[]) {
    return prisma.enrollment.update({ where: { id }, data: { completedLessonIds }, include: enrollmentInclude })
  },

  findStudent(id: string) {
    return prisma.user.findUnique({ where: { id }, select: { id: true, name: true, role: true, status: true } })
  },

  /**
   * Locks the group row for the rest of the transaction and returns it with its current size,
   * so two directors filling the last place at the same moment cannot both succeed.
   */
  async lockGroup(tx: Tx, groupId: string) {
    await tx.$executeRaw`SELECT 1 FROM "CourseGroup" WHERE id = ${groupId} FOR UPDATE`
    return tx.courseGroup.findUnique({
      where: { id: groupId },
      include: { course: { select: { code: true } }, _count: { select: { enrollments: true } } },
    })
  },

  create(tx: Tx, data: Prisma.EnrollmentUncheckedCreateInput) {
    return tx.enrollment.create({ data, include: enrollmentInclude })
  },

  changeGroup(tx: Tx, id: string, groupId: string) {
    return tx.enrollment.update({ where: { id }, data: { groupId }, include: enrollmentInclude })
  },

  delete(id: string) {
    return prisma.enrollment.delete({ where: { id } })
  },

  course(id: string) {
    return prisma.course.findUniqueOrThrow({ where: { id }, include: courseInclude })
  },

  transaction<T>(fn: (tx: Tx) => Promise<T>) {
    return prisma.$transaction(fn)
  },
}
