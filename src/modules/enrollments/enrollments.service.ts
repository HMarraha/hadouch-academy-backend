import { toCourseDto, toEnrollmentDto } from '../../common/mappers/academy.mapper.js'
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../common/errors/http-errors.js'
import type { AuthUser, EnrollmentRecord } from '../../common/types/academy.js'
import { shortId } from '../../common/utils/security.js'
import type { Prisma } from '../../generated/prisma/client.js'
import { enrollmentsRepository } from './enrollments.repository.js'
import type { EnrollInput, MoveInput } from './enrollments.schema.js'

type Tx = Prisma.TransactionClient

/** Locks the target group and checks that it exists and still has a free place. */
async function openGroup(tx: Tx, groupId: string) {
  const group = await enrollmentsRepository.lockGroup(tx, groupId)
  if (!group) throw new NotFoundError('Group not found.')
  if (group._count.enrollments >= group.capacity) {
    throw new ConflictError(`${group.course.code} · ${group.name} is full (${group.capacity} students).`)
  }
  return group
}

export const enrollmentsService = {
  /** Own enrollments; with scope=all, faculty get the enrollments of the groups they manage. */
  async list(user: AuthUser, scope: string | undefined): Promise<EnrollmentRecord[]> {
    if (scope === 'all' && user.role === 'director') {
      return (await enrollmentsRepository.findForGroups(null)).map(toEnrollmentDto)
    }
    if (scope === 'all' && user.role === 'professor') {
      return (await enrollmentsRepository.findForGroups(user.teachingGroupIds ?? [])).map(toEnrollmentDto)
    }
    return (await enrollmentsRepository.findForUser(user.id)).map(toEnrollmentDto)
  },

  /** Faculty roster: the director sees every student, a professor the students of their own groups. */
  async roster(user: AuthUser) {
    const director = user.role === 'director'
    const courseIds = director ? null : (user.teachingCourseIds ?? [])
    const [enrollments, lessons, submissions] = await Promise.all([
      enrollmentsRepository.findForGroups(director ? null : (user.teachingGroupIds ?? [])),
      enrollmentsRepository.lessonCountsByCourse(courseIds),
      enrollmentsRepository.submissionCounts(courseIds),
    ])
    const lessonsPerCourse = new Map<string, number>()
    for (const l of lessons) {
      lessonsPerCourse.set(l.module.courseId, (lessonsPerCourse.get(l.module.courseId) ?? 0) + 1)
    }
    const subs = new Map(submissions.map((s) => [`${s.studentId}:${s.courseId}`, s._count._all]))
    return enrollments.map((e) => ({
      ...toEnrollmentDto(e),
      matriculationId: e.user.matriculationId,
      totalLessons: lessonsPerCourse.get(e.courseId) ?? 0,
      submissionsCount: subs.get(`${e.userId}:${e.courseId}`) ?? 0,
    }))
  },

  async setLessonProgress(user: AuthUser, courseId: string, lessonId: string, completed: boolean) {
    const enrollment = await enrollmentsRepository.findOne(user.id, courseId)
    if (!enrollment) {
      throw new ForbiddenError('You must be enrolled in this course to update lesson progress.')
    }
    const lessons = await enrollmentsRepository.courseLessonIds(courseId)
    if (!lessons.some((l) => l.id === lessonId)) {
      throw new BadRequestError('This lesson does not belong to the selected course.')
    }
    const set = new Set(enrollment.completedLessonIds)
    if (completed) set.add(lessonId)
    else set.delete(lessonId)
    return toEnrollmentDto(await enrollmentsRepository.updateCompleted(enrollment.id, [...set]))
  },

  // ─── Director ──────────────────────────────────────────────────────────────

  async enroll(director: AuthUser, input: EnrollInput) {
    const student = await enrollmentsRepository.findStudent(input.userId)
    if (!student || student.role !== 'student') throw new NotFoundError('Student account not found.')
    if (student.status !== 'active') {
      throw new BadRequestError(`${student.name}'s account is not active yet. Approve the registration first.`)
    }

    const enrollment = await enrollmentsRepository.transaction(async (tx) => {
      const group = await openGroup(tx, input.groupId)
      const existing = await enrollmentsRepository.findOne(student.id, group.courseId, tx)
      if (existing) {
        throw new ConflictError(
          `${student.name} is already in ${existing.course.code} · ${existing.group.name}. Move them to another group instead.`,
        )
      }
      return enrollmentsRepository.create(tx, {
        id: shortId('enr'),
        userId: student.id,
        courseId: group.courseId,
        groupId: group.id,
        enrolledBy: director.name,
      })
    })
    return {
      enrollment: toEnrollmentDto(enrollment),
      course: toCourseDto(await enrollmentsRepository.course(enrollment.courseId)),
    }
  },

  async move(enrollmentId: string, input: MoveInput) {
    const current = await enrollmentsRepository.findById(enrollmentId)
    if (!current) throw new NotFoundError('Enrollment not found.')
    if (current.groupId === input.groupId) {
      return { enrollment: toEnrollmentDto(current), course: toCourseDto(await enrollmentsRepository.course(current.courseId)) }
    }
    const enrollment = await enrollmentsRepository.transaction(async (tx) => {
      const group = await openGroup(tx, input.groupId)
      if (group.courseId !== current.courseId) {
        throw new BadRequestError('A student can only be moved to another group of the same course.')
      }
      return enrollmentsRepository.changeGroup(tx, current.id, group.id)
    })
    return {
      enrollment: toEnrollmentDto(enrollment),
      course: toCourseDto(await enrollmentsRepository.course(enrollment.courseId)),
    }
  },

  async remove(enrollmentId: string) {
    const current = await enrollmentsRepository.findById(enrollmentId)
    if (!current) throw new NotFoundError('Enrollment not found.')
    await enrollmentsRepository.delete(current.id)
    return { deleted: true, course: toCourseDto(await enrollmentsRepository.course(current.courseId)) }
  },
}
