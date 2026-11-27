import type { LearningOpportunity, MicroAssessment, PublicPassport } from '../types/passport.ts';

export const HERO_IMAGE_URL = '/src/assets/images/hero_talent_studio_1795778765284.jpg';
export const AMINA_AVATAR_URL = '/src/assets/images/avatar_amina_1795778764143.jpg';
export const SAMUEL_AVATAR_URL = '/src/assets/images/avatar_samuel_1795778764835.jpg';
export const CIVIC_BRIDGE_IMAGE_URL = '/src/assets/images/project_civic_bridge_1795778766155.jpg';

export const VERIFIED_LEARNING_OPPORTUNITIES: LearningOpportunity[] = [
  {
    id: 'opp-kiron-cs',
    title: 'Computer Science & Cloud Engineering Track',
    provider: 'Kiron Open Higher Education',
    category: 'Bridging Course',
    format: 'Online · Self-Paced',
    duration: '12 Weeks',
    cost: 'Free for Refugees & Asylum Seekers',
    url: 'https://kiron.ngo/en/',
    targetSkills: ['TypeScript', 'Cloud Architecture', 'Algorithms', 'Software Engineering'],
    isVerifiedExternal: true,
    region: 'Global / EU',
    description:
      'Accredited modular university bridging program designed specifically for displaced learners and refugees.',
  },
  {
    id: 'opp-coursera-refugees',
    title: 'Google IT Support & Data Analytics Certificates',
    provider: 'Coursera for Refugees (with UNHCR)',
    category: 'Certification Pathway',
    format: 'Online · Cohort Supported',
    duration: '8–16 Weeks',
    cost: 'Sponsored Scholarship',
    url: 'https://www.coursera.org/social-impact/refugees',
    targetSkills: ['Data Analytics', 'SQL', 'Linux', 'System Administration'],
    isVerifiedExternal: true,
    region: 'Global',
    description:
      'Industry-recognized career certificates offered free through NGO and refugee resettlement partner sponsorships.',
  },
  {
    id: 'opp-enic-naric',
    title: 'ENIC-NARIC Academic & Professional Recognition Guide',
    provider: 'ENIC-NARIC Network',
    category: 'Credential Recognition',
    format: 'Official Portal & Advisory',
    duration: '4–12 Weeks Review',
    cost: 'Varies by National Center',
    url: 'https://www.enic-naric.net/',
    targetSkills: ['Degree Equivalency', 'EQF Alignment', 'Professional Licensing'],
    isVerifiedExternal: true,
    region: 'Europe & Partner Countries',
    description:
      'Official network of national information centers providing authoritative credential evaluation and recognition procedures.',
  },
  {
    id: 'opp-ilo-skills',
    title: 'ILO Skills & Lifelong Learning Digital Pathways',
    provider: 'International Labour Organization (ILO)',
    category: 'Employment Support',
    format: 'Online Resources & National Referrals',
    duration: 'Flexible',
    cost: 'Free Public Access',
    url: 'https://www.ilo.org/topics/skills-and-lifelong-learning',
    targetSkills: ['Recognition of Prior Learning', 'Workplace Readiness', 'TVET'],
    isVerifiedExternal: true,
    region: 'International',
    description:
      'Guidance on Recognition of Prior Learning (RPL), competency standards, and national vocational referral frameworks.',
  },
  {
    id: 'opp-unesco-uqp',
    title: 'UNESCO Qualifications Passport for Refugees',
    provider: 'UNESCO',
    category: 'Credential Recognition',
    format: 'Structured Assessment Interview',
    duration: '2–6 Weeks',
    cost: 'Free for Eligible Displaced Persons',
    url: 'https://www.unesco.org/en/higher-education/qualifications-passport',
    targetSkills: ['Missing Document Reconstruction', 'Academic Equivalency'],
    isVerifiedExternal: true,
    region: 'Global',
    description:
      'Standardized assessment methodology helping refugees whose academic documentation is incomplete or inaccessible.',
  },
  {
    id: 'opp-freecodecamp',
    title: 'Full-Stack Web & Relational Database Curriculum',
    provider: 'freeCodeCamp',
    category: 'Technical Upskilling',
    format: 'Online · Project-Based',
    duration: '10–20 Weeks',
    cost: 'Free & Open Source',
    url: 'https://www.freecodecamp.org/',
    targetSkills: ['JavaScript', 'React', 'PostgreSQL', 'REST APIs', 'Testing'],
    isVerifiedExternal: true,
    region: 'Global',
    description:
      'Hands-on coding certifications featuring verifiable project portfolios and automated test suites.',
  },
];

