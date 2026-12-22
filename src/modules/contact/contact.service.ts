import { env } from '../../config/env.js'
import { randomInt } from '../../common/utils/security.js'
import { contactRepository } from './contact.repository.js'
import type { ContactInput } from './contact.schema.js'

export const contactService = {
  async submit(input: ContactInput) {
    const inquiry = await contactRepository.create({
      id: `INQ-${randomInt(10000, 99999)}-${randomInt(100, 999)}`,
      name: input.name,
      email: input.email,
      phone: input.phone,
      subject: input.subject || 'General Academy Inquiry',
      message: input.message,
    })
    return { inquiryId: inquiry.id, createdAt: inquiry.createdAt.toISOString() }
  },

  /** The Google Maps browser key is public by design (it is restricted by HTTP referrer in Google Cloud). */
  mapsConfig() {
    return { apiKey: env.googleMapsApiKey }
  },
}
