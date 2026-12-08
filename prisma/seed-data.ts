/**
 * Initial content (spec §8, taken from the CV). Unknown data stays empty so the owner fills it in
 * from the admin; nothing personal that should stay private (e.g. the phone number) is committed.
 */
import type { SiteContent } from '../src/lib/content/schema'
import { lt, type LList, type LText } from '../src/lib/i18n/text'

export const site: SiteContent = {
  profile: {
    name: 'Federico Mattucci',
    location: 'Lucca · Pisa, Italy',
    headline: lt(
      'Software Engineer · MSc Artificial Intelligence @ UniPi',
      'Software Engineer · MSc Intelligenza Artificiale @ UniPi',
    ),
    bio: lt(
      "Full-stack developer and AI student at the University of Pisa. I build web products end-to-end — from Spring Boot APIs to Angular and React interfaces — and I'm exploring where AI meets blockchain and bionic engineering.",
      "Sviluppatore full-stack e studente di AI all'Università di Pisa. Costruisco prodotti web dall'inizio alla fine — dalle API Spring Boot alle interfacce Angular e React — ed esploro dove l'AI incontra la blockchain e l'ingegneria bionica.",
    ),
    portraitKey: null,
  },
  availability: {
    enabled: true,
    message: lt(
      'Open to internships & freelance projects — 2027',
      'Disponibile per tirocini e progetti freelance — 2027',
    ),
  },
  stats: [
    {
      id: 'experience',
      label: lt('Experience', 'Esperienza'),
      value: '2+ years',
      hint: lt('building production web apps', 'app web in produzione'),
    },
    {
      id: 'freelance',
      label: lt('Freelance', 'Freelance'),
      value: '3 clients',
      hint: lt('Ethibit · EIS Versilia · AGB Design'),
    },
    {
      id: 'education',
      label: lt('Education', 'Formazione'),
      value: 'BSc → MSc',
      hint: lt('Computer Science, University of Pisa', 'Informatica, Università di Pisa'),
    },
    {
      id: 'languages',
      label: lt('Languages', 'Lingue'),
      value: 'IT · EN',
      hint: lt(
        'Native Italian, fluent English (IELTS 6.5)',
        'Italiano madrelingua, inglese fluente (IELTS 6.5)',
      ),
    },
  ],
  interests: [
    'Blockchain & crypto',
    'Medical robotics & BCI',
    'Cloud',
    'Photography',
    'Tennis',
    'Football',
    'Triathlon',
    'Running',
  ],
  cv: { en: null, it: null },
  contacts: {
    email: { value: 'mattucci.federico@gmail.com', visible: true },
    phone: { value: '', visible: false },
    city: { value: 'Lucca · Pisa, Italy', visible: true },
  },
  socials: [
    {
      id: 'linkedin',
      platform: 'linkedin',
      url: 'https://www.linkedin.com/in/federico-mattucci',
      inHero: true,
    },
    { id: 'github', platform: 'github', url: 'https://github.com/FeMattu', inHero: true },
    {
      id: 'instagram',
      platform: 'instagram',
      url: 'https://www.instagram.com/fede_mattu_',
      inHero: true,
    },
    { id: 'email', platform: 'email', url: 'mailto:mattucci.federico@gmail.com', inHero: true },
  ],
  contactSection: {
    title: lt("Let's build something", 'Costruiamo qualcosa'),
    subtitle: lt('worth shipping.', 'che valga la pena.'),
    formEnabled: false,
  },
  photography: {
    intro: lt(
      'Three years shooting luxury watch campaigns for TFP Watch, plus the places I travel through. Same eye for detail I bring to interfaces.',
      'Tre anni di campagne per orologi di lusso con TFP Watch, più i posti che attraverso in viaggio. La stessa cura per i dettagli che porto nelle interfacce.',
    ),
    homeIntro: lt(
      'Product photography for luxury watch campaigns at TFP Watch, plus travel and street work.',
      'Fotografia di prodotto per le campagne di orologi di lusso di TFP Watch, più viaggi e street.',
    ),
  },
  seo: {
    title: lt('Federico Mattucci — Software Engineer'),
    description: lt(
      'Full-stack developer and MSc AI student at the University of Pisa. Projects, experience and photography.',
      "Sviluppatore full-stack e studente MSc in AI all'Università di Pisa. Progetti, esperienze e fotografia.",
    ),
    ogImageKey: null,
  },
}

