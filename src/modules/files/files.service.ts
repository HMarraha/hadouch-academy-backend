import { ForbiddenError, NotFoundError } from '../../common/errors/http-errors.js'
import type { AuthUser } from '../../common/types/academy.js'
import { isEnrolled, teachesCourse } from '../../common/utils/access.js'
import { uploadPathOrThrow } from '../../common/utils/uploads.js'
import { filesRepository } from './files.repository.js'

export const filesService = {
  /**
   * Access rules:
   *  - director: everything
   *  - professor: study files of courses they teach; submissions of students in their own groups
   *  - student: study files of enrolled courses, and only their own submissions
   */
  async resolveDownload(user: AuthUser, fileId: string) {
    const meta = await filesRepository.findById(fileId)
    if (!meta) throw new NotFoundError('File not found.')

    if (user.role === 'professor') {
      if (!teachesCourse(user, meta.courseId)) throw new ForbiddenError('Access denied for this course file.')
      if (meta.kind === 'submission' && meta.ownerId) {
        const groupId = await filesRepository.studentGroup(meta.ownerId, meta.courseId)
        if (!groupId || !(user.teachingGroupIds ?? []).includes(groupId)) {
          throw new ForbiddenError('This submission belongs to a student of another group.')
        }
      }
    } else if (user.role === 'student') {
      if (!(await isEnrolled(user.id, meta.courseId))) {
        throw new ForbiddenError('Enroll in this course to download study materials.')
      }
      if (meta.kind === 'submission' && meta.ownerId !== user.id) {
        throw new ForbiddenError('You can only download your own submitted PDFs.')
      }
    }

    return {
      path: uploadPathOrThrow(meta.storageKey),
      mimeType: meta.mimeType || 'application/octet-stream',
      fileName: meta.originalName,
    }
  },
}
