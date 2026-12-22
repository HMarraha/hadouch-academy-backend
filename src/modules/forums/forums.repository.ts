import { threadInclude } from '../../common/mappers/academy.mapper.js'
import type { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../../lib/prisma.js'

export const forumsRepository = {
  findMany(where: Prisma.ForumThreadWhereInput) {
    return prisma.forumThread.findMany({
      where,
      include: threadInclude,
      orderBy: [{ pinned: 'desc' }, { createdAt: 'desc' }],
    })
  },

  findById(id: string) {
    return prisma.forumThread.findUnique({ where: { id }, include: threadInclude })
  },

  findCourse(id: string) {
    return prisma.course.findUnique({ where: { id }, select: { id: true } })
  },

  create(data: Prisma.ForumThreadUncheckedCreateInput) {
    return prisma.forumThread.create({ data, include: threadInclude })
  },

  addReply(data: Prisma.ForumReplyUncheckedCreateInput) {
    return prisma.forumReply.create({ data })
  },

  setUpvoters(id: string, upvotedBy: string[]) {
    return prisma.forumThread.update({ where: { id }, data: { upvotedBy }, include: threadInclude })
  },
}
