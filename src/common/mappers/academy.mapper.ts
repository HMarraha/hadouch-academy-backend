/**
 * Prisma rows → API DTOs.
 * The DTO shapes live in src/common/types/academy.ts (mirrored in the frontend).
 */
import type { Prisma } from '../../generated/prisma/client.js'
import type {
  CalendarEvent,
  CalendarEventType,
  ContactInquiry,
  Course,
  CourseCategory,
  CourseGroup,
  CourseLesson,
  BillingUnit,
  EnrollmentRecord,
  ForumCategory,
  ForumThread,
  LabSubmission,
} from '../types/academy.js'

const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null)

// ─── Course ──────────────────────────────────────────────────────────────────

export const groupInclude = {
  professor: { select: { name: true } },
  _count: { select: { enrollments: true } },
} satisfies Prisma.CourseGroupInclude

type GroupRow = Prisma.CourseGroupGetPayload<{ include: typeof groupInclude }>

export function toGroupDto(g: GroupRow): CourseGroup {
  return {
    id: g.id,
    courseId: g.courseId,
    name: g.name,
    professorId: g.professorId,
    professorName: g.professor?.name ?? null,
    schedule: g.schedule,
    room: g.room,
    capacity: g.capacity,
    studentCount: g._count.enrollments,
    startDate: g.startDate,
  }
}

export const courseInclude = {
  groups: { orderBy: [{ name: 'asc' }], include: groupInclude },
  modules: {
    orderBy: [{ position: 'asc' }],
    include: {
      lessons: {
        orderBy: { position: 'asc' },
        include: { file: { select: { originalName: true, sizeBytes: true } } },
      },
    },
  },
} satisfies Prisma.CourseInclude

export const courseOrderBy = [{ sortOrder: 'desc' }, { createdAt: 'asc' }] satisfies Prisma.CourseOrderByWithRelationInput[]

type CourseRow = Prisma.CourseGetPayload<{ include: typeof courseInclude }>

export function toCourseDto(c: CourseRow): Course {
  const professors = [...new Set(c.groups.map((g) => g.professor?.name).filter((n): n is string => Boolean(n)))]
  return {
    id: c.id,
    code: c.code,
    title: c.title,
    subtitle: c.subtitle,
    category: c.category as CourseCategory,
    level: c.level,
    instructor: professors.join(', '),
    priceCents: c.priceCents,
    currency: 'MAD',
    billingUnit: c.billingUnit as BillingUnit,
    durationLabel: c.durationLabel,
    hoursPerWeek: c.hoursPerWeek,
    imageUrl: c.imageUrl,
    overview: c.overview,
    outcomes: c.outcomes,
    published: c.published,
    groups: c.groups.map(toGroupDto),
    modules: c.modules.map((m) => ({
      id: m.id,
      week: m.week,
      title: m.title,
      description: m.description,
      lessons: m.lessons.map(
        (l): CourseLesson => ({
          id: l.id,
          title: l.title,
          durationMinutes: l.durationMinutes,
          type: l.type as CourseLesson['type'],
          summary: l.summary,
          resourceCode: l.resourceCode,
          fileId: l.fileId,
          fileName: l.file?.originalName ?? null,
          fileSizeBytes: l.file?.sizeBytes ?? null,
          uploadedBy: l.uploadedBy,
          uploadedAt: iso(l.uploadedAt),
          requiresPdfSubmission: l.requiresPdfSubmission,
          deadlineAt: l.deadlineAt,
          exercisePrompt: l.exercisePrompt,
        }),
      ),
    })),
  }
}

// ─── Enrollment ──────────────────────────────────────────────────────────────

export const enrollmentInclude = {
  user: { select: { name: true, email: true, matriculationId: true } },
  course: { select: { code: true, title: true } },
  group: { select: { name: true, schedule: true, room: true, professor: { select: { name: true } } } },
} satisfies Prisma.EnrollmentInclude

type EnrollmentRow = Prisma.EnrollmentGetPayload<{ include: typeof enrollmentInclude }>

