import resumeIqImage from '../assets/projects/resumeiq.jpeg'
import { projects, type ProjectGroup, type ProjectRecord } from './projects'

export type CaseStudyMetric = {
  label: string
  value: string
  detail: string
  /**
   * `self-reported` marks a measured figure that comes from the developer's
   * own work and has not been independently verified; the page labels it as
   * such. `scope` (the default) is a description of what was delivered.
   */
  basis?: 'self-reported' | 'scope'
  /** How the figure was obtained. Shown under self-reported metrics. */
  method?: string
}

export type CaseStudySection = {
  title: string
  items: string[]
}

/** One row of the simplified architecture diagram, top (clients) to bottom (data). */
export type CaseStudyDiagramLayer = {
  layer: string
  nodes: { name: string; detail: string }[]
}

export type CaseStudy = {
  slug: string
  title: string
  role: string
  duration?: string
  /** One-line outcome: the first thing a reader sees under the title. */
  summary: string
  /** What Sourav personally owned. Falls back to `attribution` when absent. */
  ownership?: string
  tldr: {
    problem: string
    built: string
    result: string
  }
  problem: string[]
  constraints?: string[]
  diagram?: CaseStudyDiagramLayer[]
  architecture: CaseStudySection[]
  impactMetrics: CaseStudyMetric[]
  keyDecisions: string[]
  learnings: string[]
  tech: string[]
  github?: string
  demo?: string
  image: string
  group?: ProjectGroup
  /** Shown for closed-source work to explain what is (and is not) published. */
  confidentiality?: string
  attribution?: string
  /** Only questions whose answers add information not already on the page. */
  questions?: { question: string; answer: string }[]
  /**
   * True for hand-written studies, false for those derived from projects.ts.
   * Only long-form studies carry the "About the developer" bio: on a short
   * derived page that fixed paragraph was about a third of the text, which
   * made every derived page read as a partial duplicate of every other.
   */
  longForm?: boolean
}

const CLOSED_SOURCE_NOTE =
  'Closed-source work: source code, credentials, internal dashboards, and customer data are not published.'

/**
 * Hand-written studies. Title and tech are not written here: like role, they
 * come from the project record, so a case-study page always uses the same
 * name and stack as the card that links to it.
 */