export interface SeedRole {
  title: LText
  period: string
  points: LList
}
export interface SeedEntry {
  kind: 'EXPERIENCE' | 'EDUCATION'
  slug: string
  org: string
  initials: string
  about: LText
  place: string
  startDate: string | null
  endDate: string | null
  periodLabel?: string
  note?: LText
  skills: string[]
  project?: string
  roles: SeedRole[]
}

const role = (title: string, period: string, points: string[], titleIt = ''): SeedRole => ({
  title: lt(title, titleIt),
  period,
  points: { en: points },
})

export const entries: SeedEntry[] = [
  {
    kind: 'EXPERIENCE',
    slug: 'jevis',
    org: 'JEVIS Junior Enterprise',
    initials: 'JEVIS',
    about: lt(
      'Student-run consulting company · University of Pisa',
      'Società di consulenza gestita da studenti · Università di Pisa',
    ),
    place: 'Pisa, Italy',
    startDate: '2025-04-01',
    endDate: null,
    skills: [
      'Mentoring',
      'Agile',
      'Client management',
      'Requirements analysis',
      'WordPress',
      'PHP plugins',
    ],
    project: 'jevis-internal-tools',
    roles: [
      role('IT Senior Associate', 'Feb 2026 — Now', [
        'Mentoring junior associates on development best practices and agile methods.',
        'Managing client relationships and turning business requirements into technical specs.',
      ]),
      role('IT Deputy Head', 'Sep 2025 — Feb 2026', [
        'Led the IT department: task distribution and timelines for student-led consulting projects.',
      ]),
      role('IT Junior Associate', 'Apr 2025 — Sep 2025', [
        'Built internal web projects with WordPress and custom PHP plugins.',
      ]),
    ],
  },
  {
    kind: 'EXPERIENCE',
    slug: 'freelance',
    org: 'Freelance',
    initials: 'FL',
    about: lt(
      'Independent web developer & consultant',
      'Sviluppatore web e consulente indipendente',
    ),
    place: 'Remote',
    startDate: '2024-06-01',
    endDate: null,
    skills: ['UX/UI', 'Performance', 'WordPress'],
    project: 'ethibit',
    roles: [
      role('Web Developer & Consultant', 'Jun 2024 — Now', [
        'Complete web solutions for Ethibit Srl, EIS Versilia and AGB Design.',
        'UI/UX optimisation, performance tuning and responsive builds.',
      ]),
    ],
  },
  {
    kind: 'EXPERIENCE',
    slug: 'hastega',
    org: 'Hastega (Demcode Srl SB)',
    initials: 'HST',
    about: lt(
      'Software house · enterprise web applications',
      'Software house · applicazioni web enterprise',
    ),
    place: 'Lucca, Italy',
    startDate: '2024-06-01',
    endDate: '2024-11-30',
    skills: ['Angular', 'Spring Boot', 'SQL'],
    project: 'enterprise-web-apps',
    roles: [
      role('Full-Stack Developer', 'Jun — Nov 2024', [
        'Built enterprise applications with Angular and Spring Boot.',
        'Optimised SQL queries and designed REST APIs in an agile team.',
      ]),
    ],
  },
  {
    kind: 'EXPERIENCE',
    slug: 'tfp-watch',
    org: 'TFP Watch',
    initials: 'TFP',
    about: lt('Luxury watch brand', 'Brand di orologi di lusso'),
    place: 'Lucca – Florence, Italy',
    startDate: '2023-09-01',
    endDate: '2026-06-30',
    skills: ['Photography', 'Content strategy'],
    roles: [
      role('Social Media Manager & Photographer', 'Sep 2023 — Jun 2026', [
        "Digital content strategy for the brand's social channels.",
        'Product photography for luxury watch campaigns.',
        'Model in the brand photo shoots.',
      ]),
    ],
  },
  {
    kind: 'EDUCATION',
    slug: 'msc-ai',
    org: 'University of Pisa',
    initials: 'UNIPI',
    about: lt("Master's degree in Computer Science", 'Laurea magistrale in Informatica'),
    place: 'Pisa, Italy',
    startDate: '2026-09-01',
    endDate: '2028-09-30',
    note: lt(
      'Artificial Intelligence curriculum. Expected Sep 2028.',
      'Curriculum Intelligenza Artificiale. Fine prevista: settembre 2028.',
    ),
    skills: ['Machine learning', 'AI'],
    roles: [
      role(
        'MSc Computer Science — AI',
        'Sep 2026 — Sep 2028',
        ['Artificial Intelligence curriculum.'],
        'Laurea magistrale in Informatica — AI',
      ),
    ],
  },
  {
    kind: 'EDUCATION',
    slug: 'bsc-computer-science',
    org: 'University of Pisa',
    initials: 'UNIPI',
    about: lt("Bachelor's degree in Computer Science", 'Laurea triennale in Informatica'),
    place: 'Pisa, Italy',
    startDate: '2023-09-01',
    endDate: '2026-10-31',
    note: lt(
      'Thesis: POESIA — an ESG-informed consensus protocol for MultiChain.',
      'Tesi: POESIA — un protocollo di consenso ESG-informed per MultiChain.',
    ),
    skills: ['C++', 'Python', 'Blockchain'],
    project: 'poesia',
    roles: [
      role(
        'BSc Computer Science',
        'Sep 2023 — Oct 2026',
        [
          'Thesis: POESIA — Proof Of ESG-Informed Authority for MultiChain (C++, Python), with Apuana SB for MyLedger.',
        ],
        'Laurea triennale in Informatica',
      ),
    ],
  },
  {
    kind: 'EDUCATION',
    slug: 'erasmus-barcelona',
    org: 'Universitat de Barcelona',
    initials: 'UB',
    about: lt('Erasmus+ exchange semester', 'Semestre di scambio Erasmus+'),
    place: 'Barcelona, Spain',
    startDate: null,
    endDate: null,
    periodLabel: '5 months',
    note: lt('Semester abroad in Barcelona, Spain.', 'Semestre all’estero a Barcellona, Spagna.'),
    skills: [],
    roles: [
      role(
        'Erasmus+ Exchange',
        '5 months',
        ['Semester abroad at the Universitat de Barcelona.'],
        'Scambio Erasmus+',
      ),
    ],
  },
  {
    kind: 'EDUCATION',
    slug: 'iti-fermi',
    org: 'I.T.I. E. Fermi, Lucca',
    initials: 'ITI',
    about: lt(
      'Technical high school · IT & Telecommunications',
      'Istituto tecnico · Informatica e Telecomunicazioni',
    ),
    place: 'Lucca, Italy',
    startDate: '2018-09-01',
    endDate: '2023-07-31',
    note: lt(
      'Network architecture, telecom protocols, computer systems.',
      'Architetture di rete, protocolli di telecomunicazione, sistemi.',
    ),
    skills: ['Networking'],
    roles: [
      role(
        'Diploma in IT & Telecommunications',
        '2018 — 2023',
        ['Network architecture, telecom protocols, computer systems.'],
        'Diploma in Informatica e Telecomunicazioni',
      ),
    ],
  },
]

