import { toCourseDto } from '../../common/mappers/academy.mapper.js'
import { BadRequestError, ConflictError, NotFoundError } from '../../common/errors/http-errors.js'
import { shortId } from '../../common/utils/security.js'
import { groupsRepository } from './groups.repository.js'
import type { CreateGroupInput, UpdateGroupInput } from './groups.schema.js'

async function assertProfessor(professorId: string | null | undefined) {
  if (professorId && !(await groupsRepository.findActiveProfessor(professorId))) {
    throw new BadRequestError('The selected professor account does not exist or is not active.')
  }
}

/** Every write returns the whole course again, so the UI gets fresh group counts. */
export const groupsService = {
  async create(input: CreateGroupInput) {
    if (!(await groupsRepository.courseExists(input.courseId))) throw new NotFoundError('Course not found.')
    if (await groupsRepository.findByName(input.courseId, input.name)) {
      throw new ConflictError(`This course already has a group called "${input.name}".`)
    }
    await assertProfessor(input.professorId)
    await groupsRepository.create({
      id: shortId('grp'),
      courseId: input.courseId,
      name: input.name,
      professorId: input.professorId,
      schedule: input.schedule,
      room: input.room,
      capacity: input.capacity,
      startDate: input.startDate,
    })
    return { course: toCourseDto(await groupsRepository.course(input.courseId)) }
  },

  async update(groupId: string, input: UpdateGroupInput) {
    const group = await groupsRepository.findById(groupId)
    if (!group) throw new NotFoundError('Group not found.')
    if (input.name && input.name.toLowerCase() !== group.name.toLowerCase()) {
      if (await groupsRepository.findByName(group.courseId, input.name)) {
        throw new ConflictError(`This course already has a group called "${input.name}".`)
      }
    }
    if (input.capacity !== undefined && input.capacity < group._count.enrollments) {
      throw new BadRequestError(
        `${group._count.enrollments} students are already in this group: capacity cannot be lower than that.`,
      )
    }
    await assertProfessor(input.professorId)
    await groupsRepository.update(group.id, input)
    return { course: toCourseDto(await groupsRepository.course(group.courseId)) }
  },

  async remove(groupId: string) {
    const group = await groupsRepository.findById(groupId)
    if (!group) throw new NotFoundError('Group not found.')
    if (group._count.enrollments > 0) {
      throw new ConflictError(
        `${group._count.enrollments} students are still in ${group.name}. Move or remove them first.`,
      )
    }
    await groupsRepository.delete(group.id)
    return { course: toCourseDto(await groupsRepository.course(group.courseId)) }
  },
}
