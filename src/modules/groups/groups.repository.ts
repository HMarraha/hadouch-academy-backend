import { courseInclude } from '../../common/mappers/academy.mapper.js'
import type { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../../lib/prisma.js'

export const groupsRepository = {
  findById(id: string) {
    return prisma.courseGroup.findUnique({ where: { id }, include: { _count: { select: { enrollments: true } } } })
  },

  findByName(courseId: string, name: string) {
    return prisma.courseGroup.findFirst({
      where: { courseId, name: { equals: name, mode: 'insensitive' } },
      select: { id: true },
    })
  },

  courseExists(id: string) {
    return prisma.course.count({ where: { id } }).then((n) => n > 0)
  },

  findActiveProfessor(id: string) {
    return prisma.user.findFirst({ where: { id, role: 'professor', status: 'active' }, select: { id: true } })
  },

  create(data: Prisma.CourseGroupUncheckedCreateInput) {
    return prisma.courseGroup.create({ data })
  },

  update(id: string, data: Prisma.CourseGroupUncheckedUpdateInput) {
    return prisma.courseGroup.update({ where: { id }, data })
  },

  delete(id: string) {
    return prisma.courseGroup.delete({ where: { id } })
  },

  course(id: string) {
    return prisma.course.findUniqueOrThrow({ where: { id }, include: courseInclude })
  },
}
