/**
 * Hadouch Academy course catalog (real courses).
 * Prices are in dirhams (MAD), per month. Photos: /images/courses/*.jpg (Unsplash License).
 */

export interface SeedModule {
  title: string
  description: string
}

export interface SeedCourse {
  id: string
  code: string
  title: string
  subtitle: string
  category: 'Languages' | 'Technology' | 'Business'
  level: string
  priceMad: number
  durationLabel: string
  hoursPerWeek: number
  imageUrl: string
  overview: string
  outcomes: string[]
  modules: SeedModule[]
}

const cefrModules = (language: string): SeedModule[] => [
  { title: 'Level A1 · Beginner', description: `First words and everyday ${language}: introducing yourself, numbers, daily life.` },
  { title: 'Level A2 · Elementary', description: 'Simple conversations, past and future, shopping, travel and work.' },
  { title: 'Level B1 · Intermediate', description: 'Express opinions, tell stories, understand the main points of clear speech.' },
  { title: 'Level B2 · Upper intermediate', description: 'Fluent discussion, complex texts, exam preparation and certification.' },
]

export const SEED_COURSES: SeedCourse[] = [
  {
    id: 'deutsch-a1-b2',
    code: 'DEU-A1B2',
    title: 'German language · A1 to B2',
    subtitle: 'From your first words to the B2 level needed to study or work in Germany.',
    category: 'Languages',
    level: 'A1 → B2',
    priceMad: 600,
    durationLabel: '4 levels · about 3 months per level',
    hoursPerWeek: 6,
    imageUrl: '/images/courses/german.jpg',
    overview:
      'A complete German programme following the Common European Framework (CEFR). Small groups, a lot of speaking practice, grammar explained clearly, and regular tests to move from A1 up to B2. Ideal for students and professionals preparing for studies, an Ausbildung or a job in Germany.',
    outcomes: [
      'Speak and understand German in everyday and professional situations',
      'Read and write emails, letters and short texts',
      'Prepare for Goethe-Institut / telc certificates (A1 to B2)',
      'Get ready for an interview, a visa or studies in Germany',
    ],
    modules: cefrModules('German'),
  },
  {
    id: 'english-a1-b2',
    code: 'ENG-A1B2',
    title: 'English language · A1 to B2',
    subtitle: 'Practical English for school, work and travel, level by level.',
    category: 'Languages',
    level: 'A1 → B2',
    priceMad: 300,
    durationLabel: '4 levels · about 3 months per level',
    hoursPerWeek: 4,
    imageUrl: '/images/courses/english.jpg',
    overview:
      'General English course built on the CEFR levels. Each session mixes speaking, listening, reading and writing, with vocabulary you really use. Students are placed in the right level after a short placement test.',
    outcomes: [
      'Hold a conversation with confidence',
      'Understand films, videos and podcasts',
      'Write clear messages, emails and short essays',
      'Prepare for international English exams',
    ],
    modules: cefrModules('English'),
  },
  {
    id: 'spanish-a1-b2',
    code: 'ESP-A1B2',
    title: 'Spanish language · A1 to B2',
    subtitle: 'Learn Spanish step by step, from the basics to independent use.',
    category: 'Languages',
    level: 'A1 → B2',
    priceMad: 200,
    durationLabel: '4 levels · about 3 months per level',
    hoursPerWeek: 4,
    imageUrl: '/images/courses/spanish.jpg',
    overview:
      'A friendly Spanish course for all ages. Learn to communicate quickly through conversation, role plays and cultural topics, while building solid grammar foundations up to level B2.',
    outcomes: [
      'Communicate in everyday situations in Spanish',
      'Understand native speakers in clear conversations',
      'Read and write short texts',
      'Prepare for the DELE exams',
    ],
    modules: cefrModules('Spanish'),
  },
  {
    id: 'web-development',
    code: 'WEB-DEV',
    title: 'Web development',
    subtitle: 'Build modern websites and web applications, from HTML to React.',
    category: 'Technology',
    level: 'Beginner → Advanced',
    priceMad: 300,
    durationLabel: 'About 6 months',
    hoursPerWeek: 6,
    imageUrl: '/images/courses/web-development.jpg',
    overview:
      'A hands-on course to become a web developer. You build real projects every week: HTML and CSS pages, JavaScript interactivity, then modern applications with React and a back-end with Node.js and a database. Bring your laptop.',
    outcomes: [
      'Build responsive websites with HTML and CSS',
      'Program in JavaScript',
      'Create web applications with React',
      'Publish a portfolio of real projects',
    ],
    modules: [
      { title: 'Module 1 · HTML & CSS', description: 'Page structure, styling, responsive layouts with Flexbox and Grid.' },
      { title: 'Module 2 · JavaScript', description: 'Variables, functions, the DOM, events and calling APIs.' },
      { title: 'Module 3 · React', description: 'Components, state, routing and building a complete application.' },
      { title: 'Module 4 · Back-end & deployment', description: 'Node.js, REST APIs, databases and putting a project online.' },
    ],
  },
  {
    id: 'economie',
    code: 'ECO',
    title: 'Économie',
    subtitle: 'Support course in economics, management and accounting.',
    category: 'Business',
    level: 'All levels',
    priceMad: 300,
    durationLabel: 'Monthly, all year',
    hoursPerWeek: 4,
    imageUrl: '/images/courses/economie.jpg',
    overview:
      'Support classes in economics for high-school and university students: clear explanations of the course, exercises and exam preparation. Covers micro- and macroeconomics, business management and general accounting.',
    outcomes: [
      'Understand the key concepts of micro- and macroeconomics',
      'Solve exercises and case studies with method',
      'Master the basics of general accounting',
      'Prepare for exams with confidence',
    ],
    modules: [
      { title: 'Microéconomie', description: 'Supply and demand, consumer and producer behaviour, markets.' },
      { title: 'Macroéconomie', description: 'Growth, inflation, unemployment, economic policy.' },
      { title: 'Comptabilité générale', description: 'Balance sheet, income statement, journal entries.' },
      { title: "Gestion d'entreprise", description: 'Organisation, marketing, finance and business strategy.' },
    ],
  },
]
