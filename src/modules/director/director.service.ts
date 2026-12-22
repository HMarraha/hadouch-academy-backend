import crypto from 'node:crypto'
import { toInquiryDto } from '../../common/mappers/academy.mapper.js'
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../common/errors/http-errors.js'
import type { AuthUser, DirectoryUser } from '../../common/types/academy.js'
import { generateMatriculationId, hashPassword, randomInt } from '../../common/utils/security.js'
import { removeUpload } from '../../common/utils/uploads.js'
import type { Prisma } from '../../generated/prisma/client.js'
import { directorRepository, type directoryInclude } from './director.repository.js'
import type { CreateUserInput, ResolveInquiryInput, SetStatusInput } from './director.schema.js'

type UserRow = Prisma.UserGetPayload<{ include: typeof directoryInclude }>

function toDirectoryUser(u: UserRow): DirectoryUser {
  return {
    id: u.id,
    username: u.username,
    name: u.name,
    email: u.email,
    phone: u.phone,
    role: u.role,
    status: u.status,
    matriculationId: u.matriculationId,
    createdAt: u.createdAt.toISOString(),
    approvedAt: u.approvedAt?.toISOString() ?? null,
    approvedBy: u.approvedBy,
    requestedCourseId: u.requestedCourseId,
    registrationNote: u.registrationNote,
    enrollments: u.enrollments,
    teachingGroupIds: u.teachingGroups.map((g) => g.id),
  }
}

const ID_PREFIX = { student: 'stu', professor: 'prof', director: 'dir' } as const

async function loadUser(id: string) {
  const user = await directorRepository.findUser(id)
  if (!user) throw new NotFoundError('User account not found.')
  return user
}

/** The academy always keeps at least one active director. */
async function assertNotLastDirector(target: UserRow) {
  if (target.role === 'director' && target.status === 'active' && (await directorRepository.countActiveDirectors()) <= 1) {
    throw new ForbiddenError('The academy must keep at least one active director account.')
  }
}

export const directorService = {
  async overview() {
    const [users, inquiries, [enrollments, groups]] = await Promise.all([
      directorRepository.users(),
      directorRepository.inquiries(),
      directorRepository.counts(),
    ])
    const active = users.filter((u) => u.status === 'active')
    return {
      users: users.map(toDirectoryUser),
      inquiries: inquiries.map(toInquiryDto),
      stats: {
        pendingRegistrations: users.filter((u) => u.status === 'pending').length,
        activeStudents: active.filter((u) => u.role === 'student').length,
        studentsWithoutGroup: active.filter((u) => u.role === 'student' && u.enrollments.length === 0).length,
        professors: active.filter((u) => u.role === 'professor').length,
        groups,
        enrollments,
        openInquiries: inquiries.filter((i) => !i.resolvedAt).length,
      },
    }
  },

  async approveRegistration(director: AuthUser, userId: string) {
    const target = await loadUser(userId)
    if (target.status !== 'pending') throw new ConflictError('This registration has already been handled.')
    if (!(await directorRepository.approve(target.id, director.name))) {
      throw new ConflictError('This registration was just handled by someone else.')
    }
    return { user: toDirectoryUser(await loadUser(target.id)) }
  },

  /** Rejecting removes the request completely, so the person can register again later. */
  async rejectRegistration(userId: string) {
    const target = await loadUser(userId)
    if (target.status !== 'pending') throw new ConflictError('Only pending registrations can be rejected.')
    if (!(await directorRepository.rejectPending(target.id))) {
      throw new ConflictError('This registration was just handled by someone else.')
    }
    return { deleted: true }
  },

  async createUser(director: AuthUser, input: CreateUserInput) {
    if (await directorRepository.usernameOrEmailTaken(input.username, input.email)) {
      throw new ConflictError('A user with this username or email already exists.')
    }
    const created = await directorRepository.createUser({
      id: `${ID_PREFIX[input.role]}-${crypto.randomUUID()}`,
      username: input.username,
      name: input.name,
      email: input.email,
      phone: input.phone,
      passwordHash: hashPassword(input.password),
      role: input.role,
      status: 'active',
      matriculationId:
        input.role === 'student'
          ? generateMatriculationId()
          : `${input.role === 'professor' ? 'PROF' : 'DIR'}-${randomInt(1000, 9999)}`,
      approvedAt: new Date(),
      approvedBy: director.name,
    })
    return { user: toDirectoryUser(created) }
  },

  async setStatus(director: AuthUser, userId: string, input: SetStatusInput) {
    const target = await loadUser(userId)
    if (target.status === 'pending') {
      throw new BadRequestError('Approve or reject this registration instead.')
    }
    if (input.status === 'disabled') {
      if (target.id === director.id) throw new BadRequestError('You cannot disable your own account.')
      await assertNotLastDirector(target)
    }
    return { user: toDirectoryUser(await directorRepository.updateUser(target.id, { status: input.status })) }
  },

  async resetPassword(userId: string, newPassword: string) {
    const target = await loadUser(userId)
    await directorRepository.updateUser(target.id, { passwordHash: hashPassword(newPassword) })
    return { updated: true }
  },

  async deleteUser(director: AuthUser, userId: string) {
    if (director.id === userId) throw new BadRequestError('You cannot delete the account you are signed in with.')
    const target = await loadUser(userId)
    await assertNotLastDirector(target)
    const files = await directorRepository.ownedSubmissionKeys(target.id)
    // enrollments, submissions and private events cascade; groups keep existing without the professor
    await directorRepository.deleteUser(target.id)
    await Promise.all(files.map((f) => removeUpload(f.storageKey)))
    return { deleted: true }
  },

  async resolveInquiry(director: AuthUser, inquiryId: string, input: ResolveInquiryInput) {
    const inquiry = await directorRepository.findInquiry(inquiryId)
    if (!inquiry) throw new NotFoundError('Inquiry not found.')
    const updated = await directorRepository.updateInquiry(inquiry.id, {
      resolvedAt: input.resolved ? new Date() : null,
      resolvedBy: input.resolved ? director.name : null,
    })
    return { inquiry: toInquiryDto(updated) }
  },
}
