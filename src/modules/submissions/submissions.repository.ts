import { submissionInclude } from '../../common/mappers/academy.mapper.js'
import type { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../../lib/prisma.js'

export const submissionsRepository = {
  findMany(where: Prisma.LabSubmissionWhereInput) {
    return prisma.labSubmission.findMany({ where, include: submissionInclude, orderBy: { submittedAt: 'desc' } })
  },

  count(where: Prisma.LabSubmissionWhereInput) {
    return prisma.labSubmission.count({ where })
  },

  findById(id: string) {
    return prisma.labSubmission.findUnique({ where: { id }, include: submissionInclude })
  },

  findLesson(courseId: string, lessonId: string) {
    return prisma.lesson.findFirst({ where: { id: lessonId, module: { courseId } } })
  },

  findExisting(studentId: string, lessonId: string) {
    return prisma.labSubmission.findUnique({
      where: { studentId_lessonId: { studentId, lessonId } },
      include: { file: { select: { id: true, storageKey: true } } },
    })
  },

  /** Creates or replaces the student's submission for a lesson; the previous PDF row is deleted. */
  saveSubmission(input: {
    file: Prisma.UploadedFileUncheckedCreateInput
    submission: { id: string; courseId: string; lessonId: string; studentId: string }
    previousFileId: string | null
  }) {
    return prisma.$transaction(async (tx) => {
      await tx.uploadedFile.create({ data: input.file })
      const saved = await tx.labSubmission.upsert({
        where: { studentId_lessonId: { studentId: input.submission.studentId, lessonId: input.submission.lessonId } },
        create: { ...input.submission, fileId: input.file.id },
        update: { fileId: input.file.id, submittedAt: new Date(), status: 'submitted', feedback: null },
        include: submissionInclude,
      })
      if (input.previousFileId) await tx.uploadedFile.delete({ where: { id: input.previousFileId } })
      return saved
    })
  },

  review(id: string, feedback: string) {
    return prisma.labSubmission.update({
      where: { id },
      data: { status: 'reviewed', feedback },
      include: submissionInclude,
    })
  },
}
