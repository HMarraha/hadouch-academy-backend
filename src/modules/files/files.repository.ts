import { prisma } from '../../lib/prisma.js'

export const filesRepository = {
  findById(id: string) {
    return prisma.uploadedFile.findUnique({ where: { id } })
  },

  /** Group a student sits in for a course (null when not enrolled). */
  studentGroup(userId: string, courseId: string) {
    return prisma.enrollment
      .findUnique({ where: { userId_courseId: { userId, courseId } }, select: { groupId: true } })
      .then((e) => e?.groupId ?? null)
  },
}
