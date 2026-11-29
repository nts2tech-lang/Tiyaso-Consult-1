import type { FaqItem } from '../types/advisory';

const FAQ_SEED_DATE = '2026-11-15T09:00:00.000Z';

export const INITIAL_FAQS: FaqItem[] = [
  // 1. Business Growth & Development (6 FAQs)
  {
    id: 'faq-bg-1',
    vertical: 'business-growth',
    topic: 'Registration & Compliance',
    question:
      'How long does it take to register a Private Limited Company or LLP along with MSME Udyam and GST?',
    answer:
      'With complete KYC and registered-office documents in place, Private Limited Company or LLP incorporation typically takes 7 to 12 working days through MCA filings. MSME / Udyam registration is completed within 1 to 2 working days, and GST registration is generally approved within 5 to 7 working days. TiyaSo Advisory coordinates all filings sequentially so your bank account, tax setup, and Startup India DPIIT application move without bottlenecks.',
    order: 1,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-bg-2',
    vertical: 'business-growth',
    topic: 'Funding & Project Reports',
    question:
      'Are your Business Plans and Project Reports accepted by banks and institutional investors?',
    answer:
      'Yes. We prepare bankable Detailed Project Reports (DPRs) structured around CMA financial projections, DSCR ratios, break-even timelines, and working-capital assessments required by public and private sector banks, Mudra/CGTMSE lenders, and SIDBI programs. For equity fundraising, our team prepares separate investor pitch decks, market-sizing briefs, and 5-year unit-economics models.',
    order: 2,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-bg-3',
    vertical: 'business-growth',
    topic: 'Franchise Expansion',
    question:
      'When is a business ready to launch a Franchise Model, and what does TiyaSo deliver?',
    answer:
      'A business is ready to franchise once at least one unit demonstrates repeatable operating margins and a verifiable 12 to 24 month payback cycle. Our Franchise Model Development engagement covers unit-economics auditing, franchise fee and royalty structuring, operations manuals and SOPs, franchisee onboarding brochures, territory mapping, and lead-generation funnels to recruit qualified franchise partners.',
    order: 3,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-bg-4',
    vertical: 'business-growth',
    topic: 'Digital Growth & CRM',
    question:
      'Can you combine Website Development, SEO, and CRM Automation into one growth package?',
    answer:
      'Yes. Most scaling MSMEs engage us on an integrated growth mandate covering corporate or e-commerce website development, Google Business Profile optimization, local and national SEO, paid lead generation, and CRM pipeline automation. Every website form and ad campaign feeds directly into your sales CRM with automated follow-up reminders so no qualified lead is dropped.',
    order: 4,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-bg-5',
    vertical: 'business-growth',
    topic: 'Registration & Compliance',
    question:
      'What are the key benefits of Startup India DPIIT recognition for an early-stage company?',
    answer:
      'DPIIT-recognized startups gain access to self-certification across select labour and environmental laws, fast-tracked patent and trademark fee rebates, public procurement relaxations on prior turnover and experience, and eligibility to apply for Section 80-IAC tax exemptions and seed-fund schemes. Our advisory desk prepares the innovation brief, entity documentation, and portal submission.',
    order: 5,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-bg-6',
    vertical: 'business-growth',
    topic: 'Engagement Process',
    question:
      'How do you structure consulting fees — per service or turnkey retainer?',
    answer:
      'We offer both fixed-scope service engagements (such as Company Registration, Project Report preparation, or Brand Identity Design) and milestone-linked turnkey retainers for end-to-end business launches or multi-city expansion. After an initial consultation, you receive a transparent written scope document detailing deliverables, timelines, government fees, and advisory milestones.',
    order: 6,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },

  // 2. Play School Setup & Development (6 FAQs)
  {
    id: 'faq-ps-1',
    vertical: 'play-school',
    topic: 'Space & Feasibility',
    question:
      'How much space and initial budget is needed to start a Play School or Montessori Preschool?',
    answer:
      'A neighbourhood play school typically requires 1,500 to 3,500 sq. ft. of ground-floor or safe commercial/residential-approved space with natural ventilation and a dedicated play zone. Depending on city tier, interior specifications, Montessori kit depth, and outdoor play equipment, turnkey setup budgets generally range from Rs. 8 Lakh to Rs. 25 Lakh. We begin with a Location & Market Feasibility Study and itemized Project Report before you sign a lease.',
    order: 1,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-ps-2',
    vertical: 'play-school',
    topic: 'Franchise vs Independent',
    question:
      'Should I buy an existing preschool franchise or launch my own independent Play School brand?',
    answer:
      'Buying a national franchise brings instant brand recall but involves upfront franchise fees and recurring royalty deductions on every student admission. Launching your own independent brand with TiyaSo Advisory gives you 100% revenue ownership, custom curriculum flexibility, and the option to build your own franchise network later. We evaluate both models objectively against your catchment area and capital goals.',
    order: 2,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-ps-3',
    vertical: 'play-school',
    topic: 'Timeline & Launch',
    question:
      'How many days does it take to launch a fully operational Play School campus?',
    answer:
      'Our standard turnkey Play School setup runs 60 to 90 days from space finalization to inauguration. Weeks 1–3 cover brand identity, space zoning, safety/CCTV planning, and vendor schedules; Weeks 4–7 execute child-safe interiors, furniture, and Montessori learning materials; Weeks 8–10 complete teacher recruitment, training, and School ERP setup; and Weeks 11–13 run local admission campaigns and the grand launch event.',
    order: 3,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-ps-4',
    vertical: 'play-school',
    topic: 'Curriculum & Staffing',
    question:
      'Do you provide Nursery, LKG, and UKG curriculum, Montessori materials, and teacher training?',
    answer:
      'Yes. We deliver age-appropriate Playgroup, Nursery, LKG, and UKG curriculum calendars aligned with early-childhood NEP principles, complete with branded worksheets, activity books, admission kits, student diaries, and Montessori apparatus procurement lists. In addition, our academic specialists assist with teacher recruitment screening and hands-on Montessori pedagogy and classroom safety training.',
    order: 4,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-ps-5',
    vertical: 'play-school',
    topic: 'Safety & Infrastructure',
    question:
      'What child-safety and security standards are included in your classroom planning?',
    answer:
      'Every floor plan incorporates rounded non-toxic preschool furniture, anti-skid flooring in play zones, covered electrical points, sanitized washroom layouts, medical first-aid stations, visitor entry registers, and blind-spot-free CCTV camera placement plans. These visible safety standards directly strengthen parent trust during school walk-ins.',
    order: 5,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-ps-6',
    vertical: 'play-school',
    topic: 'Admissions & ERP',
    question:
      'How do you help attract the inaugural batch of student admissions?',
    answer:
      'We deploy a hyper-local 3 km radius admission engine combining Google Business Profile setup, targeted parent digital ads, local residential society outreach, branded brochures and banners, open-house workshops, and a School ERP with inquiry follow-up and automated fee management.',
    order: 6,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },

  // 3. Election Campaign & Political Consulting (6 FAQs)
  {
    id: 'faq-ec-1',
    vertical: 'election-campaign',
    topic: 'Compliance & Governance',
    question:
      'How does TiyaSo Advisory ensure compliance with the Model Code of Conduct and election laws?',
    answer:
      'All electoral consulting, advertising creatives, digital outreach, and field events operate strictly within applicable Election Commission of India (ECI) norms, the Model Code of Conduct, statutory MCMC pre-certification requirements for political advertisements, expenditure reporting discipline, and data privacy regulations. Compliance checkpoints are embedded into every campaign approval workflow.',
    order: 1,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-ec-2',
    vertical: 'election-campaign',
    topic: 'Research & Surveys',
    question:
      'What insights are covered in a Constituency Research & Pre-Election Survey?',
    answer:
      'Our Constituency Research & Analysis evaluates historical booth-wise voting trends, demographic clusters, priority civic issues (roads, water, healthcare, education, employment), voter sentiment toward incumbent performance, and local influencer mapping. Findings are consolidated into an actionable Constituency Development Report that guides manifesto commitments and messaging.',
    order: 2,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-ec-3',
    vertical: 'election-campaign',
    topic: 'War Room & Booth Ops',
    question:
      'What does a Campaign War Room Setup include for local, assembly, or parliamentary elections?',
    answer:
      'A Campaign War Room centralizes daily constituency monitoring, booth-level volunteer coordination, call-centre voter feedback tracking, social media publishing schedules, press release distribution, and rapid issue response. We configure team roles, daily reporting dashboards, and escalation SOPs tailored to the scale of your constituency.',
    order: 3,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-ec-4',
    vertical: 'election-campaign',
    topic: 'Branding & Media',
    question:
      'Do you handle Candidate Branding, Manifesto Preparation, and Video Production end to end?',
    answer:
      'Yes. Our creative and media unit develops the candidate profile, campaign slogan and visual identity, bilingual manifesto booklets, posters, pamphlets, professional photo and video shoots, short-form reels, and official candidate websites — ensuring consistent, dignified communication across print, digital, and on-ground rallies.',
    order: 4,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-ec-5',
    vertical: 'election-campaign',
    topic: 'Timeline & Onboarding',
    question:
      'How early before polling should a candidate or committee start campaign consulting?',
    answer:
      'Ideally, constituency research, public outreach programmes, and candidate image building begin 6 to 12 months before election notifications. However, we also offer accelerated 60-to-90-day rapid war-room, digital media, and booth-level mobilization sprints for declared candidates.',
    order: 5,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-ec-6',
    vertical: 'election-campaign',
    topic: 'Confidentiality',
    question:
      'How is constituency survey data and campaign strategy kept confidential?',
    answer:
      'Every political consulting engagement is governed by strict non-disclosure agreements, single-constituency exclusivity commitments, role-based access controls inside our advisory systems, and AES-256 encrypted storage for sensitive survey findings and strategic blueprints.',
    order: 6,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },

  // 4. NGO Growth & Development (6 FAQs)
  {
    id: 'faq-ngo-1',
    vertical: 'ngo-growth',
    topic: 'Registration & Structure',
    question:
      'Should we register our nonprofit as a Trust, Society, or Section 8 Company?',
    answer:
      'The optimal legal structure depends on your governance model and funding ambitions. A Public Charitable Trust is straightforward for family or small-board initiatives; a Society suits membership-driven community organizations; and a Section 8 Company (registered under the Companies Act via MCA) carries strong national credibility with corporate CSR boards and institutional grantmakers. We advise on structure selection and handle complete drafting and registration.',
    order: 1,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-ngo-2',
    vertical: 'ngo-growth',
    topic: 'CSR & Tax Exemptions',
    question:
      'Which registrations are mandatory before applying for Corporate CSR funding in India?',
    answer:
      'To be eligible for statutory CSR grants under Section 135 of the Companies Act, your NGO must hold valid entity registration (Trust, Society, or Section 8 Company), PAN, Income Tax 12A and 80G approvals, an active NITI Aayog NGO DARPAN ID, and Form CSR-1 registration with the Ministry of Corporate Affairs. Most corporate donors also expect a 3-year track record of audited financials and activity reports.',
    order: 2,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-ngo-3',
    vertical: 'ngo-growth',
    topic: 'CSR & Government Grants',
    question:
      'Can TiyaSo Advisory prepare our DPR, CSR Proposals, and E-Anudaan Government Grant applications?',
    answer:
      'Yes. Our dedicated CSR & Government Grants specialists conduct company and ministry scheme research, draft Schedule VII-aligned Concept Notes and Detailed Project Reports (DPRs), prepare realistic line-item project budgets, compile supporting documentation, and assist with portal submissions including E-Anudaan and central/state ministry schemes across education, health, rural development, women empowerment, and environment.',
    order: 3,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-ngo-4',
    vertical: 'ngo-growth',
    topic: 'FCRA & International Funds',
    question:
      'When can an NGO apply for FCRA Registration or Prior Permission to receive foreign donations?',
    answer:
      'Standard FCRA Registration generally requires at least 3 years of documented charitable activity with audited expenditure meeting statutory thresholds and an active FCRA designated bank account. Newly established NGOs with a specific committed international donor and defined project can apply under the FCRA Prior Permission route. We provide complete eligibility audits and documentation guidance.',
    order: 4,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-ngo-5',
    vertical: 'ngo-growth',
    topic: 'Compliance & Reporting',
    question:
      'Do you support ongoing NGO Annual Compliance, Utilization Certificates, and Impact Assessments?',
    answer:
      'Yes. Sustaining multi-year donor funding depends on transparent reporting. We support NGO accounting workflows, audit and ITR coordination, board meeting minutes, Annual Reports, Utilization Certificates (UCs), Monitoring & Evaluation (M&E) frameworks, and third-party Impact Assessment reports required by CSR committees and government departments.',
    order: 5,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
  {
    id: 'faq-ngo-6',
    vertical: 'ngo-growth',
    topic: 'Digital Fundraising',
    question:
      'Can you set up an Online Donation System with Payment Gateway and 80G donor receipts?',
    answer:
      'Yes. Our NGO Branding & Digital Growth team designs trust-focused NGO websites integrated with Indian payment gateways for one-time and recurring donations, configures automated donor acknowledgment workflows, builds storytelling video and social campaigns, and optimizes NGO search visibility (SEO) to expand individual and institutional donor networks.',
    order: 6,
    active: true,
    createdAt: FAQ_SEED_DATE,
    updatedAt: FAQ_SEED_DATE,
  },
];
