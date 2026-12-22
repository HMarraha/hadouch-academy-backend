import { toThreadDto } from '../../common/mappers/academy.mapper.js'
import { ForbiddenError, NotFoundError } from '../../common/errors/http-errors.js'
import type { AuthUser } from '../../common/types/academy.js'
import { isEnrolled, isFacultyRole, scopedCourseIds, teachesCourse } from '../../common/utils/access.js'
import { shortId } from '../../common/utils/security.js'
import type { Prisma } from '../../generated/prisma/client.js'
import { forumsRepository } from './forums.repository.js'
import type { CreateReplyInput, CreateThreadInput } from './forums.schema.js'

/** Students act on boards of enrolled courses, professors on courses they teach; academy-wide boards are open to all members. */
async function assertBoardAccess(user: AuthUser, courseId: string | null, action: string) {
  if (user.role === 'director' || courseId === null) return
  if (user.role === 'professor') {
    if (!teachesCourse(user, courseId)) throw new ForbiddenError(`You can only ${action} discussions in courses you teach.`)
    return
  }
  if (!(await isEnrolled(user.id, courseId))) {
    throw new ForbiddenError(`You can only ${action} discussions in your enrolled courses.`)
  }
}

export const forumsService = {
  async list(user: AuthUser | undefined) {
    const courseIds = await scopedCourseIds(user)
    const where: Prisma.ForumThreadWhereInput = courseIds
      ? { OR: [{ courseId: null }, { courseId: { in: courseIds } }] }
      : {}
    return (await forumsRepository.findMany(where)).map(toThreadDto)
  },

  async create(user: AuthUser, input: CreateThreadInput) {
    const isFaculty = isFacultyRole(user.role)
    if (input.category === 'Announcement' && !isFaculty) {
      throw new ForbiddenError('Only faculty professors or the director can publish official announcements.')
    }
    const course = input.courseId ? await forumsRepository.findCourse(input.courseId) : null

    if (user.role === 'student') {
      if (!course) throw new ForbiddenError('Students must select an enrolled course board to post a thread.')
      if (!(await isEnrolled(user.id, course.id))) {
        throw new ForbiddenError('You can only start forum discussions in courses you are enrolled in.')
      }
    } else if (user.role === 'professor' && (!course || !teachesCourse(user, course.id))) {
      throw new ForbiddenError('Professors can only post threads in courses they teach.')
    }

    const thread = await forumsRepository.create({
      id: shortId('thr'),
      courseId: course?.id ?? null,
      category: input.category,
      title: input.title,
      body: input.body,
      authorId: user.id,
      authorName: user.name,
      authorRole: isFaculty ? 'Lecturer' : 'Student',
      upvotedBy: [user.id],
      pinned: input.category === 'Announcement' && isFaculty,
    })
    return toThreadDto(thread)
  },

  async reply(user: AuthUser, threadId: string, input: CreateReplyInput) {
    const thread = await forumsRepository.findById(threadId)
    if (!thread) throw new NotFoundError('Forum thread not found.')
    await assertBoardAccess(user, thread.courseId, 'reply to')

    const isFaculty = isFacultyRole(user.role)
    await forumsRepository.addReply({
      id: shortId('rep'),
      threadId: thread.id,
      authorId: user.id,
      authorName: user.name,
      authorRole: isFaculty ? 'Lecturer' : 'Student',
      body: input.body,
      // faculty answers are endorsed automatically
      endorsed: isFaculty,
    })
    return toThreadDto((await forumsRepository.findById(thread.id))!)
  },

  async toggleUpvote(user: AuthUser, threadId: string) {
    const thread = await forumsRepository.findById(threadId)
    if (!thread) throw new NotFoundError('Forum thread not found.')
    await assertBoardAccess(user, thread.courseId, 'upvote')

    const voters = new Set(thread.upvotedBy)
    if (voters.has(user.id)) voters.delete(user.id)
    else voters.add(user.id)
    return toThreadDto(await forumsRepository.setUpvoters(thread.id, [...voters]))
  },
}
