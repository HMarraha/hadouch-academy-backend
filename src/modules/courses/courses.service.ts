import crypto from 'node:crypto'
import { toCalendarEventDto, toCourseDto } from '../../common/mappers/academy.mapper.js'
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../common/errors/http-errors.js'
import type { AuthUser } from '../../common/types/academy.js'
import { teachesCourse } from '../../common/utils/access.js'
import { shortId } from '../../common/utils/security.js'
import { decodeStudyFile, removeUpload, writeUpload, type DecodedUpload } from '../../common/utils/uploads.js'
import type { Prisma } from '../../generated/prisma/client.js'
import { coursesRepository } from './courses.repository.js'
import type {
  CreateCourseInput,
  PublishLabInput,
  UpdateCourseInput,
  UploadStudyFileInput,
} from './courses.schema.js'

type Tx = Prisma.TransactionClient
type CourseRow = NonNullable<Awaited<ReturnType<typeof coursesRepository.findById>>>

async function loadTaughtCourse(user: AuthUser, courseId: string, denied: string): Promise<CourseRow> {
  const course = await coursesRepository.findById(courseId)
  if (!course) throw new NotFoundError('Course not found.')
  if (!teachesCourse(user, course.id)) throw new ForbiddenError(denied)
  return course
}

/** Picks an existing module, creates a new one, or falls back to a default module. */
async function resolveModule(
  tx: Tx,
  course: CourseRow,
  input: { moduleId?: string; newModuleTitle?: string },
  fallback: 'first' | 'last',
  newDescription: string,
): Promise<string> {
  const existing = course.modules.find((m) => m.id === input.moduleId)
  if (existing) return existing.id
  if (input.newModuleTitle && input.newModuleTitle.length >= 3) {
    const created = await coursesRepository.createModule(tx, {
      id: shortId('mod'),
      courseId: course.id,
      week: course.modules.length + 1,
      title: input.newModuleTitle,
      description: newDescription,
      position: course.modules.length,
    })
    return created.id
  }
  const target = fallback === 'first' ? course.modules[0] : course.modules[course.modules.length - 1]
  if (!target) throw new BadRequestError('No target module available for this course.')
  return target.id
}

/** Writes the bytes first, then runs the DB work; removes the file again if the DB work fails. */
async function withStoredFile<T>(
  upload: DecodedUpload | null,
  work: (stored: { fileId: string; storageKey: string } | null) => Promise<T>,
): Promise<T> {
  const stored = upload ? await writeUpload(upload) : null
  try {
    return await work(stored)
  } catch (err) {
    if (stored) await removeUpload(stored.storageKey)
    throw err
  }
}