export const MICRO_ASSESSMENTS: MicroAssessment[] = [
  {
    id: 'assess-fullstack-api',
    title: 'Full-Stack Web & REST API Architecture',
    category: 'Technical',
    skillArea: 'TypeScript & Backend APIs',
    difficulty: 'intermediate',
    durationMinutes: 15,
    description:
      'Evaluates practical judgment on authentication boundaries, parameterized queries, HTTP status semantics, and frontend state synchronization.',
    isPublic: true,
    questions: [
      {
        id: 'q1',
        prompt:
          'When exposing an AI analysis endpoint that uses a private API key, where should the SDK call execute?',
        options: [
          'Directly inside the React browser bundle using an environment variable',
          'Inside a server-side API route after verifying the user session token',
          'Inside a public client-side Web Worker',
          'In localStorage before sending the prompt',
        ],
        correctIndex: 1,
      },
      {
        id: 'q2',
        prompt:
          'Which HTTP status code best indicates that a request is missing valid authentication credentials?',
        options: ['200 OK', '401 Unauthorized', '404 Not Found', '502 Bad Gateway'],
        correctIndex: 1,
      },
      {
        id: 'q3',
        prompt:
          'What is the primary security safeguard when accepting user-submitted GitHub repository URLs on a backend server?',
        options: [
          'Allowing any internal IP address if HTTPS is used',
          'Validating the hostname strictly against github.com and parsing owner/repo segments',
          'Concatenating the raw URL into a shell curl command',
          'Disabling CORS checks globally',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'assess-data-modeling',
    title: 'Database Modeling & Privacy Access Controls',
    category: 'Technical',
    skillArea: 'Database Architecture & Security',
    difficulty: 'intermediate',
    durationMinutes: 12,
    description:
      'Tests understanding of PII isolation, split public/private records, immutable audit timestamps, and role-based access enforcement.',
    isPublic: true,
    questions: [
      {
        id: 'q1',
        prompt:
          'How should private candidate contact data (email, phone) be stored when public portfolio sharing is supported?',
        options: [
          'In the same publicly readable document, hidden only with CSS on the frontend',
          'Isolated in a private owner/admin-only collection, copying only consented fields to a public snapshot',
          'Encoded in Base64 inside URL query parameters',
          'Shared across all authenticated users by default',
        ],
        correctIndex: 1,
      },
      {
        id: 'q2',
        prompt:
          'Why should users be prevented from writing their own role field (e.g. role: "admin") during signup?',
        options: [
          'To reduce database storage size by 4 bytes',
          'To prevent privilege escalation where any user grants themselves assessor or admin authority',
          'Because JSON does not support string enums',
          'To speed up CSS rendering',
        ],
        correctIndex: 1,
      },
      {
        id: 'q3',
        prompt: 'Which timestamp source ensures tamper-resistant creation and audit records?',
        options: [
          'Browser Date.now() submitted in the JSON body',
          'Server-evaluated request timestamps',
          'A user-editable text input',
          'Local timezone offset strings',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'assess-cloud-devops',
    title: 'Git Workflows, CI/CD & Cloud Reliability',
    category: 'Technical',
    skillArea: 'GitHub & Deployment',
    difficulty: 'foundational',
    durationMinutes: 10,
    description:
      'Measures practical familiarity with repository documentation, dependency hygiene, environment variables, and reproducible builds.',
    isPublic: true,
    questions: [
      {
        id: 'q1',
        prompt:
          'Why does a well-structured README.md improve both employer evaluation and AI-assisted project reviews?',
        options: [
          'It automatically compiles TypeScript into machine code',
          'It documents the problem solved, architecture choices, setup instructions, and real scope',
          'It hides missing test coverage from assessors',
          'It replaces the need for source code',
        ],
        correctIndex: 1,
      },
      {
        id: 'q2',
        prompt: 'Where should production API credentials be documented vs stored?',
        options: [
          'Committed directly in README.md and .env',
          'Placeholder names documented in .env.example while actual secrets stay in platform secret managers',
          'Hardcoded in src/App.tsx for faster builds',
          'Stored inside public GitHub issues',
        ],
        correctIndex: 1,
      },
    ],
  },
  {
    id: 'assess-workplace-collab',
    title: 'Cross-Cultural Engineering & Technical Communication',
    category: 'Professional',
    skillArea: 'Stakeholder & Team Collaboration',
    difficulty: 'foundational',
    durationMinutes: 10,
    description:
      'Assesses structured problem framing, requirements clarification, and evidence-backed project reporting in international teams.',
    isPublic: true,
    questions: [
      {
        id: 'q1',
        prompt:
          'When presenting an overseas academic degree whose documentation is partially unavailable, what is the most effective approach?',
        options: [
          'Omit the degree entirely from your portfolio',
          'Record exact institution, dates, and coursework alongside supporting syllabi or UNESCO/ENIC-NARIC pathway notes',
          'Claim an unverified local equivalency title',
          'Upload unrelated certificates',
        ],
        correctIndex: 1,
      },
      {
        id: 'q2',
        prompt:
          'When describing a collaborative software project on a skills passport, what should "Personal Contributions" highlight?',
        options: [
          'Only the team name and total lines of code',
          'Specific modules, architectural decisions, tests, and deliverables you personally owned',
          'Every library installed in package.json',
          'Generic statements without measurable outcomes',
        ],
        correctIndex: 1,
      },
    ],
  },
];

export const SKILLS_TAXONOMY = [
  { id: 'sk-ts', name: 'TypeScript', category: 'technical', description: 'Strongly typed JavaScript engineering', isPublic: true },
  { id: 'sk-react', name: 'React & Modern Frontend', category: 'technical', description: 'Component architecture and accessible UI', isPublic: true },
  { id: 'sk-python', name: 'Python & FastAPI', category: 'technical', description: 'Backend APIs and data processing', isPublic: true },
  { id: 'sk-pg', name: 'PostgreSQL & Data Modeling', category: 'technical', description: 'Relational schema design and querying', isPublic: true },
  { id: 'sk-cloud', name: 'Cloud Architecture & Docker', category: 'technical', description: 'Containerized deployment and observability', isPublic: true },
  { id: 'sk-cyber', name: 'Application Security & RBAC', category: 'technical', description: 'Auth boundaries, input validation, OWASP', isPublic: true },
  { id: 'sk-pm', name: 'Technical Project Management', category: 'professional', description: 'Agile planning and stakeholder alignment', isPublic: true },
  { id: 'sk-comm', name: 'Cross-Cultural Communication', category: 'professional', description: 'International distributed team collaboration', isPublic: true },
  { id: 'sk-rpl', name: 'Systems Analysis & Documentation', category: 'domain', description: 'Architectural specs and compliance reporting', isPublic: true },
];

export const DEMO_PASSPORTS: PublicPassport[] = [
  {
    userId: 'demo-amina-01',
    slug: 'amina-al-mansoor-demo',
    shareEnabled: true,
    isDemo: true,
    fullName: 'Amina Al-Mansoor',
    photoUrl: AMINA_AVATAR_URL,
    country: 'Syria (Relocated to Germany)',
    location: 'Berlin, Germany',
    headline: 'Full-Stack Civic Systems Engineer & Structural Informatics Specialist',
    bio: 'Software engineer with 5+ years of experience building resilient municipal logistics and bilingual public service web applications. Seeking full-stack TypeScript or Python engineering roles in Europe.',
    aiSummary:
      'DEMONSTRATION SUMMARY: Portfolio combines verified university civil informatics training with a production civic-logistics repository, demonstrating TypeScript, React, REST API integration, and geospatial data visualization.',
    contactEmail: 'amina.demo@aiskillpassport.org',
    languages: [
      { id: 'l1', language: 'Arabic', proficiency: 'Native / Bilingual' },
      { id: 'l2', language: 'English', proficiency: 'Professional' },
      { id: 'l3', language: 'German', proficiency: 'Conversational' },
    ],
    education: [
      {
        id: 'e1',
        institution: 'University of Damascus',
        degree: 'B.Sc. in Information Engineering',
        field: 'Software Systems & Databases',
        country: 'Syria',
        startYear: '2016',
        endYear: '2020',
      },
    ],
    experience: [
      {
        id: 'ex1',
        role: 'Junior Systems Developer',
        organization: 'MedTech Relief Operations',
        location: 'Amman / Remote',
        startDate: '2021-03',
        endDate: '2024-06',
        summary:
          'Built offline-first supply inventory workflows and reduced clinic reporting latency by 42% across 14 regional hubs.',
      },
    ],
    skills: [
      {
        name: 'TypeScript & React',
        category: 'technical',
        proficiency: 'advanced',
        assessmentStatus: 'verified',
        verificationSource: 'assessor_verified',
      },
      {
        name: 'REST API Design & Node/Python',
        category: 'technical',
        proficiency: 'advanced',
        assessmentStatus: 'verified',
        verificationSource: 'assessor_verified',
      },
      {
        name: 'PostgreSQL Schema Design',
        category: 'technical',
        proficiency: 'intermediate',
        assessmentStatus: 'ai_assessed',
        verificationSource: 'ai_assisted',
      },
      {
        name: 'Technical Documentation (EN/AR)',
        category: 'professional',
        proficiency: 'advanced',
        assessmentStatus: 'verified',
        verificationSource: 'assessor_verified',
      },
    ],
    qualifications: [
      {
        title: 'Bachelor of Science in Information Engineering',
        institution: 'University of Damascus',
        country: 'Syria',
        level: 'EQF Level 6 / Bachelor Equivalent (Pending Official Anabin Review)',
        completionDate: '2020-07',
        reviewStatus: 'verified',
      },
    ],
    featuredProject: {
      title: 'CivicBridge Resource Allocation & Clinic Logistics Platform',
      description:
        'Open-source municipal logistics platform coordinating medical supply routing and multilingual community aid intake with offline queue synchronization.',
      technologies: ['TypeScript', 'React', 'PostgreSQL', 'REST APIs', 'Tailwind CSS'],
      githubUrl: 'https://github.com/vercel/next.js',
      liveDemoUrl: 'https://civicbridge-demo.example.org',
      screenshotUrl: CIVIC_BRIDGE_IMAGE_URL,
      reviewStatus: 'verified',
    },
    assessmentStats: {
      completedCount: 3,
      verifiedSkillsCount: 3,
      aiAssessedSkillsCount: 1,
    },
  },
  {
    userId: 'demo-samuel-02',
    slug: 'samuel-ochieng-demo',
    shareEnabled: true,
    isDemo: true,
    fullName: 'Samuel Ochieng',
    photoUrl: SAMUEL_AVATAR_URL,
    country: 'South Sudan (Relocated to Kenya)',
    location: 'Nairobi, Kenya',
    headline: 'Cloud Infrastructure & Data Pipeline Engineer',
    bio: 'Cloud systems specialist focused on containerized microservices, automated monitoring, and accessible regional telemetry platforms for NGOs and fintech teams.',
    aiSummary:
      'DEMONSTRATION SUMMARY: Demonstrates practical cloud automation and SQL optimization supported by completed micro-assessments and verified vocational coursework.',
    contactEmail: 'samuel.demo@aiskillpassport.org',
    languages: [
      { id: 'l1', language: 'English', proficiency: 'Native / Bilingual' },
      { id: 'l2', language: 'Swahili', proficiency: 'Professional' },
    ],
    education: [
      {
        id: 'e1',
        institution: 'Jomo Kenyatta University of Agriculture and Technology',
        degree: 'Diploma in Cloud & Network Engineering',
        field: 'Distributed Systems',
        country: 'Kenya',
        startYear: '2019',
        endYear: '2022',
      },
    ],
    experience: [
      {
        id: 'ex1',
        role: 'Systems Operations Associate',
        organization: 'East Africa Civic Data Hub',
        location: 'Nairobi, Kenya',
        startDate: '2022-08',
        endDate: 'Present',
        summary:
          'Maintained automated ETL pipelines and PostgreSQL reporting replicas supporting 80,000 monthly community health queries.',
      },
    ],
    skills: [
      {
        name: 'PostgreSQL & Data Pipelines',
        category: 'technical',
        proficiency: 'advanced',
        assessmentStatus: 'verified',
        verificationSource: 'assessor_verified',
      },
      {
        name: 'Docker & Linux Administration',
        category: 'technical',
        proficiency: 'advanced',
        assessmentStatus: 'ai_assessed',
        verificationSource: 'ai_assisted',
      },
      {
        name: 'Python FastAPI Services',
        category: 'technical',
        proficiency: 'intermediate',
        assessmentStatus: 'ai_assessed',
        verificationSource: 'ai_assisted',
      },
    ],
    qualifications: [
      {
        title: 'Higher Diploma in Cloud & Network Engineering',
        institution: 'JKUAT Continuing Education',
        country: 'Kenya',
        level: 'TVET Level 5 / Higher Diploma',
        completionDate: '2022-11',
        reviewStatus: 'under_review',
      },
    ],
    featuredProject: {
      title: 'OpenTelemetry Edge Monitor for Rural Connectivity',
      description:
        'Lightweight telemetry collector and dashboard tracking uptime, packet loss, and solar battery reserves across community learning hubs.',
      technologies: ['Python', 'FastAPI', 'PostgreSQL', 'Docker'],
      githubUrl: 'https://github.com/fastapi/fastapi',
      reviewStatus: 'submitted',
    },
    assessmentStats: {
      completedCount: 2,
      verifiedSkillsCount: 1,
      aiAssessedSkillsCount: 2,
    },
  },
];
