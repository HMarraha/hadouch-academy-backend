import { calendarInclude } from '../../common/mappers/academy.mapper.js'
import type { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../../lib/prisma.js'

export const calendarRepository = {
  findMany(where: Prisma.CalendarEventWhereInput) {
    return prisma.calendarEvent.findMany({
      where,
      include: calendarInclude,
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    })
  },

  findById(id: string) {
    return prisma.calendarEvent.findUnique({ where: { id } })
  },

  findCourse(id: string) {
    return prisma.course.findUnique({ where: { id }, select: { id: true } })
  },

  create(data: Prisma.CalendarEventUncheckedCreateInput) {
    return prisma.calendarEvent.create({ data, include: calendarInclude })
  },

  delete(id: string) {
    return prisma.calendarEvent.delete({ where: { id } })
  },
}