export const skillGroups: { label: LText; items: string[] }[] = [
  {
    label: lt('Languages', 'Linguaggi'),
    items: ['Java', 'Python', 'C / C++', 'TypeScript', 'JavaScript', 'SQL', 'PHP'],
  },
  { label: lt('Frameworks'), items: ['Spring Boot', 'Angular', 'React', 'Flutter', 'Node.js'] },
  {
    label: lt('DevOps & tools', 'DevOps e strumenti'),
    items: ['Git', 'Docker', 'Linux', 'JIRA', 'WordPress'],
  },
  { label: lt('Networking'), items: ['TCP/IP', 'LAN / WAN', 'Network security'] },
]

export interface SeedProject {
  slug: string
  title: string
  summary: LText
  category: string
  year: number
  tags: string[]
  role: LText
  client: string | null
  stack: string[]
  links: { label: string; url: string }[]
  previewMode: 'AUTO' | 'UPLOAD' | 'NONE'
  liveUrl: string | null
  sections: { id: string; title: LText; body: LText }[]
  featured: boolean
}

export const projects: SeedProject[] = [
  {
    slug: 'poesia',
    title: 'POESIA',
    summary: lt(
      'Proof Of ESG-Informed Authority — a consensus protocol for MultiChain that weighs validators by their ESG credentials, built for supply-chain traceability.',
      'Proof Of ESG-Informed Authority — un protocollo di consenso per MultiChain che pesa i validatori in base alle credenziali ESG, pensato per la tracciabilità della filiera.',
    ),
    category: 'Blockchain',
    year: 2026,
    tags: ['BSc thesis', 'Blockchain', 'Research'],
    role: lt('Design & implementation', 'Progettazione e sviluppo'),
    client: 'Apuana SB — MyLedger',
    stack: ['C++', 'Python', 'MultiChain'],
    links: [],
    previewMode: 'NONE',
    liveUrl: null,
    sections: [
      {
        id: 'context',
        title: lt('Context', 'Contesto'),
        body: lt(
          "MyLedger is a supply-chain traceability platform by Apuana SB, running on MultiChain — a permissioned blockchain derived from Bitcoin. The goal: let a network's environmental, social and governance credentials influence who gets to validate blocks.",
        ),
      },
      {
        id: 'built',
        title: lt('What I built', 'Cosa ho fatto'),
        body: lt(
          'A fork of MultiChain with a new consensus rule set, implemented in C++, plus Python tooling to simulate and test the network.',
        ),
      },
      {
        id: 'outcome',
        title: lt('Outcome', 'Risultato'),
        body: lt(
          'Defended as my BSc thesis in Computer Science at the University of Pisa, October 2026.',
        ),
      },
    ],
    featured: true,
  },
  {
    slug: 'ethibit',
    title: 'Ethibit',
    summary: lt(
      'Company website: UX redesign, responsive build and performance tuning.',
      'Sito aziendale: redesign UX, sviluppo responsive e ottimizzazione delle prestazioni.',
    ),
    category: 'Web',
    year: 2025,
    tags: ['Freelance', 'Website'],
    role: lt('Web development & UX', 'Sviluppo web e UX'),
    client: 'Ethibit Srl',
    stack: ['WordPress', 'PHP', 'CSS'],
    links: [],
    previewMode: 'AUTO',
    liveUrl: 'https://ethibit.it',
    sections: [],
    featured: true,
  },
  {
    slug: 'eis-versilia',
    title: 'EIS Versilia',
    summary: lt(
      'Full-cycle web solution, from requirements to launch.',
      'Soluzione web completa, dai requisiti al lancio.',
    ),
    category: 'Web',
    year: 2025,
    tags: ['Freelance', 'Website'],
    role: lt('Web development', 'Sviluppo web'),
    client: 'EIS Versilia',
    stack: ['WordPress', 'PHP'],
    links: [],
    previewMode: 'AUTO',
    liveUrl: 'https://eisversilia.it',
    sections: [],
    featured: true,
  },
  {
    slug: 'jevis-internal-tools',
    title: 'JEVIS internal tools',
    summary: lt(
      'Internal web projects for JEVIS Junior Enterprise, built on WordPress with custom PHP plugins.',
      'Progetti web interni per JEVIS Junior Enterprise, su WordPress con plugin PHP personalizzati.',
    ),
    category: 'Web',
    year: 2025,
    tags: ['Junior Enterprise', 'WordPress'],
    role: lt('IT department', 'Dipartimento IT'),
    client: 'JEVIS Junior Enterprise',
    stack: ['WordPress', 'PHP'],
    links: [],
    previewMode: 'AUTO',
    liveUrl: 'https://jevis.it',
    sections: [],
    featured: false,
  },
  {
    slug: 'agb-design',
    title: 'AGB Design',
    summary: lt(
      'A clean showcase site for a design studio, optimised across devices.',
      'Un sito vetrina pulito per uno studio di design, ottimizzato su ogni dispositivo.',
    ),
    category: 'Web',
    year: 2024,
    tags: ['Freelance', 'Portfolio site'],
    role: lt('Web development', 'Sviluppo web'),
    client: 'AGB Design',
    stack: ['WordPress', 'CSS'],
    links: [],
    previewMode: 'AUTO',
    liveUrl: 'https://agbdesign.it',
    sections: [],
    featured: true,
  },
  {
    slug: 'enterprise-web-apps',
    title: 'Enterprise web apps',
    summary: lt(
      'Enterprise applications with Angular and Spring Boot, built in an agile team (under NDA).',
      'Applicazioni enterprise con Angular e Spring Boot, sviluppate in un team agile (sotto NDA).',
    ),
    category: 'Work',
    year: 2024,
    tags: ['Hastega', 'Full-stack'],
    role: lt('Full-stack developer', 'Sviluppatore full-stack'),
    client: 'Hastega (Demcode Srl SB)',
    stack: ['Angular', 'Spring Boot', 'SQL'],
    links: [],
    previewMode: 'NONE',
    liveUrl: null,
    sections: [],
    featured: false,
  },
]

export const photoCategories: LText[] = [
  lt('Product', 'Prodotto'),
  lt('Travel', 'Viaggi'),
  lt('Portrait', 'Ritratti'),
  lt('Street'),
]
