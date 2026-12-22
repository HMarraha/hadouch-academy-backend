import type { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../../lib/prisma.js'

export const authRepository = {
  findByIdentifier(identifier: string) {
    return prisma.user.findFirst({
      where: { OR: [{ username: identifier }, { email: identifier }] },
    })
  },

  findById(id: string) {
    return prisma.user.findUnique({ where: { id } })
  },

  usernameOrEmailTaken(username: string, email: string) {
    return prisma.user.count({ where: { OR: [{ username }, { email }] } }).then((n) => n > 0)
  },

  publishedCourseExists(id: string) {
    return prisma.course.count({ where: { id, published: true } }).then((n) => n > 0)
  },

  createUser(data: Prisma.UserUncheckedCreateInput) {
    return prisma.user.create({ data })
  },

  updatePassword(id: string, passwordHash: string) {
    return prisma.user.update({ where: { id }, data: { passwordHash } })
  },
}
