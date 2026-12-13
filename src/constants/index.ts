import { ExperienceItem, ProjectDefinition, Skill } from '@/types';

export const PROJECTS: ProjectDefinition[] = [
  {
    id: 1,
    slug: 'portfolio',
    r2Prefix: 'projects/portfolio/',
    title: {
      es: 'Portfolio Profesional',
      en: 'Professional Portfolio',
    },
    description: {
      es: 'Portfolio profesional de alto rendimiento desarrollado con Next.js 16 Turbopack, React 19, TypeScript y Tailwind CSS.',
      en: 'High-performance professional portfolio built with Next.js 16 Turbopack, React 19, TypeScript, and Tailwind CSS.',
    },
    category: 'fullstack',
    technologies: [
      { name: 'Next.js', icon: 'nextjs.svg', color: '#ffffff' },
      { name: 'TypeScript', icon: 'typescript.svg', color: '#007ACC' },
      { name: 'Tailwind', icon: 'tailwind.svg', color: '#38B2AC' },
      { name: 'Framer Motion', icon: 'framer.svg', color: '#FF0080' },
    ],
    github: 'https://github.com/TuMyXx93/portfolio',
    demo: 'https://portfolio-eta-orpin-11.vercel.app/',
    featured: true,
    architectureDetails: {
      es: 'Arquitectura Next.js App Router con documentación estructurada bajo Diátaxis, carga dinámica de evidencias desde Cloudflare R2 con ISR, bundle optimizado con pnpm 11, pipeline de CI/CD automatizado en GitHub Actions y despliegue en Vercel.',
      en: 'Next.js App Router architecture with Diátaxis documentation, dynamic Cloudflare R2 media loading with ISR, optimized bundle with pnpm 11, automated GitHub Actions CI/CD pipeline, and Vercel deployment.',
    },
  },
  {
    id: 2,
    slug: 'tsatso-musik',
    r2Prefix: 'projects/tsatso-musik/',
    title: {
      es: 'Tsatsɵ Musik',
      en: 'Tsatsɵ Musik',
    },
    description: {
      es: 'Aplicación móvil educativa e interactiva desarrollada con Flutter para la enseñanza y revitalización lingüística del idioma Namtrik (Pueblo Misak). Incluye 6 módulos de aprendizaje lúdico, pronunciación con audios nativos y diccionario bilingüe.',
      en: 'Interactive educational mobile application built with Flutter for teaching and revitalizing the Namtrik language (Misak People). Includes 6 playful learning modules, native audio pronunciation, and a bilingual dictionary.',
    },
    category: 'mobile',
    technologies: [
      { name: 'Flutter 3', icon: 'flutter.svg', color: '#02569B' },
      { name: 'Dart', icon: 'dart.svg', color: '#0175C2' },
      { name: 'Hive NoSQL DB', icon: 'hive.svg', color: '#FFA000' },
      { name: 'GetIt / Provider', icon: 'getit.svg', color: '#13B9FD' },
      { name: 'AudioPlayers', icon: 'audio.svg', color: '#FF5722' },
    ],
    github: 'https://github.com/TuMyXx93/tsatso_musik',
    featured: true,
    architectureDetails: {
      es: 'Desarrollo pedagógico y cultural para el Cabildo Indígena del Resguardo de Guambía (Pueblo Misak). Arquitectura limpia en Flutter modularizada en 6 actividades pedagógicas. Motor de almacenamiento persistente con base de datos NoSQL Hive (hive_flutter), inyección de dependencias con GetIt (Service Locator), gestión de estado con Provider y reproducción nativa de audios en Namtrik.',
      en: 'Pedagogical and cultural software for the Indigenous Council of Guambía (Misak People). Clean Flutter architecture modularized across 6 learning activities, persistent storage powered by Hive NoSQL (hive_flutter), GetIt service-locator dependency injection, Provider state management, and native Namtrik audio playback.',
    },
  },
  {
    id: 3,
    slug: 'misak-dictionary',
    r2Prefix: 'projects/misak-dictionary/',
    title: {
      es: 'Wamtɵrmarɵpik — Diccionario Cultural Misak',
      en: 'Wamtɵrmarɵpik — Misak Cultural Dictionary',
    },
    description: {
      es: 'Plataforma web progresiva (PWA) bilingüe Namtrik–Castellano dedicada a la preservación lingüística y la navegación semántica del patrimonio léxico y audiovisual del Pueblo Indígena Misak (Resguardo de Guambia, Cauca, Colombia). Incluye exploración taxonómica por 6 campos semánticos culturales, búsqueda global híbrida bilingüe, fichas léxicas ilustradas con audio, panel editorial con tema claro/oscuro y diseño responsive móvil.',
      en: 'Bilingual Namtrik–Spanish Progressive Web App (PWA) dedicated to linguistic preservation and semantic exploration of the lexical and audiovisual heritage of the Misak Indigenous People (Guambia, Cauca, Colombia). Features taxonomic navigation across 6 cultural semantic fields, hybrid bilingual global search, illustrated lexical entries with audio, an editorial admin dashboard with light/dark themes, and a mobile-first responsive experience.',
    },
    category: 'fullstack',
    technologies: [
      { name: 'React 19 PWA', icon: 'react.svg', color: '#61DAFB' },
      { name: 'TypeScript 5.9', icon: 'typescript.svg', color: '#007ACC' },
      { name: 'Tailwind CSS 4', icon: 'tailwind.svg', color: '#38B2AC' },
      { name: 'Vite 8', icon: 'vite.svg', color: '#646CFF' },
      { name: 'Fastify 5', icon: 'fastify.svg', color: '#009688' },
      { name: 'Prisma / PostgreSQL 18', icon: 'prisma.svg', color: '#2D3748' },
      { name: 'Biome CI', icon: 'biome.svg', color: '#60A5FA' },
    ],
    github: 'https://github.com/TuMyXx93/misak-dictionary-docs',
    demo: 'https://misak-dictionary.pages.dev',
    featured: true,
    architectureDetails: {
      es: 'Plataforma desacoplada bajo Clean Architecture y Spec-Driven Development: cliente PWA en React 19, Vite 8, TypeScript 5.9 y Tailwind CSS 4 con tipografía Andika autoalojada para caracteres propios del Namtrik (ɵ/Ɵ), visor multimedia nativo accesible y panel editorial RBAC con temas claro, oscuro y sistema; API en Fastify 5, Prisma 7 y PostgreSQL 18 (pgvector) estructurada en modelo léxico Sentido + Formas sobre 6 campos semánticos culturales. Validada con Biome CI y accesibilidad WCAG 2.2 AA.',
      en: 'Decoupled platform built with Clean Architecture and Spec-Driven Development: React 19, Vite 8, TypeScript 5.9, and Tailwind CSS 4 PWA frontend featuring self-hosted Andika typography for Namtrik glyphs (ɵ/Ɵ), accessible native media lightbox, and an RBAC editorial dashboard with light/dark/system themes; Fastify 5, Prisma 7, and PostgreSQL 18 (pgvector) API implementing a Sense + Forms lexical model across 6 cultural semantic fields. Verified with Biome CI and WCAG 2.2 AA compliance.',
    },
  },
  {
    id: 4,
    slug: 'tumisuite',
    r2Prefix: 'projects/tumisuite/',
    title: {
      es: 'TumiSuite ERP & POS',
      en: 'TumiSuite ERP & POS',
    },
    description: {
      es: 'Plataforma integral de gestión empresarial ERP y Punto de Venta (POS) desarrollada en arquitectura Monorepo de alto rendimiento (Fastify, React 19, Tailwind v4, Prisma ORM, Redis y BullMQ).',
      en: 'Comprehensive ERP and Point-of-Sale (POS) business management platform built on a high-performance Monorepo architecture (Fastify, React 19, Tailwind v4, Prisma ORM, Redis, and BullMQ).',
    },
    category: 'fullstack',
    technologies: [
      { name: 'Fastify API', icon: 'fastify.svg', color: '#009688' },
      { name: 'React 19', icon: 'react.svg', color: '#61DAFB' },
      { name: 'TypeScript', icon: 'typescript.svg', color: '#007ACC' },
      { name: 'Prisma / Postgres', icon: 'prisma.svg', color: '#2D3748' },
      { name: 'Redis / BullMQ', icon: 'redis.svg', color: '#DC382D' },
      { name: 'Tailwind v4', icon: 'tailwind.svg', color: '#38B2AC' },
    ],
    github: 'https://github.com/TuMyXx93/tumisuite-docs',
    featured: true,
    architectureDetails: {
      es: 'Arquitectura Monorepo enterprise gestionada con Turborepo y pnpm workspaces. Backend en Fastify con Prisma ORM (PostgreSQL), colas de procesamiento asíncrono con Redis + BullMQ y validación estricta Zod. Frontend en React 19 + Vite + Tailwind CSS v4 + TanStack Query. Cobertura de pruebas con Vitest y Playwright E2E, auditado con Biome CI.',
      en: 'Enterprise Monorepo architecture managed with Turborepo and pnpm workspaces. Fastify backend with Prisma ORM (PostgreSQL), asynchronous job queues powered by Redis + BullMQ, and strict Zod validation. React 19 + Vite + Tailwind CSS v4 + TanStack Query frontend, verified with Vitest, Playwright E2E, and Biome CI.',
    },
  },
];

