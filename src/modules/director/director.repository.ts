import type { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../../lib/prisma.js'

export const directoryInclude = {
  enrollments: { select: { id: true, courseId: true, groupId: true } },
  teachingGroups: { select: { id: true } },
} satisfies Prisma.UserInclude

export const directorRepository = {
  users() {
    return prisma.user.findMany({
      orderBy: [{ status: 'asc' }, { role: 'desc' }, { name: 'asc' }],
      include: directoryInclude,
    })
  },

  inquiries() {
    return prisma.contactInquiry.findMany({ orderBy: { createdAt: 'desc' } })
  },

  counts() {
    return Promise.all([prisma.enrollment.count(), prisma.courseGroup.count()])
  },

  findUser(id: string) {
    return prisma.user.findUnique({ where: { id }, include: directoryInclude })
  },

  usernameOrEmailTaken(username: string, email: string) {
    return prisma.user.count({ where: { OR: [{ username }, { email }] } }).then((n) => n > 0)
  },

  countActiveDirectors() {
    return prisma.user.count({ where: { role: 'director', status: 'active' } })
  },

  createUser(data: Prisma.UserUncheckedCreateInput) {
    return prisma.user.create({ data, include: directoryInclude })
  },

  updateUser(id: string, data: Prisma.UserUncheckedUpdateInput) {
    return prisma.user.update({ where: { id }, data, include: directoryInclude })
  },

  /** Approves a registration only while it is still pending (two directors cannot both act on it). */
  async approve(id: string, approvedBy: string): Promise<boolean> {
    const res = await prisma.user.updateMany({
      where: { id, status: 'pending' },
      data: { status: 'active', approvedAt: new Date(), approvedBy },
    })
    return res.count === 1
  },

  async rejectPending(id: string): Promise<boolean> {
    const res = await prisma.user.deleteMany({ where: { id, status: 'pending' } })
    return res.count === 1
  },

  deleteUser(id: string) {
    return prisma.user.delete({ where: { id } })
  },

  /** Stored files a user uploaded (lab submissions), so they can be removed from disk with the account. */
  ownedSubmissionKeys(userId: string) {
    return prisma.uploadedFile.findMany({ where: { ownerId: userId, kind: 'submission' }, select: { storageKey: true } })
  },

  findInquiry(id: string) {
    return prisma.contactInquiry.findUnique({ where: { id } })
  },

  updateInquiry(id: string, data: Prisma.ContactInquiryUpdateInput) {
    return prisma.contactInquiry.update({ where: { id }, data })
  },
}
