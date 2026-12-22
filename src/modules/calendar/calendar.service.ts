import { toCalendarEventDto } from '../../common/mappers/academy.mapper.js'
import { BadRequestError, ForbiddenError, NotFoundError } from '../../common/errors/http-errors.js'
import type { AuthUser } from '../../common/types/academy.js'
import { isFacultyRole, scopedCourseIds, teachesCourse } from '../../common/utils/access.js'
import { shortId } from '../../common/utils/security.js'
import type { Prisma } from '../../generated/prisma/client.js'
import { calendarRepository } from './calendar.repository.js'
import type { CreateEventInput } from './calendar.schema.js'

export const calendarService = {
  /**
   * Visitors and the director see every official event.
   * Students / professors see academy-wide events, the events of their own
   * courses, and their private study blocks.
   */
  async list(user: AuthUser | undefined) {
    const courseIds = await scopedCourseIds(user)
    const official: Prisma.CalendarEventWhereInput = courseIds
      ? { ownerUserId: null, OR: [{ courseId: null }, { courseId: { in: courseIds } }] }
      : { ownerUserId: null }
    const where: Prisma.CalendarEventWhereInput = user ? { OR: [official, { ownerUserId: user.id }] } : official
    return (await calendarRepository.findMany(where)).map(toCalendarEventDto)
  },

  async create(user: AuthUser, input: CreateEventInput) {
    const isFaculty = isFacultyRole(user.role)
    // students can only add private study blocks
    const type = isFaculty ? input.type : 'Personal Study'
    const linkedCourse = input.courseId ? await calendarRepository.findCourse(input.courseId) : null

    if (user.role === 'professor' && linkedCourse && !teachesCourse(user, linkedCourse.id)) {
      throw new ForbiddenError('You can only schedule academic events for courses you teach.')
    }
    if (user.role === 'professor' && type !== 'Personal Study' && !linkedCourse) {
      throw new BadRequestError('Please link this teaching event to one of your courses.')
    }

    const isOfficial = isFaculty && type !== 'Personal Study'
    const endTime = input.endTime && /^\d{2}:\d{2}$/.test(input.endTime) ? input.endTime : input.startTime
    if (endTime < input.startTime) throw new BadRequestError('End time must be after the start time.')

    const created = await calendarRepository.create({
      id: shortId('evt'),
      title: input.title,
      courseId: linkedCourse?.id ?? null,
      courseLabel: linkedCourse ? null : isFaculty ? 'ACADEMY' : 'STUDY',
      date: input.date,
      startTime: input.startTime,
      endTime,
      location: input.location || 'Personal Study Desk',
      type,
      lecturer: isFaculty ? user.name : 'Self-Scheduled',
      description: input.description ?? '',
      ownerUserId: isOfficial ? null : user.id,
    })
    return toCalendarEventDto(created)
  },

  async remove(user: AuthUser, eventId: string) {
    const target = await calendarRepository.findById(eventId)
    if (!target) throw new NotFoundError('Calendar event not found.')
    const ownsIt = target.ownerUserId === user.id
    if (!isFacultyRole(user.role) && !ownsIt) {
      throw new ForbiddenError('You can only remove your own personal study events.')
    }
    if (user.role === 'professor' && !ownsIt) {
      // professors can't touch other people's private events or academy-wide events
      if (target.ownerUserId !== null || !target.courseId || !teachesCourse(user, target.courseId)) {
        throw new ForbiddenError('You can only remove events from courses you teach.')
      }
    }
    if (user.role === 'director' && !ownsIt && target.ownerUserId !== null) {
      throw new ForbiddenError('Private study blocks can only be removed by their owner.')
    }
    await calendarRepository.delete(target.id)
    return { deleted: true }
  },
}
