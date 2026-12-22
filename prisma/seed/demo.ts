/**
 * DEMO DATA, for testing only: professors, groups, students (active and pending) and enrollments.
 * Run after the normal seed:   npm run db:demo
 * Every demo account uses the password  Demo@2026 . Never run this on the real production database.
 */
import 'dotenv/config'
import { prisma } from '../../src/lib/prisma.js'
import { hashPassword } from '../../src/common/utils/security.js'

const DEMO_PASSWORD = 'Demo@2026'

const PROFESSORS = [
  { id: 'prof-demo-1', username: 'prof.benali', name: 'Karim Benali', email: 'k.benali@hadouch-academy.ma', phone: '0661000001' },
  { id: 'prof-demo-2', username: 'prof.elamrani', name: 'Sara El Amrani', email: 's.elamrani@hadouch-academy.ma', phone: '0661000002' },
  { id: 'prof-demo-3', username: 'prof.tazi', name: 'Youssef Tazi', email: 'y.tazi@hadouch-academy.ma', phone: '0661000003' },
]

const GROUPS = [
  { id: 'grp-demo-deu-a', courseId: 'deutsch-a1-b2', name: 'Groupe A1 · Soir', professorId: 'prof-demo-1', schedule: 'Mon & Wed · 18:00 – 21:00', room: 'Salle 1', capacity: 15, startDate: '2027-01-05' },
  { id: 'grp-demo-deu-b', courseId: 'deutsch-a1-b2', name: 'Groupe A2 · Matin', professorId: 'prof-demo-1', schedule: 'Tue & Thu · 09:00 – 12:00', room: 'Salle 1', capacity: 15, startDate: '2027-01-06' },
  { id: 'grp-demo-eng-a', courseId: 'english-a1-b2', name: 'Groupe B1', professorId: 'prof-demo-2', schedule: 'Sat · 10:00 – 12:00 & 14:00 – 16:00', room: 'Salle 2', capacity: 12, startDate: '2027-01-09' },
  { id: 'grp-demo-web-a', courseId: 'web-development', name: 'Groupe 1', professorId: 'prof-demo-3', schedule: 'Mon, Wed & Fri · 18:00 – 20:00', room: 'Salle informatique', capacity: 10, startDate: '2027-01-04' },
]

const STUDENTS = [
  { id: 'stu-demo-1', username: 'amine.idrissi', name: 'Amine Idrissi', email: 'amine.idrissi@example.com', phone: '0612000001', status: 'active', groups: ['grp-demo-deu-a'] },
  { id: 'stu-demo-2', username: 'fatima.zahra', name: 'Fatima Zahra Alaoui', email: 'fz.alaoui@example.com', phone: '0612000002', status: 'active', groups: ['grp-demo-deu-b', 'grp-demo-eng-a'] },
  { id: 'stu-demo-3', username: 'omar.bennani', name: 'Omar Bennani', email: 'omar.bennani@example.com', phone: '0612000003', status: 'active', groups: ['grp-demo-web-a'] },
  { id: 'stu-demo-4', username: 'salma.chraibi', name: 'Salma Chraibi', email: 'salma.chraibi@example.com', phone: '0612000004', status: 'active', groups: [] },
  // waiting for the director in "Registrations"
  { id: 'stu-demo-5', username: 'yassine.ouazzani', name: 'Yassine Ouazzani', email: 'yassine.o@example.com', phone: '0612000005', status: 'pending', groups: [], requestedCourseId: 'deutsch-a1-b2', note: 'I need B1 for an Ausbildung in Germany. I already have A1.' },
  { id: 'stu-demo-6', username: 'imane.kettani', name: 'Imane Kettani', email: 'imane.k@example.com', phone: '0612000006', status: 'pending', groups: [], requestedCourseId: 'spanish-a1-b2', note: null },
] as const

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to load demo data with NODE_ENV=production.')
  }
  const missing = await prisma.course.count({ where: { id: { in: GROUPS.map((g) => g.courseId) } } })
  if (missing < new Set(GROUPS.map((g) => g.courseId)).size) {
    throw new Error('Run the normal seed first (npm run prisma:seed): the demo groups need the course catalog.')
  }

  const passwordHash = hashPassword(DEMO_PASSWORD)
  const now = new Date()

  for (const p of PROFESSORS) {
    await prisma.user.upsert({
      where: { id: p.id },
      update: {},
      create: { ...p, passwordHash, role: 'professor', status: 'active', matriculationId: `PROF-${p.id.slice(-1).padStart(4, '0')}`, approvedAt: now, approvedBy: 'demo' },
    })
  }

  for (const g of GROUPS) {
    await prisma.courseGroup.upsert({ where: { id: g.id }, update: {}, create: g })
  }

  for (const [i, s] of STUDENTS.entries()) {
    await prisma.user.upsert({
      where: { id: s.id },
      update: {},
      create: {
        id: s.id,
        username: s.username,
        name: s.name,
        email: s.email,
        phone: s.phone,
        passwordHash,
        role: 'student',
        status: s.status,
        matriculationId: `HA-2026-90000${i + 1}`,
        requestedCourseId: 'requestedCourseId' in s ? s.requestedCourseId : null,
        registrationNote: 'note' in s ? s.note : null,
        approvedAt: s.status === 'active' ? now : null,
        approvedBy: s.status === 'active' ? 'demo' : null,
      },
    })
    for (const groupId of s.groups) {
      const group = GROUPS.find((g) => g.id === groupId)!
      await prisma.enrollment.upsert({
        where: { userId_courseId: { userId: s.id, courseId: group.courseId } },
        update: {},
        create: { id: `enr-demo-${s.id.slice(-1)}-${groupId.slice(-5)}`, userId: s.id, courseId: group.courseId, groupId, enrolledBy: 'demo' },
      })
    }
  }

  await prisma.calendarEvent.createMany({
    skipDuplicates: true,
    data: [
      { id: 'evt-demo-1', title: 'German A1 · first class', courseId: 'deutsch-a1-b2', date: '2027-01-05', startTime: '18:00', endTime: '21:00', location: 'Salle 1', type: 'Lecture', lecturer: 'Karim Benali', description: 'Welcome, placement check and first lesson.', ownerUserId: null },
      { id: 'evt-demo-2', title: 'Web development · project kick-off', courseId: 'web-development', date: '2027-01-04', startTime: '18:00', endTime: '20:00', location: 'Salle informatique', type: 'Seminar / Lab', lecturer: 'Youssef Tazi', description: 'Install VS Code and Node.js, first HTML page.', ownerUserId: null },
    ],
  })

  await prisma.forumThread.createMany({
    skipDuplicates: true,
    data: [
      { id: 'thr-demo-1', courseId: 'deutsch-a1-b2', category: 'Announcement', title: 'Willkommen! Welcome to the German course', body: 'Please bring a notebook to every class. The course book will be shared as PDF in the courseware.', authorId: 'prof-demo-1', authorName: 'Karim Benali', authorRole: 'Lecturer', upvotedBy: [], pinned: true },
    ],
  })

  console.log('Demo data ready. Every demo account uses the password', DEMO_PASSWORD)
  console.log('  professors:', PROFESSORS.map((p) => p.username).join(', '))
  console.log('  students:  ', STUDENTS.map((s) => `${s.username}${s.status === 'pending' ? ' (pending)' : ''}`).join(', '))
}

main()
  .catch((err) => {
    console.error('Demo seed failed:', err)
    process.exitCode = 1
  })
  .finally(() => prisma.$disconnect())
