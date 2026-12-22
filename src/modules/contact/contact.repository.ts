import type { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../../lib/prisma.js'

export const contactRepository = {
  create(data: Prisma.ContactInquiryCreateInput) {
    return prisma.contactInquiry.create({ data })
  },
}