const detailedCaseStudies: Omit<CaseStudy, 'title' | 'tech'>[] = [
  {
    slug: 'tejviral',
    role: 'Full Stack Developer at Oneisok Digital Solution',
    duration: '2026 – present',
    summary:
      'Built a full-stack local-business platform for discovery, marketing automation, storefronts, and online commerce on Next.js and PostgreSQL 17, running in production on AWS.',
    ownership:
      'Built the full platform at Oneisok Digital Solution: the web application, APIs, 97-table PostgreSQL data layer, messaging workers, and AWS production deployment.',
    tldr: {
      problem:
        'Local businesses needed one platform to get discovered, reach nearby customers, run marketing campaigns, and sell online.',
      built:
        'Customer, vendor, partner, and admin workspaces with business search, campaign automation, Mb24h storefronts, and online shopping on Next.js 16, Express 5, and Supabase PostgreSQL.',
      result:
        'The platform runs in production on AWS, with four role-based workspaces and SMS, email, and WhatsApp campaigns live.',
    },
    problem: [
      'Local businesses needed one place to get discovered, reach nearby customers, market their services, and sell online.',
      'The platform serves four audiences - customers, vendors, partners, and admins - each needing its own tools.',
    ],
    constraints: [
      'Four roles share one platform, so every API and table needs role-aware access control.',
      'The same API serves both the web app and the TejViral mobile app.',
      'Background messaging workers (SMS, email, WhatsApp) had to run safely alongside production data.',
    ],
    diagram: [
      {
        layer: 'Clients',
        nodes: [
          { name: 'Web app', detail: 'Next.js 16 · React 19 · TypeScript' },
          { name: 'Mobile app', detail: 'Served by the same API' },
        ],
      },
      {
        layer: 'API',
        nodes: [
          { name: 'Express 5 API', detail: 'Zod validation · Kysely queries · role-checked admin routes' },
          { name: 'Messaging workers', detail: 'SMS, email, WhatsApp Cloud API' },
        ],
      },
      {
        layer: 'Data',
        nodes: [{ name: 'Supabase PostgreSQL 17', detail: 'Row Level Security on public tables' }],
      },
      {
        layer: 'Infrastructure',
        nodes: [{ name: 'AWS EC2', detail: 'Nginx · PM2 · GitHub Actions releases' }],
      },
    ],
    architecture: [
      {
        title: 'Product surfaces',
        items: [
          'Business discovery with category and subcategory browsing, PIN-code and radius search, and Daily Needs suggestions informed by local searches.',
          'Separate customer, vendor, partner, and admin workspaces, including partner territories.',
          'SMS, email, and WhatsApp campaign workflows with provider gateways, contact lists, reusable templates, QR-linked WhatsApp devices, and reporting.',
          'Mb24h hosted vCards and WhatsApp stores with themes, NFC cards, referrals, and AI-assisted card tools; a shop with cart, coupons, shipping, Razorpay payments, and vendor commissions.',
        ],
      },
      {
        title: 'Security',
        items: [
          'HTTP-only session cookies and Origin-based CSRF protection.',
          'Role-checked admin APIs, with PostgreSQL Row Level Security on public tables as a database-level backstop.',
        ],
      },
      {
        title: 'Data and operations',
        items: [
          'Built the 97-table PostgreSQL 17 schema with additive, idempotent migrations, and loaded 61,767 rows.',
          'Deployed on AWS EC2 with Nginx and PM2, released through a GitHub Actions pipeline.',
        ],
      },
    ],
    impactMetrics: [
      {
        label: 'Data integrity',
        value: '616,365 cells · 0 mismatches',
        detail: '61,767 rows across 97 PostgreSQL 17 tables.',
        basis: 'self-reported',
        method: 'Loaded cell values were compared against their source data before go-live.',
      },
      {
        label: 'Clients served',
        value: 'Web + mobile',
        detail: 'One Express API serves both the web app and the TejViral mobile app.',
      },
      {
        label: 'Workspaces in production',
        value: '4 roles',
        detail: 'Customer, vendor, partner, and admin workspaces.',
      },
    ],
    keyDecisions: [
      'Used additive, idempotent database migrations and verified every loaded value before go-live.',
      'Built one API for both the web and mobile clients, with Zod validation on every request.',
      'Layered security: session cookies and CSRF checks at the edge, role checks in the API, and Row Level Security in the database.',
      'Self-managed AWS EC2 with Nginx, PM2, and GitHub Actions, so releases are reviewed and repeatable.',
    ],
    learnings: [
      'Designing a multi-role platform where each workspace gets exactly the access it needs.',
      'Writing additive, idempotent database migrations and verifying data integrity before go-live.',
      'Running background messaging workers safely alongside production data.',
      'Owning self-managed cloud infrastructure end to end, from Nginx and PM2 to CI/CD.',
    ],
    image: '',
  },
  {
    slug: 'voteniti',
    role: 'Full Stack Developer at Oneisok Digital Solution',
    duration: '2026 – present',
    summary:
      'Built a production election-management platform that models India\'s electoral hierarchy from 543 Lok Sabha seats down to booths, with area- and election-scoped permissions on every write.',
    ownership:
      'Built the election-management platform and the public website with its admin CMS at Oneisok Digital Solution, including the area hierarchy, access control, PostgreSQL data layer, and performance work.',
    tldr: {
      problem:
        'Election teams manage a deep geography with thousands of workers per seat, and spreadsheets cannot enforce who may act at which level.',
      built:
        'A hierarchy-driven platform where real Area Master records drive every election type and scoped RBAC gates every write.',
      result:
        'MP, MLA, Municipal, and Panchayat elections run on one platform, and large government datasets are served without exceeding a 500 MB database tier.',
    },
    problem: [
      'The geography runs state, district, constituency, block, panchayat, ward, booth - with thousands of workers per seat.',
      'Spreadsheets and ad hoc tools cannot enforce who may act at which level of that hierarchy.',
    ],
    constraints: [
      'Loading the full national administrative dataset would exceed a 500 MB database tier.',
      'Source data comes from ECI and LGD government datasets, with known quirks the schema has to tolerate.',
      'Permissions must hold against direct API calls, not just hidden UI.',
    ],
    diagram: [
      {
        layer: 'Clients',
        nodes: [
          { name: 'Election admin app', detail: 'Next.js 16 · React 19 · TanStack Query' },
          { name: 'Public site + CMS', detail: 'Blogs, team, testimonials, per-page SEO' },
        ],
      },
      {
        layer: 'API',
        nodes: [
          { name: 'Express REST API', detail: 'Zod · JWT · election- and area-scoped RBAC · audit logs' },
        ],
      },
      {
        layer: 'Data',
        nodes: [
          { name: 'PostgreSQL', detail: 'Area Master seeded from ECI and LGD datasets' },
          { name: 'Bundled NDJSON', detail: '~255k Gram Panchayats, ~97k wards; rows materialised on first use' },
        ],
      },
    ],
    architecture: [
      {
        title: 'Area hierarchy',
        items: [
          'Modelled the full India hierarchy, from 543 Lok Sabha seats down to individual booths, as an authoritative Area Master.',
          'Every election type - MP, MLA, Municipal, Panchayat - is driven by the same real area records, so the org chart itself is the team.',
        ],
      },
      {
        title: 'Access control',
        items: [
          'Enterprise RBAC with area- and election-scoped assignments.',
          'Server-side subtree guards check every write against the caller\'s place in the hierarchy.',
          'Smart-delete requests are routed to Super Admin approval instead of deleting immediately.',
          'Audit logs and performance tracking record what each team member does.',
        ],
      },
      {
        title: 'Data layer under a 500 MB ceiling',
        items: [
          'About 255k Gram Panchayats and 97k urban wards are served from bundled NDJSON.',
          'A single row is materialised into Postgres only on first use, keeping storage within the tier.',
          'MP hierarchy loads use bulk subtree materialisation instead of thousands of serial per-row queries.',
        ],
      },
      {
        title: 'Public website',
        items: ['Marketing site with an admin CMS for blogs, team, testimonials, per-page SEO, and a message inbox.'],
      },
    ],
    impactMetrics: [
      {
        label: 'MP hierarchy load',
        value: 'Minutes → seconds',
        detail: 'Thousands of serial per-row queries replaced with bulk subtree materialisation.',
        basis: 'self-reported',
        method: 'Load time of the MP-level hierarchy observed by the developer before and after the change; not a published benchmark.',
      },
      {
        label: 'Hierarchy modelled',
        value: '543 seats → booths',
        detail: 'Lok Sabha constituencies down to individual polling booths.',
      },
      {
        label: 'Schema migrations',
        value: '85+',
        detail: 'Incremental database migrations shipped over the project.',
      },
    ],
    keyDecisions: [
      'Made real Area Master records the single source for every election type, instead of per-election copies of the geography.',
      'Traded storage for compute: serve large government datasets from bundled files and write a row only when it is first used.',
      'Enforced permissions on the server with recursive subtree guards, so they hold against direct API calls.',
      'Routed destructive deletes through Super Admin approval.',
    ],
    learnings: [
      'Designing schemas against messy real-world government data and its known quirks.',
      'Trading storage for compute with on-demand materialisation under a hard database ceiling.',
      'Building recursive permission guards that hold up against direct API calls, not just hidden UI.',
    ],
    image: '',
  },
  {
    slug: 'oneisok-website',
    role: 'Full Stack Developer at Oneisok Digital Solution',
    duration: '2026 – present',
    summary:
      'Built the Oneisok company website and admin platform: a centralised lead management system, role-based dashboards for each team, and an influencer portal with KYC review.',
    ownership:
      'Built the website and admin platform at Oneisok Digital Solution: lead management, role-based dashboards, the influencer portal, landing-page templates, and the data move to MongoDB Atlas.',
    tldr: {
      problem:
        'Enquiries, team workflows, and influencer onboarding needed one system, alongside a fast, search-friendly public website.',
      built:
        'Lead management, Super Admin, HR, and Office dashboards, an influencer portal, and reusable landing-page templates on Next.js 14, MongoDB Atlas, and Firebase Auth.',
      result:
        'Enquiries are tracked, assigned, and followed up in one place, and each team works from its own dashboard.',
    },
    problem: [
      'Enquiries needed to be captured, assigned to the right person, and followed up without getting lost.',
      'Super Admin, HR, and Office staff each needed different tools and different access.',
      'Influencers needed a self-service way to submit profiles and KYC documents for review.',
    ],
    constraints: [
      'Public pages and admin surfaces share one codebase, so access rules had to hold on the server, not just in the UI.',
      'Existing data lived in Firestore and had to move to MongoDB Atlas safely.',
      'The public website had to stay fast, accessible, and indexable while marketing added landing pages.',
    ],
    diagram: [
      {
        layer: 'Clients',
        nodes: [
          { name: 'Public website', detail: 'Next.js 14 App Router · reusable landing-page templates' },
          { name: 'Team dashboards', detail: 'Super Admin · HR · Office' },
          { name: 'Influencer portal', detail: 'Profile submission · KYC uploads' },
        ],
      },
      {
        layer: 'Server',
        nodes: [{ name: 'Next.js server', detail: 'Firebase Auth · role checks on admin and portal routes' }],
      },
      {
        layer: 'Data',
        nodes: [{ name: 'MongoDB Atlas', detail: 'Leads, staff, content, and influencer records' }],
      },
    ],
    architecture: [
      {
        title: 'Lead management',
        items: [
          'Centralised lead management with enquiry tracking, assignment, follow-up history, and search.',
        ],
      },
      {
        title: 'Roles and portals',
        items: [
          'Role-based dashboards for Super Admin, HR, and Office staff.',
          'Influencer portal with profile submission, KYC uploads, and review workflows.',
        ],
      },
      {
        title: 'Public website',
        items: [
          'Reusable landing-page templates for new campaigns and services.',
          'Performance, accessibility, and technical SEO improvements across the site.',
        ],
      },
      {
        title: 'Data',
        items: [
          'Migrated existing data off Firestore onto MongoDB Atlas, with scripts for seeding, staff creation, and content sync.',
        ],
      },
    ],
    impactMetrics: [
      {
        label: 'Lead workflow',
        value: 'Track → assign → follow up',
        detail: 'Every enquiry keeps its assignment and follow-up history, and is searchable.',
      },
      {
        label: 'Team dashboards',
        value: '3 roles',
        detail: 'Super Admin, HR, and Office staff each get their own tools.',
      },
      {
        label: 'Influencer onboarding',
        value: 'Self-service + KYC',
        detail: 'Profiles and KYC documents are submitted online and reviewed in the admin platform.',
      },
    ],
    keyDecisions: [
      'Kept public pages and admin surfaces in one App Router codebase, with access enforced on the server.',
      'Recorded the assignment and follow-up history on each lead instead of only its current status.',
      'Built reusable landing-page templates so new pages do not need new layouts.',
      'Scripted the Firestore-to-MongoDB move, including seeding, staff creation, and content sync, so it could be run and checked repeatably.',
    ],
    learnings: [],
    image: '',
  },
  {
    slug: 'resumeiq',
    role: 'Full Stack Developer',
    duration: '2025',
    summary:
      'Built an AI resume analyser that computes its score with deterministic rules and uses the LLM only to write recommendations.',
    ownership: 'Personal project, designed and built end to end: frontend, APIs, scoring logic, LLM integration, and Firebase setup.',
    tldr: {
      problem: 'Job seekers rarely know why a resume underperforms with ATS filters, and generic AI advice is hard to act on or trust.',
      built: 'A full-stack analyser with sign-in, PDF and DOCX upload, parsing, weighted scoring, LLM recommendations, and report history.',
      result: 'Uploads become saved reports with a transparent score and section-level suggestions that users can compare over time.',
    },
    problem: [
      'Most job seekers do not know why their resume is filtered by ATS systems.',
      'Generic AI feedback can be too vague to act on and hard to trust.',
    ],
    constraints: [
      'LLM output varies between runs, so it cannot be the source of a score users compare over time.',
      'Uploads arrive as PDF or DOCX and must be validated and parsed before anything else runs.',
    ],
    diagram: [
      {
        layer: 'Client',
        nodes: [{ name: 'Next.js 14 app', detail: 'Upload, report view, history · protected routes' }],
      },
      {
        layer: 'Server',
        nodes: [
          { name: 'Parse + score', detail: 'File validation, text extraction, weighted deterministic scoring' },
          { name: 'LLM step', detail: 'OpenAI writes recommendations in a fixed response shape' },
        ],
      },
      {
        layer: 'Data',
        nodes: [{ name: 'Firebase', detail: 'Auth · Storage for files · Firestore for reports' }],
      },
    ],
    architecture: [
      {
        title: 'Scoring and LLM boundaries',
        items: [
          'The score is computed by weighted, deterministic rules across four dimensions - ATS readiness, keyword coverage, skill gaps, and section quality - before any LLM call.',
          'The LLM only writes section-level recommendations, using prompt templates that enforce a fixed response shape.',
          'The score is a heuristic for resume quality and keyword fit. It does not reproduce any specific ATS and does not guarantee a resume will pass one.',
        ],
      },
      {
        title: 'Application',
        items: [
          'Upload-first interface with clear analysis states and report history.',
          'Firebase Google Sign-In with protected routes and secure session cookies.',
          'Server-side APIs validate uploads, parse content, and orchestrate scoring and LLM calls.',
        ],
      },
      {
        title: 'Data and storage',
        items: [
          'Firebase Storage holds uploaded resumes; Firestore stores report snapshots for comparison over time.',
        ],
      },
    ],
    impactMetrics: [
      {
        label: 'Analysis time',
        value: 'Under 20 s',
        detail: 'From upload to finished report.',
        basis: 'self-reported',
        method: 'Informal timing on a typical connection, not a controlled benchmark; varies with file size and the LLM provider\'s response time.',
      },
      {
        label: 'Scoring signal',
        value: '4 dimensions',
        detail: 'ATS readiness, keyword coverage, skill gaps, and section quality.',
      },
      {
        label: 'Workflow coverage',
        value: 'End to end',
        detail: 'Sign-in, upload, parsing, scoring, recommendations, and history.',
      },
    ],
    keyDecisions: [
      'Kept scoring deterministic and separate from the LLM, so the number is repeatable and explainable.',
      'Constrained LLM output with structured prompt templates to reduce vague or off-topic feedback.',
      'Stored every report so users can compare progress over time.',
    ],
    learnings: [
      'LLM output quality improves significantly with strict prompt structure.',
      'Users trust AI feedback more when it sits next to transparent numeric signals.',
      'Clear error states for file parsing matter as much as the analysis itself.',
    ],
    demo: 'https://resume-iq-coral.vercel.app',
    image: resumeIqImage,
    questions: [
      {
        question: 'Does a high ResumeIQ score guarantee a resume will pass an ATS?',
        answer:
          'No. The score is a heuristic built from weighted rules for keyword fit and section quality. Real applicant tracking systems differ by vendor and configuration, so the score is a guide for improvement, not a prediction of acceptance.',
      },
      {
        question: 'What does the LLM decide in ResumeIQ?',
        answer:
          'Only the written recommendations. The score itself comes from deterministic rules that run first, so the same resume always gets the same score regardless of how the LLM phrases its feedback.',
      },
    ],
  },
  {
    slug: 'foodooza',
    role: 'Full Stack Developer',
    duration: '2025',
    summary:
      'Delivered a full-stack food ordering platform with authentication, real-time order status, payments, and media handling during the Euphoria GenX internship.',
    tldr: {
      problem: 'Food ordering flows often break down around auth, payments, and real-time order state changes.',
      built: 'A full-stack delivery platform with secure auth, cart and checkout flows, live order updates, and media handling.',
      result: 'A working ordering journey from menu browsing to payment and post-order tracking.',
    },
    problem: [
      'Users need a fast, reliable way to browse menus, place orders, and track them.',
      'Restaurant and customer data can become inconsistent under concurrent order updates.',
    ],
    architecture: [
      {
        title: 'Frontend (React + State Management)',
        items: [
          'Responsive catalogue, cart, checkout, and order status screens with reusable UI patterns.',
          'Redux Toolkit / Context API patterns keep cart and user flows predictable.',
          'Loading, validation, and error boundaries across key user actions.',
        ],
      },
      {
        title: 'Backend (Node.js + Express)',
        items: [
          'REST APIs handle auth, product catalogue, cart processing, and the order lifecycle.',
          'JWT and cookie-based sessions secure user access and role-aware operations.',
          'Socket events deliver near-real-time order status updates.',
        ],
      },
      {
        title: 'Data, Payments, and Media',
        items: [
          'MongoDB + Mongoose model products, users, orders, and payment records.',
          'Stripe / Razorpay style payment flows for transaction handling.',
          'Cloudinary / Multer pipeline for product image upload and delivery.',
        ],
      },
    ],
    impactMetrics: [
      {
        label: 'Workflow scope',
        value: 'Full order lifecycle',
        detail: 'From menu discovery to payment and post-order state tracking.',
      },
      {
        label: 'Security coverage',
        value: 'Auth + protected APIs',
        detail: 'Session handling and guarded routes on order and payment actions.',
      },
    ],
    keyDecisions: [
      'Kept API contracts explicit to simplify debugging between frontend and backend.',
      'Separated payment concerns from core ordering logic for safer iteration.',
      'Used real payment and media integrations rather than mocked ones.',
    ],
    learnings: [
      'Order systems require careful state synchronisation across multiple async events.',
      'Payment integration quality depends on strict validation and failure-state UX.',
      'Clear schema design early reduces refactoring as features expand.',
    ],
    github: 'https://github.com/sourav81R/Food-App',
    demo: 'https://food-app-frontend-lh2k.onrender.com/',
    image: '/images/food.jpeg',
  },
  {
    slug: 'pollroom',
    role: 'Full Stack Developer',
    duration: '2025',
    summary:
      'Designed a real-time polling app with live result updates, signed-in participation, and server-side one-vote-per-identity checks.',
    tldr: {
      problem: 'Traditional polling tools feel static and are vulnerable to duplicate participation.',
      built: 'A React and Socket.IO polling app with live updates, guarded voting, and server-side fairness rules.',
      result: 'Results update for every participant without a refresh, and duplicate votes are rejected by the server.',
    },
    problem: [
      'Vote integrity becomes difficult when users can vote multiple times.',
      'Real-time systems need predictable synchronisation between clients and server.',
    ],
    architecture: [
      {
        title: 'Client',
        items: [
          'React interface with immediate result updates from socket events.',
          'Optimistic UI for smooth voting interactions.',
          'Poll creation and participation flows with validation feedback.',
        ],
      },
      {
        title: 'Realtime backend',
        items: [
          'Socket.IO channels broadcast vote updates to connected participants.',
          'JWT and Google OAuth for identity and guarded actions.',
          'Server-side checks enforce one vote per identity.',
        ],
      },
      {
        title: 'Data layer',
        items: [
          'MongoDB schema models polls, options, participants, and vote records.',
          'Aggregated vote summaries are emitted after each accepted vote.',
        ],
      },
    ],
    impactMetrics: [
      {
        label: 'Realtime sync',
        value: 'Live updates',
        detail: 'Connected users receive vote updates without a manual refresh.',
      },
      {
        label: 'Fairness control',
        value: '1 vote / identity',
        detail: 'Enforced on the server, not trusted from the client.',
      },
    ],
    keyDecisions: [
      'Kept vote validation server-authoritative instead of client-trusted.',
      'Used event-driven updates to avoid polling-heavy API calls.',
      'Separated poll creation and voting permissions for safer expansion.',
    ],
    learnings: [
      'Realtime UX requires explicit handling of disconnect and reconnect states.',
      'Simple fairness rules noticeably improve trust in poll outcomes.',
      'Socket event naming conventions matter for long-term maintainability.',
    ],
    github: 'https://github.com/sourav81R/realtime-poll-app',
    demo: 'https://realtime-poll-app-one.vercel.app',
    image: '/poll.webp',
  },
  {
    slug: 'estateperks',
    role: 'Mobile Application Developer',
    duration: '2024',
    summary:
      'Built a cross-platform React Native workflow for property visit tracking and reward management, replacing manual coordination.',
    tldr: {
      problem: 'Property visits and reward tracking were still being coordinated through manual processes.',
      built: 'A React Native workflow for visit tracking, rewards, navigation, and API-backed status management.',
      result: 'Visits and rewards move through a visible, structured workflow on one cross-platform codebase.',
    },
    problem: [
      'Field visit tracking and rewards were managed manually, causing delays and errors.',
      'Business users needed clear records of completed visits and reward outcomes.',
    ],
    architecture: [
      {
        title: 'Mobile frontend',
        items: [
          'React Native screens with a predictable flow for visits, rewards, and status.',
          'Context API state with explicit loading and error states.',
          'Map-assisted visit flow for location context.',
        ],
      },
      {
        title: 'Integration layer',
        items: [
          'REST APIs for visits, reward updates, and profile operations.',
          'Axios service abstraction centralises request and error handling.',
        ],
      },
      {
        title: 'Delivery and runtime',
        items: [
          'Expo setup for iteration across Android and iOS.',
          'Web-compatible build for demos.',
        ],
      },
    ],
    impactMetrics: [
      {
        label: 'Platform reach',
        value: 'Cross-platform',
        detail: 'Single codebase for Android, iOS, and web.',
      },
      {
        label: 'Operational clarity',
        value: 'Structured tracking',
        detail: 'Visits and rewards move through a visible workflow.',
      },
    ],
    keyDecisions: [
      'Prioritised navigation consistency for field users.',
      'Used an API abstraction to reduce duplication across screens.',
      'Scoped the core feature set first, then refined the flow.',
    ],
    learnings: [
      'Mobile UX quality depends heavily on form-state and loading-state handling.',
      'Field workflows benefit from explicit statuses more than dense feature lists.',
      'Cross-platform parity requires early testing across screen sizes.',
    ],
    github: 'https://github.com/sourav81R/EstatePerks',
    demo: 'https://estate-perks.vercel.app/auth/login',
    image: '/images/estate.jpeg',
  },
  {
    slug: 'verifyai',
    role: 'Team Member & Frontend Lead',
    duration: '2025 – 2026',
    summary:
      'A team-built misinformation checker that scores news text, images, and video links, and keeps answering when its primary model or live search is unavailable.',
    ownership:
      'Frontend lead on a small team: the verification interface, the data-heavy result views, wiring the UI to the analysis server actions, and the error and edge-case states a user sees when an analysis fails.',
    tldr: {
      problem: 'Claims, edited photos, and clipped videos spread faster than a reader can check them by hand.',
      built: 'A Next.js app with one entry point each for text, image, and video, backed by Genkit analysis flows.',
      result: 'Each check returns a five-level verdict with its reasoning, and degrades to a clearly labelled fallback instead of an error.',
    },
    problem: [
      'A single "fake or real" label is not useful without the reasons behind it and an honest signal of how sure the model is.',
      'Large language model calls fail in practice: rate limits, timeouts, malformed structured output, and unavailable search grounding.',
      'Video links come from many platforms, and the app cannot download and inspect every video itself.',
    ],
    diagram: [
      {
        layer: 'Interface',
        nodes: [
          { name: 'Text check', detail: 'Headline or article text' },
          { name: 'Image check', detail: 'Uploaded photo' },
          { name: 'Video check', detail: 'Public video URL' },
        ],
      },
      {
        layer: 'Server',
        nodes: [
          { name: 'Server actions', detail: 'Validation, one retry for transient image errors' },
          { name: 'oEmbed route', detail: 'Video metadata, 5 s timeout' },
        ],
      },
      {
        layer: 'Analysis',
        nodes: [
          { name: 'Genkit flows', detail: 'Gemini 2.5 Flash, Pro by config' },
          { name: 'Groq fallback', detail: 'Text and vision models' },
        ],
      },
    ],
    architecture: [
      {
        title: 'Text credibility flow',
        items: [
          'Gemini with live search grounding is tried first, so a verdict can reflect current reporting.',
          'If grounding fails, a second path fetches recent news articles and asks a Groq-hosted model to judge the claim against them.',
          'If that also fails, a model-only Groq pass runs and the result says plainly that real-time context was unavailable.',
          'Every path is normalised to the same shape: verdict, credibility score, checked claims, and a news-context note.',
        ],
      },
      {
        title: 'Image and video flows',
        items: [
          'Image analysis runs a forensic inspection first (face, lighting, background, and compression artefacts), then a separate grounding step for circulation history and reverse-search suggestions; Groq vision takes over if Gemini fails.',
          'Video URLs are resolved through each platform\'s oEmbed endpoint (YouTube, Facebook, Instagram, TikTok, Vimeo) to get the title and author the model reasons about.',
          'Video verdicts use their own scale, from authentic to misleading, because a real clip can still be shared with a false caption.',
        ],
      },
      {
        title: 'Application layer',
        items: [
          'Next.js 15 App Router, with Firebase Authentication for sign-up and login and Firestore for user data.',
          'Model choice is configuration, not code: Gemini Flash by default, Pro on request, with Groq models set per task.',
        ],
      },
    ],
    impactMetrics: [
      {
        label: 'Media types',
        value: '3 analysers',
        detail: 'Text, image, and video each have a dedicated flow and output schema.',
      },
      {
        label: 'Resilience',
        value: '3-step text chain',
        detail: 'Grounded Gemini, then Groq with fetched news, then Groq without live context.',
      },
    ],
    keyDecisions: [
      'Graded verdicts (real, likely real, suspicious, likely fake, fake) instead of a binary label.',
      'Labelled degraded answers rather than hiding them, so a model-only verdict is never presented as live-checked.',
      'Retried only errors that are likely transient, such as timeouts or a schema mismatch, and surfaced the rest.',
    ],
    learnings: [
      'Structured output from a model still needs server-side normalisation and clamping before the UI can trust it.',
      'A fallback is only honest if the interface says which path produced the answer.',
      'Coordinating UI states with teammates\' backend flows is easier when every flow returns one shared result shape.',
    ],
    github: 'https://github.com/HakkanShah/VerifyAI',
    demo: 'https://verifyai.is-a.software/',
    image: '/images/verifyai.jpeg',
  },
  {
    slug: 'quiz-app',
    role: 'Full Stack Developer',
    duration: '2025 – 2026',
    summary:
      'A levelled quiz game with a timer, spoken questions, accounts, a leaderboard, and an admin console, served from one Express app.',
    tldr: {
      problem: 'A one-off quiz gives no reason to come back and no sense of progress.',
      built: 'Quizzes split into ten-question levels that unlock in order, with saved progress, a top-ten leaderboard, and question authoring.',
      result: 'Players climb levels per topic, and the game keeps serving questions even when the database is unreachable.',
    },
    problem: [
      'Without accounts, scores and progress vanish when the tab closes.',
      'A hosted database can be slow to wake or briefly unavailable, which should not stop someone mid-game.',
    ],
    architecture: [
      {
        title: 'Game loop (browser)',
        items: [
          'Plain JavaScript client served as static files by Express, with no build step.',
          'Ten seconds per question; scoring 8 of 10 passes a level and unlocks the next one for that topic.',
          'Questions can be read aloud with the Web Speech API, with a mute switch that is remembered between visits.',
        ],
      },
      {
        title: 'Server and data',
        items: [
          'Express REST API with Mongoose models for users, quizzes, questions, and results.',
          'Two sign-in paths: email and password (bcrypt hashes, JWT sessions) or Google sign-in through Firebase, verified on the server with the Firebase Admin SDK.',
          'Signed-in users can create, edit, and delete their own questions; ownership is checked on every write.',
          'A separate admin login gates an overview of users, questions, and results, with bulk clean-up actions.',
        ],
      },
      {
        title: 'Content and fallback',
        items: [
          'A seed script loads four starter topics: General Knowledge, Mathematics, Nature, and Politics.',
          'When MongoDB is not connected, questions are served from a bundled JSON bank instead of failing the request.',
        ],
      },
    ],
    impactMetrics: [
      {
        label: 'Progression',
        value: '8/10 to advance',
        detail: 'Levels unlock per topic, and the highest passed level is stored per user.',
      },
      {
        label: 'Availability',
        value: 'Offline question bank',
        detail: 'Play continues from bundled questions during a database outage.',
      },
    ],
    keyDecisions: [
      'Kept the client framework-free, so the game ships as static files with no build step.',
      'Verified Google sign-in tokens on the server instead of trusting the browser\'s claim of who the user is.',
      'Made the leaderboard public but tied results and progress to an authenticated user.',
    ],
    learnings: [
      'A timer, audio, and level gates are each simple; their interactions (mute, skip, time-out mid-speech) are where the bugs live.',
      'Supporting two identity providers means every ownership check must recognise both a database user ID and a Firebase UID.',
      'A static fallback dataset is a cheap way to make a demo resilient to cold databases.',
    ],
    github: 'https://github.com/sourav81R/Quiz-App',
    demo: 'https://quiz-app-ebon-five-26.vercel.app',
    image: '/quiz.png',
  },
  {
    slug: 'employee-management',
    role: 'Full Stack Developer',
    duration: '2025 – 2026',
    summary:
      'An HR system with four roles, attendance capture with photo and location, a paid-leave allowance, and payroll with PDF payslips.',
    tldr: {
      problem: 'Attendance, leave, and salary records kept in spreadsheets drift apart, and nobody can see who approved what.',
      built: 'A React and Express system where admins, HR, managers, and employees each get the screens and API access their role allows.',
      result: 'Check-ins, leave balances, and pay deductions are computed from the same records instead of being reconciled by hand.',
    },
    problem: [
      'Different people need different powers: an employee records their own attendance, a manager pays their team, HR approves leave.',
      'Leave beyond the yearly allowance and short working days both affect pay, so the rules have to live in one place.',
    ],
    architecture: [
      {
        title: 'Access control',
        items: [
          'Four roles (admin, HR, manager, employee) enforced by a requireRole middleware on each API route, not only by hidden UI.',
          'Protected React routes mirror the same roles so users only see pages they can use.',
          'Helmet headers, a CORS allowlist, and rate limiting of 300 requests a minute on the API.',
        ],
      },
      {
        title: 'Attendance, leave, and payroll',
        items: [
          'Check-in and check-out can record a photo, coordinates, place name, and device type; history is shown on a Leaflet map.',
          'Worked minutes are compared with a configurable daily minimum, and a short day is flagged for a salary deduction.',
          'Leave requests split days into paid and unpaid against a yearly allowance (24 days by default), and the response tells the employee how many days will be unpaid.',
          'Payroll combines basic pay, allowances, overtime, tax, and attendance deductions, and generates payslips as PDFs with PDFKit.',
        ],
      },
      {
        title: 'Server structure',
        items: [
          'Express API organised as routes, controllers, and services across 18 route modules, including departments, shifts, recruitment, onboarding, tasks, and performance reviews.',
          'Socket.IO pushes notifications to a per-user room; an audit service records who changed what.',
        ],
      },
    ],
    impactMetrics: [
      {
        label: 'Roles',
        value: '4 access levels',
        detail: 'Each route declares which roles may call it.',
      },
      {
        label: 'Pay rules',
        value: 'Computed, not typed',
        detail: 'Unpaid leave and short days feed the salary calculation directly.',
      },
    ],
    keyDecisions: [
      'Kept leave and pay policy in server code so the browser cannot change an allowance.',
      'Made policy numbers (daily minimum hours, yearly leave) environment settings rather than constants.',
      'Split a single large server file into per-feature modules once the feature count grew.',
    ],
    learnings: [
      'Role checks belong on the server; front-end route guards are a convenience, not security.',
      'Payroll is mostly edge cases: partial months, unpaid days, and deductions that must never go below zero.',
      'An audit trail is far easier to add early than to reconstruct later.',
    ],
    github: 'https://github.com/sourav81R/Employee-Management',
    demo: 'https://employee-management-ivory-mu.vercel.app/login',
    image: '/employee.jpeg',
  },
]

