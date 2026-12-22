import { toSubmissionDto } from '../../common/mappers/academy.mapper.js'
import { BadRequestError, ForbiddenError, NotFoundError } from '../../common/errors/http-errors.js'
import type { AuthUser } from '../../common/types/academy.js'
import { isEnrolled, teachesCourse } from '../../common/utils/access.js'
import { shortId } from '../../common/utils/security.js'
import { decodeSubmissionPdf, removeUpload, writeUpload } from '../../common/utils/uploads.js'
import type { Prisma } from '../../generated/prisma/client.js'
import { submissionsRepository } from './submissions.repository.js'
import type { ReviewSubmissionInput, SubmitLabInput } from './submissions.schema.js'

function ownGroupsFilter(user: AuthUser): Prisma.LabSubmissionWhereInput[] {
  const groupIds = user.teachingGroupIds ?? []
  if (groupIds.length === 0) return [{ id: '__none__' }]
  return groupIds.map((groupId) => ({
    course: { groups: { some: { id: groupId } } },
    student: { enrollments: { some: { groupId } } },
  }))
}

export const submissionsService = {
  async list(user: AuthUser, courseId: string | undefined) {
    const where: Prisma.LabSubmissionWhereInput = {}
    if (user.role === 'student') where.studentId = user.id
    // a professor sees the work of the students sitting in their own groups
    if (user.role === 'professor') where.OR = ownGroupsFilter(user)
    if (courseId) where.AND = [{ courseId }]
    return (await submissionsRepository.findMany(where)).map(toSubmissionDto)
  },

  async submit(user: AuthUser, courseId: string, lessonId: string, input: SubmitLabInput) {
    if (user.role !== 'student') throw new ForbiddenError('Only enrolled students can submit lab PDF solutions.')
    if (!(await isEnrolled(user.id, courseId))) {
      throw new ForbiddenError('You must be enrolled in this course to submit lab PDFs.')
    }
    const lesson = await submissionsRepository.findLesson(courseId, lessonId)
    if (!lesson) throw new NotFoundError('Lab or lesson unit not found.')
    if (!lesson.requiresPdfSubmission && lesson.type !== 'Lab' && lesson.type !== 'Assignment') {
      throw new BadRequestError('This lesson unit does not accept PDF submissions.')
    }
    if (lesson.deadlineAt) {
      const deadline = new Date(lesson.deadlineAt).getTime()
      if (!Number.isNaN(deadline) && Date.now() > deadline) {
        throw new ForbiddenError(`The submission deadline (${lesson.deadlineAt.replace('T', ' ')}) has passed.`)
      }
    }

    const upload = decodeSubmissionPdf(input.fileDataBase64, input.fileName)
    const previous = await submissionsRepository.findExisting(user.id, lesson.id)
    const stored = await writeUpload(upload)
    try {
      const saved = await submissionsRepository.saveSubmission({
        file: {
          id: stored.fileId,
          originalName: upload.fileName,
          mimeType: upload.mimeType,
          sizeBytes: upload.buffer.length,
          storageKey: stored.storageKey,
          courseId,
          ownerId: user.id,
          kind: 'submission',
        },
        submission: { id: previous?.id ?? shortId('sub'), courseId, lessonId: lesson.id, studentId: user.id },
        previousFileId: previous?.file.id ?? null,
      })
      // a resubmission replaces the old PDF on disk too
      if (previous) await removeUpload(previous.file.storageKey)
      return toSubmissionDto(saved)
    } catch (err) {
      await removeUpload(stored.storageKey)
      throw err
    }
  },

  async review(user: AuthUser, submissionId: string, input: ReviewSubmissionInput) {
    const sub = await submissionsRepository.findById(submissionId)
    if (!sub) throw new NotFoundError('Submission not found.')
    if (!teachesCourse(user, sub.courseId)) {
      throw new ForbiddenError('You can only review submissions for courses you teach.')
    }
    if (user.role === 'professor' && (await submissionsRepository.count({ id: sub.id, OR: ownGroupsFilter(user) })) === 0) {
      throw new ForbiddenError('This submission belongs to a student of another group.')
    }
    const updated = await submissionsRepository.review(sub.id, input.feedback || 'Reviewed by course professor.')
    return toSubmissionDto(updated)
  },
}
