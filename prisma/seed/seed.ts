/**
 * Production seed: the Hadouch Academy course catalog and the first director account.
 * Idempotent: existing rows are never touched, so changes made in the app survive re-seeding.
 *
 *   npm run prisma:seed            (dev, via tsx)
 *   node dist/prisma/seed/seed.js  (production image)
 *
 * The director account comes from ADMIN_USERNAME / ADMIN_PASSWORD / ADMIN_EMAIL / ADMIN_NAME.
 */
import 'dotenv/config'
import { prisma } from '../../src/lib/prisma.js'
import { hashPassword } from '../../src/common/utils/security.js'
import { SEED_COURSES } from './seed-data.js'

async function seedCourses() {
  let created = 0
  for (const [index, c] of SEED_COURSES.entries()) {
    const exists = await prisma.course.findUnique({ where: { id: c.id }, select: { id: true } })
    if (exists) continue
    await prisma.course.create({
      data: {
        id: c.id,
        code: c.code,
        title: c.title,
        subtitle: c.subtitle,
        category: c.category,
        level: c.level,
        priceCents: c.priceMad * 100,
        billingUnit: 'month',
        durationLabel: c.durationLabel,
        hoursPerWeek: c.hoursPerWeek,
        imageUrl: c.imageUrl,
        overview: c.overview,
        outcomes: c.outcomes,
        // keeps this order in the catalog; courses added later in the app come first
        sortOrder: -index,
        modules: {
          create: c.modules.map((m, position) => ({
            id: `${c.id}-m${position + 1}`,
            week: position + 1,
            title: m.title,
            description: m.description,
            position,
          })),
        },
      },
    })
    created++
  }
  return created
}

async function seedDirector() {
  if ((await prisma.user.count({ where: { role: 'director' } })) > 0) return null

  const username = (process.env.ADMIN_USERNAME || 'admin').trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD || ''
  if (process.env.NODE_ENV === 'production' && password.length < 12) {
    throw new Error('Set ADMIN_PASSWORD (12+ characters) to create the first director account in production.')
  }
  const effective = password || 'Hadouch@2026'
  await prisma.user.create({
    data: {
      id: 'dir-admin',
      username,
      name: process.env.ADMIN_NAME || 'Hadouch Academy Administration',
      email: (process.env.ADMIN_EMAIL || 'admin@hadouch-academy.ma').trim().toLowerCase(),
      passwordHash: hashPassword(effective),
      role: 'director',
      status: 'active',
      matriculationId: 'DIR-0001',
      approvedAt: new Date(),
      approvedBy: 'system',
    },
  })
  return { username, usedDefault: !password }
}

async function main() {
  const courses = await seedCourses()
  const director = await seedDirector()
  console.log(`Seed complete: ${courses} course(s) added.`)
  if (director) {
    console.log(
      `Director account created: "${director.username}"` +
        (director.usedDefault ? ' with the default password "Hadouch@2026": change it after the first sign-in.' : '.'),
    )
  }
}

main()
  .catch((err) => {
    console.error('Seed failed:', err)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