export const SKILLS: Skill[] = [
  // Lenguajes & Core
  {
    name: 'TypeScript',
    icon: 'typescript.svg',
    category: 'languages',
    badge: 'v5.9',
  },
  {
    name: 'JavaScript (ESNext)',
    icon: 'javascript.svg',
    category: 'languages',
  },
  {
    name: 'Python',
    icon: 'python.svg',
    category: 'languages',
    badge: 'Misión TIC',
  },
  { name: 'Dart', icon: 'dart.svg', category: 'languages' },
  { name: 'HTML5 / CSS3', icon: 'html5.svg', category: 'languages' },

  // Frameworks & Libs
  {
    name: 'React 19',
    icon: 'react.svg',
    category: 'frameworks',
    badge: 'Frontend',
  },
  {
    name: 'Next.js 16',
    icon: 'nextjs.svg',
    category: 'frameworks',
    badge: 'App Router',
  },
  {
    name: 'Fastify API',
    icon: 'fastify.svg',
    category: 'frameworks',
    badge: 'Backend',
  },
  {
    name: 'Flutter 3',
    icon: 'flutter.svg',
    category: 'frameworks',
    badge: 'Mobile',
  },
  { name: 'Tailwind CSS v4', icon: 'tailwind.svg', category: 'frameworks' },
  { name: 'Vite', icon: 'vite.svg', category: 'frameworks' },
  { name: 'Framer Motion', icon: 'framer.svg', category: 'frameworks' },

  // Bases de Datos & ORM
  { name: 'PostgreSQL', icon: 'postgresql.svg', category: 'databases' },
  { name: 'Prisma ORM', icon: 'prisma.svg', category: 'databases' },
  {
    name: 'Redis / BullMQ',
    icon: 'redis.svg',
    category: 'databases',
    badge: 'Queues',
  },
  {
    name: 'Hive NoSQL',
    icon: 'hive.svg',
    category: 'databases',
    badge: 'Flutter',
  },

  // IA, Agentes & Herramientas
  {
    name: 'Agentes & CLIs de IA',
    icon: 'ai.svg',
    category: 'ai_tools',
    badge: 'Orquestación',
  },
  {
    name: 'LLMs & Prompt Eng.',
    icon: 'brain.svg',
    category: 'ai_tools',
    badge: 'IA Avanzada',
  },
  {
    name: 'Turborepo / pnpm',
    icon: 'turborepo.svg',
    category: 'ai_tools',
    badge: 'Monorepos',
  },
  { name: 'Git & GitHub Actions', icon: 'git.svg', category: 'ai_tools' },
  {
    name: 'Biome CI',
    icon: 'biome.svg',
    category: 'ai_tools',
    badge: 'Linter/Format',
  },
  {
    name: 'Vitest / Playwright',
    icon: 'test.svg',
    category: 'ai_tools',
    badge: 'QA Testing',
  },
  { name: 'Cloudflare R2 CDN', icon: 'cloudflare.svg', category: 'ai_tools' },
];