const attributionFor = (project: ProjectRecord): string => {
  if (project.slug === 'tejviral') {
    return 'Sourav Chowdhury built the TejViral platform as a Full Stack Developer at Oneisok Digital Solution. His work covers the full platform: customer, vendor, partner, and admin workspaces, business discovery, marketing automation, commerce, the PostgreSQL data layer, and AWS deployment.'
  }
  if (project.slug === 'voteniti') {
    return 'Sourav Chowdhury built Voteniti\'s election-management platform as a Full Stack Developer at Oneisok Digital Solution. His work includes the India-wide area hierarchy, election-scoped access control, PostgreSQL data layer, performance improvements, and public website with an admin CMS.'
  }
  return `Sourav Chowdhury contributed to ${project.title} as ${project.role}.`
}

/**
 * Case study for a project without a long-form write-up. It reuses the
 * published project facts so client work is described in one place, and
 * each fact appears once: the TL;DR carries problem, approach, and result,
 * and the contributions list carries the detail.
 */
const projectCaseStudy = (project: ProjectRecord): CaseStudy => ({
  slug: project.caseStudySlug ?? project.slug,
  title: project.title,
  role: project.role,
  summary: project.description,
  tldr: { problem: project.problem, built: project.solution, result: project.impact },
  problem: [],
  architecture: [{ title: 'Engineering contributions', items: project.points }],
  impactMetrics: [],
  keyDecisions: [],
  learnings: project.learnings,
  tech: project.tech,
  github: project.github,
  demo: project.liveUrl,
  image: project.bgImage,
})