export const coursesService = {
  async list(user: AuthUser | undefined) {
    return (await coursesRepository.findAll(user?.role === 'director')).map(toCourseDto)
  },

  async create(input: CreateCourseInput) {
    if (await coursesRepository.findByCode(input.code)) {
      throw new ConflictError(`Course code ${input.code} already exists.`)
    }
    const created = await coursesRepository.create({
      id: `${input.code.toLowerCase()}-${crypto.randomUUID().slice(0, 6)}`,
      code: input.code,
      title: input.title,
      subtitle: input.subtitle,
      category: input.category,
      level: input.level,
      priceCents: input.priceMad,
      billingUnit: input.billingUnit,
      durationLabel: input.durationLabel,
      hoursPerWeek: input.hoursPerWeek,
      imageUrl: input.imageUrl ?? null,
      overview: input.overview,
      outcomes: input.outcomes ?? [],
      published: input.published ?? true,
      sortOrder: (await coursesRepository.maxSortOrder()) + 1,
      // professors add their material into this first module (or create new ones)
      modules: {
        create: [
          {
            id: shortId('mod'),
            week: 1,
            title: 'Module 1 · Getting started',
            description: 'Course introduction and first materials.',
            position: 0,
          },
        ],
      },
    })
    return toCourseDto(created)
  },

  async update(courseId: string, input: UpdateCourseInput) {
    const course = await coursesRepository.findById(courseId)
    if (!course) throw new NotFoundError('Course not found.')
    if (input.code && input.code !== course.code) {
      const clash = await coursesRepository.findByCode(input.code)
      if (clash && clash.id !== course.id) throw new ConflictError(`Another course already uses code ${input.code}.`)
    }
    const { priceMad, ...rest } = input
    const updated = await coursesRepository.update(course.id, { ...rest, priceCents: priceMad })
    return toCourseDto(updated)
  },

  /** Only a course nobody is enrolled in can be deleted; unpublish it instead to hide it. */
  async remove(courseId: string) {
    const course = await coursesRepository.findById(courseId)
    if (!course) throw new NotFoundError('Course not found.')
    const students = await coursesRepository.countEnrollments(course.id)
    if (students > 0) {
      throw new ConflictError(
        `${students} student(s) are enrolled in ${course.code}. Remove them from its groups first, or unpublish the course.`,
      )
    }
    const files = await coursesRepository.storageKeys(course.id)
    await coursesRepository.delete(course.id)
    await Promise.all(files.map((f) => removeUpload(f.storageKey)))
    return { deleted: true }
  },

  async uploadStudyFile(user: AuthUser, courseId: string, input: UploadStudyFileInput) {
    const course = await loadTaughtCourse(user, courseId, 'You can only upload study files to courses you teach.')
    const upload = decodeStudyFile(input.fileDataBase64, input.fileName, 'document.pdf')

    const file = await withStoredFile(upload, (stored) =>
      coursesRepository.transaction(async (tx) => {
        const moduleId = await resolveModule(tx, course, input, 'first', 'Faculty uploaded seminar module and study materials.')
        const file = await coursesRepository.createFile(tx, {
          id: stored!.fileId,
          originalName: upload.fileName,
          mimeType: upload.mimeType,
          sizeBytes: upload.buffer.length,
          storageKey: stored!.storageKey,
          courseId: course.id,
          ownerId: user.id,
          kind: 'study_file',
        })
        await coursesRepository.createLesson(tx, {
          id: shortId('les'),
          moduleId,
          title: input.title,
          durationMinutes: 45,
          type: input.type,
          summary: input.summary || `Uploaded study file: ${upload.fileName}`,
          resourceCode: upload.fileName.toUpperCase(),
          fileId: file.id,
          uploadedBy: user.name,
          uploadedAt: file.createdAt,
          position: await coursesRepository.nextLessonPosition(tx, moduleId),
        })
        return file
      }),
    )

    const fresh = await coursesRepository.findById(course.id)
    return {
      course: toCourseDto(fresh!),
      file: {
        id: file.id,
        originalName: file.originalName,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
        courseId: file.courseId,
        kind: file.kind,
        createdAt: file.createdAt.toISOString(),
      },
    }
  },

  async publishLab(user: AuthUser, courseId: string, input: PublishLabInput) {
    const course = await loadTaughtCourse(user, courseId, 'You can only publish labs to courses you teach.')
    const upload = input.fileDataBase64?.trim()
      ? decodeStudyFile(input.fileDataBase64, input.fileName || 'lab-sheet.pdf', 'lab-sheet.pdf')
      : null

    const event = await withStoredFile(upload, (stored) =>
      coursesRepository.transaction(async (tx) => {
        const moduleId = await resolveModule(tx, course, input, 'last', 'Graded lab exercise and PDF submission module.')
        const file =
          upload && stored
            ? await coursesRepository.createFile(tx, {
                id: stored.fileId,
                originalName: upload.fileName,
                mimeType: upload.mimeType,
                sizeBytes: upload.buffer.length,
                storageKey: stored.storageKey,
                courseId: course.id,
                ownerId: user.id,
                kind: 'study_file',
              })
            : null

        await coursesRepository.createLesson(tx, {
          id: `lab-${crypto.randomUUID().slice(0, 8)}`,
          moduleId,
          title: input.title,
          durationMinutes: input.durationMinutes,
          type: 'Lab',
          summary: input.exercisePrompt.slice(0, 200),
          resourceCode: file ? file.originalName.toUpperCase() : `LAB-${course.code}.PDF`,
          fileId: file?.id ?? null,
          uploadedBy: user.name,
          uploadedAt: new Date(),
          requiresPdfSubmission: true,
          deadlineAt: input.deadlineAt,
          exercisePrompt: input.exercisePrompt,
          position: await coursesRepository.nextLessonPosition(tx, moduleId),
        })

        // The deadline lands in the course calendar automatically.
        const datePart = input.deadlineAt.slice(0, 10)
        const timePart = input.deadlineAt.length >= 16 ? input.deadlineAt.slice(11, 16) : '23:59'
        const time = /^\d{2}:\d{2}$/.test(timePart) ? timePart : '23:59'
        return coursesRepository.createEvent(tx, {
          id: shortId('evt'),
          title: `${input.title} (PDF Deadline)`,
          courseId: course.id,
          date: /^\d{4}-\d{2}-\d{2}$/.test(datePart) ? datePart : new Date().toISOString().slice(0, 10),
          startTime: time,
          endTime: time,
          location: 'Hadouch Academy portal',
          type: 'Exam / Deadline',
          lecturer: user.name,
          description: input.exercisePrompt.slice(0, 280),
          ownerUserId: null,
        })
      }),
    )

    const fresh = await coursesRepository.findById(course.id)
    return { course: toCourseDto(fresh!), event: toCalendarEventDto(event) }
  },
}
