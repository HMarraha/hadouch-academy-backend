import { calendarInclude, courseInclude, courseOrderBy } from '../../common/mappers/academy.mapper.js'
import type { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../../lib/prisma.js'

type Tx = Prisma.TransactionClient

export const coursesRepository = {
  findAll(includeHidden: boolean) {
    return prisma.course.findMany({
      where: includeHidden ? undefined : { published: true },
      include: courseInclude,
      orderBy: courseOrderBy,
    })
  },

  findById(id: string, db: Tx | typeof prisma = prisma) {
    return db.course.findUnique({ where: { id }, include: courseInclude })
  },

  findByCode(code: string) {
    return prisma.course.findUnique({ where: { code }, select: { id: true } })
  },

  maxSortOrder() {
    return prisma.course.aggregate({ _max: { sortOrder: true } }).then((r) => r._max.sortOrder ?? 0)
  },

  create(data: Prisma.CourseCreateInput) {
    return prisma.course.create({ data, include: courseInclude })
  },

  update(id: string, data: Prisma.CourseUpdateInput, tx: Tx | typeof prisma = prisma) {
    return tx.course.update({ where: { id }, data, include: courseInclude })
  },

  countEnrollments(courseId: string) {
    return prisma.enrollment.count({ where: { courseId } })
  },

  /** Stored files of a course, so they can be removed from disk after the course row is deleted. */
  storageKeys(courseId: string) {
    return prisma.uploadedFile.findMany({ where: { courseId }, select: { storageKey: true } })
  },

  delete(id: string) {
    return prisma.course.delete({ where: { id } })
  },

  createModule(tx: Tx, data: Prisma.CourseModuleUncheckedCreateInput) {
    return tx.courseModule.create({ data })
  },

  nextLessonPosition(tx: Tx, moduleId: string) {
    return tx.lesson.aggregate({ where: { moduleId }, _max: { position: true } }).then((r) => (r._max.position ?? -1) + 1)
  },

  createFile(tx: Tx, data: Prisma.UploadedFileUncheckedCreateInput) {
    return tx.uploadedFile.create({ data })
  },

  createLesson(tx: Tx, data: Prisma.LessonUncheckedCreateInput) {
    return tx.lesson.create({ data })
  },

  createEvent(tx: Tx, data: Prisma.CalendarEventUncheckedCreateInput) {
    return tx.calendarEvent.create({ data, include: calendarInclude })
  },

  transaction<T>(fn: (tx: Tx) => Promise<T>) {
    return prisma.$transaction(fn)
  },
}
