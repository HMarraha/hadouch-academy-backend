import type { AuthUser } from './academy.js'

declare global {
  namespace Express {
    interface Request {
      /** Set by authenticate / requireAuth. */
      user?: AuthUser
    }
  }
}

export {}