export function toEnrollmentDto(e: EnrollmentRow): EnrollmentRecord {
  return {
    id: e.id,
    userId: e.userId,
    userName: e.user.name,
    userEmail: e.user.email,
    courseId: e.courseId,
    courseCode: e.course.code,
    courseTitle: e.course.title,
    groupId: e.groupId,
    groupName: e.group.name,
    groupSchedule: e.group.schedule,
    groupRoom: e.group.room,
    professorName: e.group.professor?.name ?? null,
    enrolledAt: e.enrolledAt.toISOString(),
    completedLessonIds: e.completedLessonIds,
  }
}

// ─── Lab submission ──────────────────────────────────────────────────────────

export const submissionInclude = {
  course: { select: { code: true } },
  lesson: { select: { title: true, moduleId: true } },
  student: { select: { name: true, email: true, matriculationId: true } },
  file: { select: { originalName: true, sizeBytes: true } },
} satisfies Prisma.LabSubmissionInclude

type SubmissionRow = Prisma.LabSubmissionGetPayload<{ include: typeof submissionInclude }>

export function toSubmissionDto(s: SubmissionRow): LabSubmission {
  return {
    id: s.id,
    courseId: s.courseId,
    courseCode: s.course.code,
    moduleId: s.lesson.moduleId,
    lessonId: s.lessonId,
    lessonTitle: s.lesson.title,
    studentId: s.studentId,
    studentName: s.student.name,
    studentEmail: s.student.email,
    matriculationId: s.student.matriculationId,
    fileId: s.fileId,
    fileName: s.file.originalName,
    fileSizeBytes: s.file.sizeBytes,
    submittedAt: s.submittedAt.toISOString(),
    status: s.status,
    feedback: s.feedback,
  }
}

// ─── Calendar ────────────────────────────────────────────────────────────────

export const calendarInclude = { course: { select: { code: true } } } satisfies Prisma.CalendarEventInclude

type CalendarRow = Prisma.CalendarEventGetPayload<{ include: typeof calendarInclude }>

export function toCalendarEventDto(e: CalendarRow): CalendarEvent {
  return {
    id: e.id,
    title: e.title,
    courseId: e.courseId,
    courseCode: e.course?.code ?? e.courseLabel,
    date: e.date,
    startTime: e.startTime,
    endTime: e.endTime,
    location: e.location,
    type: e.type as CalendarEventType,
    lecturer: e.lecturer,
    description: e.description,
    ownerUserId: e.ownerUserId,
  }
}

// ─── Forums ──────────────────────────────────────────────────────────────────

export const threadInclude = {
  course: { select: { code: true } },
  replies: { orderBy: { createdAt: 'asc' } },
} satisfies Prisma.ForumThreadInclude

type ThreadRow = Prisma.ForumThreadGetPayload<{ include: typeof threadInclude }>

export function toThreadDto(t: ThreadRow): ForumThread {
  return {
    id: t.id,
    courseId: t.courseId,
    courseCode: t.course?.code ?? 'GENERAL',
    title: t.title,
    category: t.category as ForumCategory,
    body: t.body,
    authorId: t.authorId,
    authorName: t.authorName,
    authorRole: t.authorRole as ForumThread['authorRole'],
    createdAt: t.createdAt.toISOString(),
    upvotes: t.baseUpvotes + t.upvotedBy.length,
    upvotedBy: t.upvotedBy,
    pinned: t.pinned,
    replies: t.replies.map((r) => ({
      id: r.id,
      authorId: r.authorId,
      authorName: r.authorName,
      authorRole: r.authorRole as ForumThread['authorRole'],
      body: r.body,
      createdAt: r.createdAt.toISOString(),
      endorsed: r.endorsed,
    })),
  }
}

// ─── Contact ─────────────────────────────────────────────────────────────────

export function toInquiryDto(i: Prisma.ContactInquiryGetPayload<object>): ContactInquiry {
  return {
    id: i.id,
    name: i.name,
    email: i.email,
    phone: i.phone,
    subject: i.subject,
    message: i.message,
    createdAt: i.createdAt.toISOString(),
    resolvedAt: iso(i.resolvedAt),
    resolvedBy: i.resolvedBy,
  }
}
