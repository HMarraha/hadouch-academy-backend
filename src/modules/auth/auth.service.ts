import crypto from 'node:crypto'
import { findAuthUser } from '../../common/middlewares/auth.middleware.js'
import { ConflictError, ForbiddenError, UnauthorizedError } from '../../common/errors/http-errors.js'
import type { AuthUser } from '../../common/types/academy.js'
import { generateMatriculationId, hashPassword, signToken, verifyPassword } from '../../common/utils/security.js'
import { authRepository } from './auth.repository.js'
import type { ChangePasswordInput, LoginInput, RegisterInput } from './auth.schema.js'

async function session(userId: string) {
  const user = await findAuthUser(userId)
  if (!user) throw new UnauthorizedError('Account not found.')
  return { token: signToken(user.id, user.role), user }
}

export const authService = {
  async me(user: AuthUser) {
    return { user }
  },

  async login({ identifier, password }: LoginInput) {
    const found = await authRepository.findByIdentifier(identifier)
    if (!found || !verifyPassword(password, found.passwordHash)) {
      throw new UnauthorizedError('Invalid username/email or password.')
    }
    // the account state is only revealed to someone who knows the password
    if (found.status === 'pending') {
      throw new ForbiddenError(
        'Your registration has been received and is waiting for approval by the administration. You will be able to sign in once it is approved.',
      )
    }
    if (found.status === 'disabled') {
      throw new ForbiddenError('This account has been disabled. Please contact Hadouch Academy.')
    }
    return session(found.id)
  },

  /** Public sign-up: creates a pending student account that the director must approve. */
  async register(input: RegisterInput) {
    if (await authRepository.usernameOrEmailTaken(input.username, input.email)) {
      throw new ConflictError('An account with this username or email already exists.')
    }
    const requestedCourseId =
      input.requestedCourseId && (await authRepository.publishedCourseExists(input.requestedCourseId))
        ? input.requestedCourseId
        : null
    await authRepository.createUser({
      id: `stu-${crypto.randomUUID()}`,
      username: input.username,
      name: input.name,
      email: input.email,
      phone: input.phone,
      passwordHash: hashPassword(input.password),
      role: 'student',
      status: 'pending',
      matriculationId: generateMatriculationId(),
      requestedCourseId,
      registrationNote: input.note,
    })
    return { status: 'pending' as const }
  },

  async changePassword(user: AuthUser, input: ChangePasswordInput) {
    const found = await authRepository.findById(user.id)
    if (!found || !verifyPassword(input.currentPassword, found.passwordHash)) {
      throw new UnauthorizedError('Current password is incorrect.')
    }
    await authRepository.updatePassword(user.id, hashPassword(input.newPassword))
    return { updated: true }
  },
}