/** The questions that only the two professional flagships answer in FAQ form. */
const attributionQuestion = (project: ProjectRecord) =>
  project.slug === 'tejviral'
    ? 'Who built the TejViral platform?'
    : project.slug === 'voteniti'
      ? 'Who built Voteniti?'
      : undefined

export const caseStudies: CaseStudy[] = [...projects]
  .sort((a, b) => b.recruiterPriority - a.recruiterPriority)
  .map((project) => {
    const attribution = attributionFor(project)
    const detailed = detailedCaseStudies.find((item) => item.slug === (project.caseStudySlug ?? project.slug))
    const study = detailed ? { ...detailed, title: project.title, tech: project.tech } : projectCaseStudy(project)
    const question = attributionQuestion(project)
    const closedSource = project.group === 'Production' && !project.github

    return {
      ...study,
      // Live facts always come from the project record, so a detailed study
      // cannot drift from the card that links to it (title and tech are
      // taken from it above).
      role: project.role,
      learnings: study.learnings.length > 0 ? study.learnings : project.learnings,
      image: study.image || project.bgImage,
      demo: study.demo ?? project.liveUrl,
      group: project.group,
      longForm: Boolean(detailed),
      confidentiality:
        study.confidentiality ??
        (closedSource
          ? project.slug === 'voteniti'
            ? `${CLOSED_SOURCE_NOTE} Diagrams are simplified, and no voter or election records are shown.`
            : CLOSED_SOURCE_NOTE
          : undefined),
      attribution,
      questions: [
        ...(question ? [{ question, answer: attribution }] : []),
        ...(study.questions ?? []),
      ],
    }
  })

export const caseStudyBySlug: Record<string, CaseStudy> = caseStudies.reduce(
  (acc, item) => {
    acc[item.slug] = item
    return acc
  },
  {} as Record<string, CaseStudy>
)