export const NAVIGATION_LINKS = [
  { title: 'Inicio', href: '#home' },
  { title: 'Sobre Mí', href: '#about' },
  { title: 'Experiencia', href: '#experience' },
  { title: 'Habilidades', href: '#skills' },
  { title: 'Proyectos', href: '#projects' },
  { title: 'Contacto', href: '#contact' },
];

export const EXPERIENCE_ITEMS: ExperienceItem[] = [
  {
    date: {
      es: '2026 - Presente',
      en: '2026 - Present',
    },
    title: {
      es: 'Desarrollador Lead & Arquitecto de Software',
      en: 'Lead Developer & Software Architect',
    },
    company: {
      es: 'TumiSuite ERP & POS System',
      en: 'TumiSuite ERP & POS System',
    },
    description: {
      es: 'Diseño y desarrollo de plataforma integral de gestión empresarial ERP y Punto de Venta (POS) en arquitectura Monorepo enterprise (Fastify, React 19, Tailwind v4, Prisma ORM, Redis y BullMQ).',
      en: 'Design and development of a comprehensive ERP and Point-of-Sale (POS) business management platform built on an enterprise Monorepo architecture (Fastify, React 19, Tailwind v4, Prisma ORM, Redis, and BullMQ).',
    },
    technologies: [
      'Fastify',
      'React 19',
      'TypeScript',
      'Prisma',
      'Redis',
      'Tailwind v4',
    ],
  },
  {
    date: {
      es: '2025 - Presente',
      en: '2025 - Present',
    },
    title: {
      es: 'Desarrollador Full Stack PWA',
      en: 'Full Stack PWA Developer',
    },
    company: {
      es: 'Diccionario Cultural Misak',
      en: 'Misak Cultural Dictionary',
    },
    description: {
      es: 'Diseño y desarrollo de Wamtɵrmarɵpik, plataforma web progresiva (PWA) bilingüe Namtrik–Castellano para la preservación lingüística del Pueblo Misak. Arquitectura desacoplada bajo Clean Architecture y SDD con React 19, Tailwind CSS 4, API en Fastify, Prisma y PostgreSQL (pgvector), panel editorial RBAC y accesibilidad WCAG 2.2 AA.',
      en: 'Design and development of Wamtɵrmarɵpik, a bilingual Namtrik–Spanish Progressive Web App (PWA) for the linguistic preservation of the Misak People. Decoupled Clean Architecture and SDD platform built with React 19, Tailwind CSS 4, Fastify, Prisma, and PostgreSQL (pgvector) API, RBAC editorial dashboard, and WCAG 2.2 AA accessibility.',
    },
    technologies: [
      'React 19',
      'TypeScript',
      'Tailwind CSS 4',
      'Fastify',
      'Prisma',
      'PostgreSQL',
    ],
  },
  {
    date: {
      es: '2024 - 2025',
      en: '2024 - 2025',
    },
    title: {
      es: 'Desarrollador Móvil',
      en: 'Mobile Developer',
    },
    company: {
      es: 'Tsatsɵ Musik App',
      en: 'Tsatsɵ Musik App',
    },
    description: {
      es: 'Creación de aplicación móvil educativa e interactiva en Flutter para la enseñanza y revitalización del idioma Namtrik (Pueblo Misak). Implementación de 6 módulos pedagógicos, motor de audio nativo y almacenamiento NoSQL persistente.',
      en: 'Development of an interactive educational mobile app in Flutter for teaching and revitalizing the Namtrik language (Misak People). Implemented 6 learning modules, native audio playback, and persistent Hive NoSQL storage.',
    },
    technologies: [
      'Flutter 3',
      'Dart',
      'Hive NoSQL',
      'GetIt',
      'Provider',
      'AudioPlayers',
    ],
  },
  {
    date: {
      es: '2023 - Presente',
      en: '2023 - Present',
    },
    title: {
      es: 'Desarrollador Full Stack & Creador del Portfolio',
      en: 'Full Stack Developer & Portfolio Creator',
    },
    company: {
      es: 'Portfolio Enterprise',
      en: 'Portfolio Enterprise',
    },
    description: {
      es: 'Ingeniería, evolución continua y optimización de rendimiento de portfolio web enterprise de alto impacto, implementado con Next.js 16 App Router, TypeScript, Tailwind CSS y almacenamiento CDN en Cloudflare R2.',
      en: 'Engineering, continuous evolution, and performance optimization of a high-impact enterprise web portfolio built with Next.js 16 App Router, TypeScript, Tailwind CSS, and Cloudflare R2 CDN storage.',
    },
    technologies: [
      'Next.js 16',
      'TypeScript',
      'React 19',
      'Tailwind CSS',
      'Framer Motion',
      'Cloudflare R2',
    ],
  },
];

export const SOCIAL_LINKS = [
  {
    id: 'github',
    label: 'GitHub',
    href: 'https://github.com/TuMyXx93',
    ariaLabel: 'Visitar perfil de GitHub de TumiDev',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/wilson-tumi/',
    ariaLabel: 'Visitar perfil de LinkedIn de TumiDev',
  },
  {
    id: 'twitter',
    label: 'X (Twitter)',
    href: 'https://x.com/Tumix19',
    ariaLabel: 'Visitar perfil de X de TumiDev',
  },
  {
    id: 'email',
    label: 'Correo',
    href: 'mailto:tumyxx2@gmail.com',
    ariaLabel: 'Enviar correo electrónico a TumiDev',
  },
];

export const PROFILE_IMAGES = [
  'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/profile/profile1.png',
  'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/profile/profile2.png',
  'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/profile/profile3.png',
  'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/profile/profile4.png',
  'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/profile/profile5.png',
  'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/profile/profile6.png',
  'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/profile/profile7.png',
  'https://pub-cf08710fb7df426c96d811575acc39c4.r2.dev/profile/profile8.png',
];
