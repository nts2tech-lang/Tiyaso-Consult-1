import type {
  ActivityLog,
  Appointment,
  BlogPost,
  CloudBackup,
  ContactInquiry,
  EmailNotification,
  HeroSlide,
  NewsletterSubscriber,
  ServiceItem,
  SiteConfig,
  TeamMember,
  Testimonial,
  VerticalMeta,
  VerticalSlug,
} from '../types/advisory';
import { DEFAULT_GOOGLE_SHEETS_WEBHOOK_URL } from '../utils/googleSheets';

export const DEFAULT_LOGO_PATH =
  '/assets/aistudio/TiyaSo_Advisory_Logo_in_Navy_and_Gold_03004b71.png';
export const DEFAULT_LOGO_LIGHT_PATH = '/assets/tiyaso-logo-light.png';
export const DEFAULT_LOGO_DARK_PATH = '/assets/tiyaso-logo-dark.png';

export const IMG_BUSINESS =
  '/src/assets/images/hero_business_growth_1795683093712.jpg';
export const IMG_PLAYSCHOOL =
  '/src/assets/images/hero_playschool_setup_1795683095918.jpg';
export const IMG_ELECTION =
  '/src/assets/images/hero_election_warroom_1795683097715.jpg';
export const IMG_NGO =
  '/src/assets/images/hero_ngo_impact_1795683097418.jpg';
export const IMG_HQ =
  '/src/assets/images/about_advisory_headquarters_1795683096035.jpg';

export const VERTICALS: Record<VerticalSlug, VerticalMeta> = {
  'business-growth': {
    slug: 'business-growth',
    indexLabel: '01',
    title: 'Business Growth & Development',
    shortTitle: 'Business Growth',
    hindiSubtitle: 'Business को शुरू करने, बढ़ाने और व्यवस्थित करने से संबंधित सेवाएँ',
    tagline: 'Startup, Business Consulting, Branding, Marketing & Expansion',
    description:
      'End-to-end corporate structuring, statutory registrations, investor readiness, franchise expansion, digital acquisition, and operational automation for founders and MSMEs.',
    aboutPractice:
      'Our Business Growth vertical partners with first-time entrepreneurs, family enterprises, and scaling MSMEs across India. From company/LLP incorporation, Udyam & Startup India registrations, and bankable project reports to franchise architecture, CRM automation, and performance marketing, every mandate is delivered with measurable milestones.',
    heroImage: IMG_BUSINESS,
    heroAlt: 'Senior business advisors reviewing corporate expansion blueprints in an executive boardroom',
    keyMetricValue: '115',
    keyMetricLabel: 'Core Corporate & Compliance Services',
    highlights: [
      'Entity Incorporation, OPC, Partnership, MCA/ROC & Startup India Compliance',
      'GST Filings, ITC Reconciliation, Appeals, Income Tax (ITR 1–6) & TDS/TCS',
      'CA Certifications, CMA Reports, Balance Sheets, ISO & Trademark Registration',
      'FSSAI, IEC, GeM, ONDC, EPF/ESI, Franchise Architecture & Digital Growth',
    ],
    seoTitle: 'Business Growth Consultant in India | Startup, GST, ITR & MCA Advisory — TiyaSo',
    seoDescription:
      'Partner with TiyaSo Advisory Consultation for business startup consulting, GST & ITR filings, MCA/ROC compliance, ISO certifications, FSSAI, Trademark, CMA reports, and franchise development in India.',
    quickAnswer:
      'TiyaSo Advisory Consultation’s Business Growth & Development practice delivers 115 structured corporate, tax, and compliance services in India—covering company/LLP/OPC incorporation, GST filings & appeals, ITR-1 to ITR-6, TDS/TCS, CA certifications, CMA reports, MCA/ROC filings, ISO certifications, Trademark, FSSAI, IEC, GeM/ONDC, EPF/ESI, franchise development, and digital growth.',
    idealFor: [
      'First-time founders launching a Private Limited, LLP, or MSME enterprise in India',
      'Profitable single-unit businesses preparing for multi-city franchise expansion',
      'MSMEs seeking bankable project reports, funding documentation, and CRM/digital growth',
    ],
    relatedVerticals: ['play-school', 'ngo-growth'],
  },
  'play-school': {
    slug: 'play-school',
    indexLabel: '02',
    title: 'Play School Setup & Development',
    shortTitle: 'Play School Setup',
    hindiSubtitle: 'Play School, Preschool, Nursery और Kindergarten शुरू करने तथा संचालित करने से संबंधित सेवाएँ',
    tagline: 'Preschool Startup, Franchise, Infrastructure & Management',
    description:
      'Turnkey early-education setup covering feasibility research, Montessori interior design, child-safe infrastructure, NEP-aligned curriculum, teacher training, ERP, and admission campaigns.',
    aboutPractice:
      'Launching a high-trust preschool demands equal rigor in child safety, Montessori pedagogy, and parent acquisition. TiyaSo Advisory manages every stage from site feasibility and acoustic/classroom layout to Montessori learning kits, school ERP software, faculty onboarding, and grand launch campaigns.',
    heroImage: IMG_PLAYSCHOOL,
    heroAlt: 'Sunlit contemporary Montessori preschool classroom with birch furniture and learning stations',
    keyMetricValue: '40',
    keyMetricLabel: 'Turnkey Preschool Services',
    highlights: [
      'Location Feasibility, Project Reports & Franchise Structuring',
      'Child-Safe Classroom Interiors, Montessori Kits & CCTV Planning',
      'Nursery, LKG & UKG Curriculum, Worksheets & Teacher Training',
      'School ERP, Fee Management & Local Admission Growth Campaigns',
    ],
    seoTitle: 'Play School Setup Consultant in India | Montessori & Preschool Services — TiyaSo',
    seoDescription:
      'Start a Play School or Montessori preschool in India with TiyaSo Advisory: feasibility studies, child-safe interiors, NEP curriculum, franchise consulting, teacher training, ERP & admission marketing.',
    quickAnswer:
      'TiyaSo Advisory Consultation’s Play School Setup & Development desk provides 40 turnkey preschool setup services in India—including location feasibility, independent or franchise preschool planning, child-safe classroom interiors, Montessori learning kits, Nursery/LKG/UKG curriculum, teacher training, School ERP, and local admission marketing.',
    idealFor: [
      'Education entrepreneurs planning how to start a Play School or Montessori campus in India',
      'Property owners converting residential/commercial spaces into compliant early-learning centers',
      'Existing preschool founders scaling into an independent brand or preschool franchise network',
    ],
    relatedVerticals: ['business-growth', 'ngo-growth'],
  },
  'election-campaign': {
    slug: 'election-campaign',
    indexLabel: '03',
    title: 'Election Campaign & Political Consulting',
    shortTitle: 'Election Campaign',
    hindiSubtitle: 'चुनाव प्रचार, उम्मीदवार की Branding, Campaign Management और जनसंपर्क से संबंधित सेवाएँ',
    tagline: 'Political Consulting, Candidate Branding & Campaign Management',
    description:
      'Data-backed constituency research, booth-level architecture, candidate branding, manifesto formulation, digital media war rooms, and disciplined ground outreach.',
    aboutPractice:
      'Modern electoral mandates require structured research, clear local governance messaging, and synchronized booth-level execution. Our political consulting desk supports candidates and civic committees with pre-election surveys, manifesto drafting, war room operations, digital outreach, and real-time campaign analytics.',
    heroImage: IMG_ELECTION,
    heroAlt: 'Campaign strategy team reviewing constituency maps and demographic research in an election war room',
    keyMetricValue: '42',
    keyMetricLabel: 'Campaign & Outreach Services',
    highlights: [
      'Constituency Research, Pre-Election Surveys & Voter Feedback',
      'Candidate Image Building, Manifesto Drafting & Creative Collateral',
      'Social Media, WhatsApp, Call Centre & Campaign War Room Setup',
      'Booth-Level Planning, Roadshows & Election Day Coordination',
    ],
    complianceNote:
      'नोट: सभी चुनावी सेवाएँ लागू चुनावी कानून, आचार संहिता, विज्ञापन नियमों, डेटा गोपनीयता और आवश्यक अनुमतियों के अधीन होंगी। (Note: All electoral consulting services strictly operate under applicable election laws, the Model Code of Conduct, statutory advertising regulations, data privacy mandates, and required permissions.)',
    seoTitle: 'Election Campaign Management & Political Consulting Services India — TiyaSo',
    seoDescription:
      'Research-driven election campaign management and political consulting services in India: constituency surveys, booth planning, candidate branding, digital outreach, and MCC-compliant war rooms.',
    quickAnswer:
      'TiyaSo Advisory Consultation’s Election Campaign & Political Consulting practice provides 42 neutral, legally compliant campaign management services in India—spanning constituency research, booth-level planning, manifesto preparation, candidate branding, digital media management, and campaign war room setup under applicable election laws and the Model Code of Conduct.',
    idealFor: [
      'Civic candidates and political teams seeking structured constituency research and manifesto planning',
      'Campaign committees establishing disciplined booth management, call centres, and war rooms',
      'Public leaders building compliant digital outreach, creative communication, and voter feedback systems',
    ],
    relatedVerticals: ['business-growth', 'ngo-growth'],
  },
  'ngo-growth': {
    slug: 'ngo-growth',
    indexLabel: '04',
    title: 'NGO Growth & Development',
    shortTitle: 'NGO Growth',
    hindiSubtitle: 'NGO Registration से लेकर CSR Funding, Government Grants और Organizational Development तक की सेवाएँ',
    tagline: 'NGO Registration, CSR Funding, Government Grants & Compliance',
    description:
      'Comprehensive lifecycle advisory for Trusts, Societies, and Section 8 Companies spanning 12A/80G/CSR-1/FCRA documentation, corporate CSR proposals, government grants, compliance, and digital fundraising.',
    aboutPractice:
      'Social sector organizations scale impact when governance and grant readiness meet institutional standards. Our NGO Growth desk delivers 74 specialized services across six structured pillars — from Trust, Society, and Section 8 formation to DPR preparation, CSR corporate outreach, E-Anudaan grants, ITR-7 filing, utilization certificates, and capacity building.',
    heroImage: IMG_NGO,
    heroAlt: 'NGO leaders and community coordinators planning rural education and healthcare grants together',
    keyMetricValue: '74',
    keyMetricLabel: 'Social Sector Services (A–F)',
    highlights: [
      'Trust, Society, Section 8, 12A, 80G, DARPAN, CSR-1 & FCRA Guidance',
      'Corporate CSR Proposal Writing, DPRs & Donor Partnership Building',
      'Central & State Government Schemes & E-Anudaan Grant Support',
      'Annual Compliance, ITR-7, Impact Evaluation, Online Donations & Training',
    ],
    seoTitle: 'NGO Consultancy, Registration, CSR Funding & DPR Services India — TiyaSo',
    seoDescription:
      'End-to-end NGO consultancy services in India by TiyaSo Advisory: Trust, Society & Section 8 registration, 12A/80G/CSR-1/FCRA documentation, CSR proposal writing, DPR preparation & government grants.',
    quickAnswer:
      'TiyaSo Advisory Consultation’s NGO Growth & Development vertical offers 74 social-sector services in India across six practice pillars: NGO registration (Trust, Society, Section 8), 12A/80G/DARPAN/CSR-1/FCRA documentation, corporate CSR proposal writing and DPR preparation, Central/State and E-Anudaan government grant assistance, ITR-7 & annual compliance, and organizational capacity building.',
    idealFor: [
      'Founders registering a new Trust, Society, or Section 8 nonprofit organization in India',
      'Established NGOs preparing 12A, 80G, CSR-1, DARPAN, or FCRA compliance documentation',
      'Social-sector boards seeking corporate CSR project proposals, DPRs, and government grant assistance',
    ],
    relatedVerticals: ['business-growth', 'play-school'],
  },
};

export const VERTICAL_LIST: VerticalMeta[] = [
  VERTICALS['business-growth'],
  VERTICALS['play-school'],
  VERTICALS['election-campaign'],
  VERTICALS['ngo-growth'],
];

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-ngo',
    vertical: 'ngo-growth',
    kicker: '01 · NGO Growth & Development',
    headline: 'Unlock CSR Funding, Grants & NGO Compliance',
    description:
      'Complete lifecycle consulting for Trusts, Societies, and Section 8 organizations covering 12A/80G/CSR-1/FCRA documentation, DPRs, E-Anudaan grants, and governance frameworks.',
    image: IMG_NGO,
    imageAlt: 'NGO community impact and grant planning workshop',
    primaryCta: 'Book Consultation',
    secondaryCta: 'Explore NGO Services',
    statValue: '74 Services',
    statLabel: 'Six Dedicated Practice Pillars',
  },
  {
    id: 'slide-business',
    vertical: 'business-growth',
    kicker: '02 · Business Growth & Development',
    headline: 'Advisory to Launch, Fund & Scale Your Business',
    description:
      'From company incorporation, GST, ITR, MCA/ROC, ISO & Trademark compliance to investor pitch decks, franchise expansion, and digital growth systems — engineered by Tiyaso Pvt Ltd.',
    image: IMG_BUSINESS,
    imageAlt: 'Executive advisory team reviewing corporate growth plans',
    primaryCta: 'Book Consultation',
    secondaryCta: 'Explore Business Services',
    statValue: '115 Services',
    statLabel: 'Incorporation, Tax & Scale',
  },
  {
    id: 'slide-playschool',
    vertical: 'play-school',
    kicker: '03 · Play School Setup & Development',
    headline: 'Turnkey Play School & Montessori Setup',
    description:
      'Build an enrollment-ready preschool with site feasibility, child-safe interiors, Montessori curriculum, teacher certification, school ERP, and high-conversion admission campaigns.',
    image: IMG_PLAYSCHOOL,
    imageAlt: 'Modern sunlit Montessori preschool interior',
    primaryCta: 'Book Consultation',
    secondaryCta: 'Explore Play School Services',
    statValue: '40 Services',
    statLabel: 'Concept to Launch Day',
  },
  {
    id: 'slide-election',
    vertical: 'election-campaign',
    kicker: '04 · Election Campaign & Political Consulting',
    headline: 'Constituency Strategy & War Room Execution',
    description:
      'Booth-level analytics, voter feedback surveys, manifesto preparation, disciplined public outreach, and multi-channel digital campaign management aligned with statutory compliance.',
    image: IMG_ELECTION,
    imageAlt: 'Constituency research and political campaign war room',
    primaryCta: 'Book Consultation',
    secondaryCta: 'Explore Election Services',
    statValue: '42 Services',
    statLabel: 'Survey to Election Day',
  },
];

const SEED_DATE = '2026-11-01T09:00:00.000Z';

function buildVerticalServices(
  vertical: VerticalSlug,
  items: { title: string; subCategory?: string; summary?: string }[]
): ServiceItem[] {
  return items.map((item, idx) => ({
    id: `${vertical}-${idx + 1}`,
    vertical,
    subCategory: item.subCategory,
    number: idx + 1,
    title: item.title,
    summary:
      item.summary ??
      `Dedicated advisory, documentation, and implementation support for ${item.title} delivered by TiyaSo Advisory specialists.`,
    featured: idx < 6,
    active: true,
    createdAt: SEED_DATE,
    updatedAt: SEED_DATE,
  }));
}

const BUSINESS_GROWTH_TITLES: { title: string; subCategory: string }[] = [
  { title: 'Business Startup Consulting', subCategory: 'Registration & Strategy' },
  { title: 'Business Plan & Project Report', subCategory: 'Registration & Strategy' },
  { title: 'Business Registration Assistance', subCategory: 'Registration & Strategy' },
  { title: 'Company & LLP Registration Support', subCategory: 'Registration & Strategy' },
  { title: 'MSME / Udyam Registration', subCategory: 'Registration & Strategy' },
  { title: 'GST Registration & Compliance Support', subCategory: 'Registration & Strategy' },
  { title: 'Startup India Registration Support', subCategory: 'Registration & Strategy' },
  { title: 'Business Model Development', subCategory: 'Research & Expansion' },
  { title: 'Market Research & Analysis', subCategory: 'Research & Expansion' },
  { title: 'Competitor Analysis', subCategory: 'Research & Expansion' },
  { title: 'Business Expansion Planning', subCategory: 'Research & Expansion' },
  { title: 'Franchise Business Consulting', subCategory: 'Research & Expansion' },
  { title: 'Franchise Model Development', subCategory: 'Research & Expansion' },
  { title: 'Business Funding & Loan Assistance', subCategory: 'Finance & Funding' },
  { title: 'Investor Pitch Deck Preparation', subCategory: 'Finance & Funding' },
  { title: 'Financial Planning & Budgeting', subCategory: 'Finance & Funding' },
  { title: 'Brand Development & Positioning', subCategory: 'Brand & Digital Growth' },
  { title: 'Logo & Corporate Identity Design', subCategory: 'Brand & Digital Growth' },
  { title: 'Website Development', subCategory: 'Brand & Digital Growth' },
  { title: 'E-commerce Website Development', subCategory: 'Brand & Digital Growth' },
  { title: 'Digital Marketing', subCategory: 'Brand & Digital Growth' },
  { title: 'Social Media Management', subCategory: 'Brand & Digital Growth' },
  { title: 'Google Business Profile Setup', subCategory: 'Brand & Digital Growth' },
  { title: 'SEO & Online Promotion', subCategory: 'Brand & Digital Growth' },
  { title: 'Lead Generation Services', subCategory: 'Brand & Digital Growth' },
  { title: 'Sales & Marketing Strategy', subCategory: 'Operations & Management' },
  { title: 'CRM Setup & Management', subCategory: 'Operations & Management' },
  { title: 'Business Automation', subCategory: 'Operations & Management' },
  { title: 'HR & Staff Recruitment Support', subCategory: 'Operations & Management' },
  { title: 'Business Process Management', subCategory: 'Operations & Management' },
  { title: 'Company Profile & Brochure Design', subCategory: 'Operations & Management' },
  { title: 'Corporate Presentation Development', subCategory: 'Operations & Management' },
  { title: 'Business Training & Development', subCategory: 'Operations & Management' },
  { title: 'Business Management Consulting', subCategory: 'Operations & Management' },
  // Brand & Digital Additions
  { title: 'Amazon Seller Product Listing Setup', subCategory: 'Brand & Digital Growth' },
  { title: 'Promotional & AI Marketing Video Creation', subCategory: 'Brand & Digital Growth' },
  { title: 'Official Business Email ID Setup', subCategory: 'Brand & Digital Growth' },
  { title: 'Business Visiting Card & QR Code Design', subCategory: 'Brand & Digital Growth' },
  // GST Filings, Appeals & Refunds
  { title: 'GSTR-1 Monthly & IFF Return Filing', subCategory: 'GST Filings, Appeals & Refunds' },
  { title: 'GSTR-3B Monthly & Nil Return Filing', subCategory: 'GST Filings, Appeals & Refunds' },
  { title: 'GST Composition Scheme Return & GSTR-4 Annual Return', subCategory: 'GST Filings, Appeals & Refunds' },
  { title: 'GST Scheme Conversion (Composition & Regular)', subCategory: 'GST Filings, Appeals & Refunds' },
  { title: 'GST E-Commerce Return Filing (GSTR-8)', subCategory: 'GST Filings, Appeals & Refunds' },
  { title: 'GST Final Return (GSTR-10) & GST Surrender', subCategory: 'GST Filings, Appeals & Refunds' },
  { title: 'GST Amendment & Application Correction', subCategory: 'GST Filings, Appeals & Refunds' },
  { title: 'GST ITC Reconciliation & Mismatch Correction', subCategory: 'GST Filings, Appeals & Refunds' },
  { title: 'GST ITC Refund, Cash Ledger & TDS Refund Claim', subCategory: 'GST Filings, Appeals & Refunds' },
  { title: 'GST Notice Reply & ASMT-10 Compliance', subCategory: 'GST Filings, Appeals & Refunds' },
  { title: 'GST Appeal Application (APL-01)', subCategory: 'GST Filings, Appeals & Refunds' },
  { title: 'GST Registration Revocation', subCategory: 'GST Filings, Appeals & Refunds' },
  { title: 'GST LUT Filing (Exports)', subCategory: 'GST Filings, Appeals & Refunds' },
  { title: 'E-Way Bill Registration & Generation', subCategory: 'GST Filings, Appeals & Refunds' },
  { title: 'GST Invoice Preparation & PMT-06 Challan Creation', subCategory: 'GST Filings, Appeals & Refunds' },
  // Income Tax, ITR & Audit
  { title: 'ITR-1 Filing (Salaried & Other Income)', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'ITR-2 Filing (Individual & HUF — Capital Gains & Other Income)', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'ITR-3 Filing (Individual & HUF Business / Profession)', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'ITR-4 Filing (Presumptive Business / Profession Income)', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'ITR-5 Filing (LLP & Partnership Firm)', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'ITR-6 Filing (Private Limited & Limited Company)', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'Revised, Updated & Previous Year ITR Filing', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'Income Tax Computation & Form 10E / Form 10-IEA Filing', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'Advance Tax Calculation & Filing', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'ITR Notice Reply, Defective Return u/s 139(9) & Demand Response', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'ITR Tax Adjustment, TDS & TCS Refund Claim', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'Quarterly TDS & TCS Return Filing', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'Form 26QB Property TDS Return & Challan', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'Income Tax Audit Services', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'Income Tax Portal Profile Update', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'PAN Card Application, Aadhaar Linking & Surrender', subCategory: 'Income Tax, ITR & Audit' },
  { title: 'TAN Registration & Application', subCategory: 'Income Tax, ITR & Audit' },
  // Accounting, CA Certification & Financial Reports
  { title: 'Bookkeeping & Accounting Support (Turnover-Based)', subCategory: 'Accounting, CA Certification & Financial Reports' },
  { title: 'Balance Sheet & Profit & Loss Account Preparation', subCategory: 'Accounting, CA Certification & Financial Reports' },
  { title: 'CA Certification & Certified Balance Sheet', subCategory: 'Accounting, CA Certification & Financial Reports' },
  { title: 'Projected & Estimated Balance Sheet (Multi-Year)', subCategory: 'Accounting, CA Certification & Financial Reports' },
  { title: 'CMA Report & DSCR Financial Analysis', subCategory: 'Accounting, CA Certification & Financial Reports' },
  { title: 'Net Worth & Asset-Liability Statement Certification', subCategory: 'Accounting, CA Certification & Financial Reports' },
  { title: 'Stock Statement Preparation', subCategory: 'Accounting, CA Certification & Financial Reports' },
  { title: 'Annexure-VIB Documentation', subCategory: 'Accounting, CA Certification & Financial Reports' },
  { title: 'Hydroponic Project DPR Preparation', subCategory: 'Accounting, CA Certification & Financial Reports' },
  // Company Law, MCA & ROC Compliance
  { title: 'One Person Company (OPC) Registration (Pan-India)', subCategory: 'Company Law, MCA & ROC Compliance' },
  { title: 'Partnership Firm Registration & Partnership Deed', subCategory: 'Company Law, MCA & ROC Compliance' },
  { title: 'MCA RUN Name Reservation Form', subCategory: 'Company Law, MCA & ROC Compliance' },
  { title: 'Director Identification Number (DIN) Application & Amendment', subCategory: 'Company Law, MCA & ROC Compliance' },
  { title: 'Director KYC (DIR-3 KYC) Filing', subCategory: 'Company Law, MCA & ROC Compliance' },
  { title: 'Appointment & Resignation of Directors', subCategory: 'Company Law, MCA & ROC Compliance' },
  { title: 'Company Name Change, Registered Address Change & Alteration (MCA)', subCategory: 'Company Law, MCA & ROC Compliance' },
  { title: 'Auditor Appointment (Form ADT-1)', subCategory: 'Company Law, MCA & ROC Compliance' },
  { title: 'Annual ROC Filing, Statutory Audit (AOC-4 & MGT-7) & Form DPT-3', subCategory: 'Company Law, MCA & ROC Compliance' },
  { title: 'Cancellation / Strike-Off of Private Limited Company', subCategory: 'Company Law, MCA & ROC Compliance' },
  { title: 'Winding Up / Closure of LLP', subCategory: 'Company Law, MCA & ROC Compliance' },
  // Licenses, Registrations, PF/ESI & IP
  { title: 'Trademark Registration & Objection Reply', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'Digital Signature Certificate (Class 3 & DGFT DSC)', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'FSSAI Registration, License, Modification & Annual Return', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'Import Export Code (IEC) Registration & Amendment', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'GeM (Government e-Marketplace) Registration', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'ONDC Seller Network Registration', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'Shop & Establishment Act Registration (Pan-India)', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'Trade License Registration (Pan-India)', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'Professional Tax Registration', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'EPF & ESI Registration, Amendment & Cancellation', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'PF Monthly Return Filing, Employee Onboarding & Pension Withdrawal', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'e-Shram Card Registration', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'Mudra Loan & Hand-Holding Agency Application', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'Promoter Registration (IHP & OFP)', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'Transport ID & UPPCL Utility Registration', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'Rent Agreement Drafting', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'Passport Application Assistance (Adult & Minor)', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  { title: 'Banking Setup, HDFC CSP & Travel / IRCTC Dongle Assistance', subCategory: 'Licenses, Registrations, PF/ESI & IP' },
  // ISO Certifications & Quality Standards
  { title: 'ISO 9001:2015 (QMS) Quality Management Certification', subCategory: 'ISO Certifications & Quality Standards' },
  { title: 'ISO 14001 (EMS) Environmental Management Certification', subCategory: 'ISO Certifications & Quality Standards' },
  { title: 'ISO 22001 (FSMS) Food Safety Management Certification', subCategory: 'ISO Certifications & Quality Standards' },
  { title: 'ISO 27001 (ISMS) Information Security Certification', subCategory: 'ISO Certifications & Quality Standards' },
  { title: 'ISO 45001:2018 & OHSAS 18001 Occupational Health & Safety Certification', subCategory: 'ISO Certifications & Quality Standards' },
  { title: 'ISO 13485 Medical Device Quality Certification', subCategory: 'ISO Certifications & Quality Standards' },
  { title: 'ISO PCI DSS Payment Security Certification', subCategory: 'ISO Certifications & Quality Standards' },
];

const PLAY_SCHOOL_TITLES: { title: string; subCategory: string }[] = [
  { title: 'Play School Startup Consulting', subCategory: 'Planning & Franchise' },
  { title: 'Preschool Business Planning', subCategory: 'Planning & Franchise' },
  { title: 'Play School Project Report', subCategory: 'Planning & Franchise' },
  { title: 'Preschool Franchise Consulting', subCategory: 'Planning & Franchise' },
  { title: 'Play School Franchise Model Development', subCategory: 'Planning & Franchise' },
  { title: 'School Name & Brand Development', subCategory: 'Planning & Franchise' },
  { title: 'Logo & School Identity Design', subCategory: 'Planning & Franchise' },
  { title: 'Location & Market Feasibility Study', subCategory: 'Planning & Franchise' },
  { title: 'School Space Planning', subCategory: 'Infrastructure & Safety' },
  { title: 'Classroom Interior Designing', subCategory: 'Infrastructure & Safety' },
  { title: 'Preschool Furniture Planning', subCategory: 'Infrastructure & Safety' },
  { title: 'Educational Toys & Equipment', subCategory: 'Infrastructure & Safety' },
  { title: 'Montessori Material Setup', subCategory: 'Infrastructure & Safety' },
  { title: 'Smart Classroom Setup', subCategory: 'Infrastructure & Safety' },
  { title: 'Indoor & Outdoor Play Area Planning', subCategory: 'Infrastructure & Safety' },
  { title: 'Safety & Security Planning', subCategory: 'Infrastructure & Safety' },
  { title: 'CCTV Installation Planning', subCategory: 'Infrastructure & Safety' },
  { title: 'School Reception & Office Setup', subCategory: 'Infrastructure & Safety' },
  { title: 'Library & Activity Room Setup', subCategory: 'Infrastructure & Safety' },
  { title: 'Curriculum Planning', subCategory: 'Academics & Staffing' },
  { title: 'Montessori Curriculum Support', subCategory: 'Academics & Staffing' },
  { title: 'Nursery, LKG & UKG Study Material', subCategory: 'Academics & Staffing' },
  { title: 'Worksheets & Activity Books', subCategory: 'Academics & Staffing' },
  { title: 'School Admission Kit Design', subCategory: 'Academics & Staffing' },
  { title: 'Student ID Card & Diary Design', subCategory: 'Academics & Staffing' },
  { title: 'Teacher Training Support', subCategory: 'Academics & Staffing' },
  { title: 'Staff Recruitment Assistance', subCategory: 'Academics & Staffing' },
  { title: 'School Uniform Designing', subCategory: 'Academics & Staffing' },
  { title: 'Parent Communication System', subCategory: 'Technology & Admissions' },
  { title: 'School ERP / Management Software', subCategory: 'Technology & Admissions' },
  { title: 'Fee Management System', subCategory: 'Technology & Admissions' },
  { title: 'Admission & Enquiry Management', subCategory: 'Technology & Admissions' },
  { title: 'School Website Development', subCategory: 'Technology & Admissions' },
  { title: 'Digital Marketing & Promotion', subCategory: 'Technology & Admissions' },
  { title: 'Google Business Profile Setup', subCategory: 'Technology & Admissions' },
  { title: 'School Banner, Poster & Brochure', subCategory: 'Technology & Admissions' },
  { title: 'Admission Campaign Management', subCategory: 'Technology & Admissions' },
  { title: 'School Launch Event Management', subCategory: 'Technology & Admissions' },
  { title: 'Play School Operational Support', subCategory: 'Technology & Admissions' },
  { title: 'Annual Growth & Expansion Consulting', subCategory: 'Technology & Admissions' },
];

const ELECTION_CAMPAIGN_TITLES: { title: string; subCategory: string }[] = [
  { title: 'Election Campaign Strategy', subCategory: 'Research & Strategy' },
  { title: 'Political Consulting Services', subCategory: 'Research & Strategy' },
  { title: 'Candidate Branding & Positioning', subCategory: 'Research & Strategy' },
  { title: 'Political Image Building', subCategory: 'Research & Strategy' },
  { title: 'Constituency Research & Analysis', subCategory: 'Research & Strategy' },
  { title: 'Public Opinion Survey', subCategory: 'Research & Strategy' },
  { title: 'Pre-Election Survey', subCategory: 'Research & Strategy' },
  { title: 'Voter Feedback Collection', subCategory: 'Research & Strategy' },
  { title: 'Booth-Level Campaign Planning', subCategory: 'Research & Strategy' },
  { title: 'Constituency Development Report', subCategory: 'Research & Strategy' },
  { title: 'Election Manifesto Preparation', subCategory: 'Creative & Branding' },
  { title: 'Candidate Profile Development', subCategory: 'Creative & Branding' },
  { title: 'Political Party Profile Design', subCategory: 'Creative & Branding' },
  { title: 'Election Campaign Logo Design', subCategory: 'Creative & Branding' },
  { title: 'Campaign Slogan & Theme Development', subCategory: 'Creative & Branding' },
  { title: 'Poster & Banner Designing', subCategory: 'Creative & Branding' },
  { title: 'Pamphlet & Leaflet Designing', subCategory: 'Creative & Branding' },
  { title: 'Election Brochure Design', subCategory: 'Creative & Branding' },
  { title: 'Candidate Photo & Video Shoot', subCategory: 'Creative & Branding' },
  { title: 'Campaign Video Production', subCategory: 'Creative & Branding' },
  { title: 'Social Media Campaign Management', subCategory: 'Digital & Media Outreach' },
  { title: 'Facebook Page Management', subCategory: 'Digital & Media Outreach' },
  { title: 'Instagram Campaign Management', subCategory: 'Digital & Media Outreach' },
  { title: 'YouTube Channel Management', subCategory: 'Digital & Media Outreach' },
  { title: 'WhatsApp Communication Management', subCategory: 'Digital & Media Outreach' },
  { title: 'Digital Advertisement Management', subCategory: 'Digital & Media Outreach' },
  { title: 'Campaign Website Development', subCategory: 'Digital & Media Outreach' },
  { title: 'Candidate Website Development', subCategory: 'Digital & Media Outreach' },
  { title: 'Public Relations Management', subCategory: 'Digital & Media Outreach' },
  { title: 'Press Release & Media Coordination', subCategory: 'Digital & Media Outreach' },
  { title: 'Rally & Public Meeting Management', subCategory: 'Field & War Room Operations' },
  { title: 'Roadshow Management', subCategory: 'Field & War Room Operations' },
  { title: 'Public Outreach Programme', subCategory: 'Field & War Room Operations' },
  { title: 'Volunteer Management', subCategory: 'Field & War Room Operations' },
  { title: 'Campaign Team Formation', subCategory: 'Field & War Room Operations' },
  { title: 'Door-to-Door Campaign Planning', subCategory: 'Field & War Room Operations' },
  { title: 'Voter Awareness Programme', subCategory: 'Field & War Room Operations' },
  { title: 'Campaign Call Centre Setup', subCategory: 'Field & War Room Operations' },
  { title: 'Campaign War Room Setup', subCategory: 'Field & War Room Operations' },
  { title: 'Election Day Coordination', subCategory: 'Field & War Room Operations' },
  { title: 'Campaign Performance Monitoring', subCategory: 'Field & War Room Operations' },
  { title: 'Post-Election Performance Analysis', subCategory: 'Field & War Room Operations' },
];

const NGO_GROWTH_TITLES: { title: string; subCategory: string }[] = [
  // A. NGO Registration & Documentation (1-14)
  { title: 'NGO Registration Consulting', subCategory: 'A. NGO Registration & Documentation' },
  { title: 'Trust Registration Assistance', subCategory: 'A. NGO Registration & Documentation' },
  { title: 'Society Registration Assistance', subCategory: 'A. NGO Registration & Documentation' },
  { title: 'Section 8 Company Registration', subCategory: 'A. NGO Registration & Documentation' },
  { title: 'NGO PAN & TAN Assistance', subCategory: 'A. NGO Registration & Documentation' },
  { title: 'NGO 12A Registration Assistance', subCategory: 'A. NGO Registration & Documentation' },
  { title: 'NGO 80G Registration Assistance', subCategory: 'A. NGO Registration & Documentation' },
  { title: 'NGO DARPAN Registration', subCategory: 'A. NGO Registration & Documentation' },
  { title: 'CSR-1 Registration Assistance', subCategory: 'A. NGO Registration & Documentation' },
  { title: 'NGO TAN & Other Documentation', subCategory: 'A. NGO Registration & Documentation' },
  { title: 'FCRA Registration / Prior Permission Guidance', subCategory: 'A. NGO Registration & Documentation' },
  { title: 'NGO Website & Domain Setup', subCategory: 'A. NGO Registration & Documentation' },
  { title: 'NGO Profile & Brochure Designing', subCategory: 'A. NGO Registration & Documentation' },
  { title: 'NGO Document Management Support', subCategory: 'A. NGO Registration & Documentation' },
  // B. CSR Funding & Corporate Grants (15-26)
  { title: 'CSR Funding Consultancy', subCategory: 'B. CSR Funding & Corporate Grants' },
  { title: 'CSR Company Research', subCategory: 'B. CSR Funding & Corporate Grants' },
  { title: 'CSR Proposal Preparation', subCategory: 'B. CSR Funding & Corporate Grants' },
  { title: 'Detailed Project Report (DPR)', subCategory: 'B. CSR Funding & Corporate Grants' },
  { title: 'Project Budget Preparation', subCategory: 'B. CSR Funding & Corporate Grants' },
  { title: 'Project Concept Note Writing', subCategory: 'B. CSR Funding & Corporate Grants' },
  { title: 'CSR Application Assistance', subCategory: 'B. CSR Funding & Corporate Grants' },
  { title: 'Corporate Donor Identification', subCategory: 'B. CSR Funding & Corporate Grants' },
  { title: 'CSR Partnership Development', subCategory: 'B. CSR Funding & Corporate Grants' },
  { title: 'Funding Application Documentation', subCategory: 'B. CSR Funding & Corporate Grants' },
  { title: 'CSR Project Presentation', subCategory: 'B. CSR Funding & Corporate Grants' },
  { title: 'Project Submission & Follow-up Support', subCategory: 'B. CSR Funding & Corporate Grants' },
  // C. Government Grants & Funding (27-38)
  { title: 'Government Grant Consultancy', subCategory: 'C. Government Grants & Funding' },
  { title: 'Central Government Scheme Research', subCategory: 'C. Government Grants & Funding' },
  { title: 'State Government Scheme Research', subCategory: 'C. Government Grants & Funding' },
  { title: 'Grant Application Assistance', subCategory: 'C. Government Grants & Funding' },
  { title: 'E-Anudaan Application Support', subCategory: 'C. Government Grants & Funding' },
  { title: 'Ministry Scheme Application Support', subCategory: 'C. Government Grants & Funding' },
  { title: 'Education Project Funding Support', subCategory: 'C. Government Grants & Funding' },
  { title: 'Women Empowerment Project Funding', subCategory: 'C. Government Grants & Funding' },
  { title: 'Skill Development Project Funding', subCategory: 'C. Government Grants & Funding' },
  { title: 'Rural Development Project Funding', subCategory: 'C. Government Grants & Funding' },
  { title: 'Health & Medical Project Funding', subCategory: 'C. Government Grants & Funding' },
  { title: 'Environmental Project Funding', subCategory: 'C. Government Grants & Funding' },
  // D. NGO Management & Compliance (39-50)
  { title: 'NGO Annual Compliance Support', subCategory: 'D. NGO Management & Compliance' },
  { title: 'NGO Accounting Support', subCategory: 'D. NGO Management & Compliance' },
  { title: 'Audit & ITR Coordination', subCategory: 'D. NGO Management & Compliance' },
  { title: 'ITR-7 Filing (Trust, Society & Section 8 NGO)', subCategory: 'D. NGO Management & Compliance' },
  { title: 'Annual Report Preparation', subCategory: 'D. NGO Management & Compliance' },
  { title: 'Activity Report Preparation', subCategory: 'D. NGO Management & Compliance' },
  { title: 'Utilization Certificate Support', subCategory: 'D. NGO Management & Compliance' },
  { title: 'Project Documentation', subCategory: 'D. NGO Management & Compliance' },
  { title: 'NGO Board Meeting Documentation', subCategory: 'D. NGO Management & Compliance' },
  { title: 'Members & Volunteer Management', subCategory: 'D. NGO Management & Compliance' },
  { title: 'NGO Governance Consulting', subCategory: 'D. NGO Management & Compliance' },
  { title: 'Impact Assessment & Evaluation', subCategory: 'D. NGO Management & Compliance' },
  { title: 'Monitoring & Evaluation Framework', subCategory: 'D. NGO Management & Compliance' },
  // E. NGO Branding & Digital Growth (51-64)
  { title: 'NGO Website Development', subCategory: 'E. NGO Branding & Digital Growth' },
  { title: 'NGO Logo & Branding', subCategory: 'E. NGO Branding & Digital Growth' },
  { title: 'NGO Social Media Management', subCategory: 'E. NGO Branding & Digital Growth' },
  { title: 'NGO Digital Marketing', subCategory: 'E. NGO Branding & Digital Growth' },
  { title: 'Online Donation System Setup', subCategory: 'E. NGO Branding & Digital Growth' },
  { title: 'Payment Gateway Integration', subCategory: 'E. NGO Branding & Digital Growth' },
  { title: 'Fundraising Campaign Planning', subCategory: 'E. NGO Branding & Digital Growth' },
  { title: 'Donation Poster & Creative Design', subCategory: 'E. NGO Branding & Digital Growth' },
  { title: 'NGO Project Video Production', subCategory: 'E. NGO Branding & Digital Growth' },
  { title: 'NGO Success Story Development', subCategory: 'E. NGO Branding & Digital Growth' },
  { title: 'Donor Relationship Management', subCategory: 'E. NGO Branding & Digital Growth' },
  { title: 'Volunteer Recruitment Campaign', subCategory: 'E. NGO Branding & Digital Growth' },
  { title: 'NGO Public Relations', subCategory: 'E. NGO Branding & Digital Growth' },
  { title: 'NGO Online Visibility & SEO', subCategory: 'E. NGO Branding & Digital Growth' },
  // F. NGO Training & Development (65-73)
  { title: 'NGO Capacity Building', subCategory: 'F. NGO Training & Development' },
  { title: 'NGO Management Training', subCategory: 'F. NGO Training & Development' },
  { title: 'Fundraising Training', subCategory: 'F. NGO Training & Development' },
  { title: 'CSR Proposal Writing Training', subCategory: 'F. NGO Training & Development' },
  { title: 'Project Management Training', subCategory: 'F. NGO Training & Development' },
  { title: 'Documentation Training', subCategory: 'F. NGO Training & Development' },
  { title: 'Digital Skills Training', subCategory: 'F. NGO Training & Development' },
  { title: 'Volunteer Training', subCategory: 'F. NGO Training & Development' },
  { title: 'NGO Leadership Development', subCategory: 'F. NGO Training & Development' },
];

export const INITIAL_SERVICES: ServiceItem[] = [
  ...buildVerticalServices('business-growth', BUSINESS_GROWTH_TITLES),
  ...buildVerticalServices('play-school', PLAY_SCHOOL_TITLES),
  ...buildVerticalServices('election-campaign', ELECTION_CAMPAIGN_TITLES),
  ...buildVerticalServices('ngo-growth', NGO_GROWTH_TITLES),
];

export const INITIAL_BLOG_POSTS: BlogPost[] = [
  {
    id: 'blog-csr-readiness-2026',
    title: 'CSR-1, 12A, and 80G Readiness Checklist for Indian Nonprofits in 2026',
    slug: 'csr-1-12a-80g-readiness-checklist',
    category: 'NGO Growth',
    author: 'Ananya Verma',
    authorRole: 'Principal NGO Advisor, TiyaSo Advisory Consultation',
    seoTitle: 'CSR-1, 12A & 80G Readiness Checklist for Indian NGOs | TiyaSo Advisory',
    seoDescription:
      'Complete CSR-1, 12A, 80G, DARPAN, and DPR preparation checklist for Indian Trusts, Societies, and Section 8 NGOs seeking corporate CSR funding and grants.',
    excerpt:
      'A practical compliance roadmap covering DARPAN registration, audited utilization certificates, and DPR budgeting standards expected by corporate CSR boards.',
    content: `Securing institutional CSR funding in India requires far more than a compelling field story. Corporate CSR committees evaluate three pillars before approving grants: statutory hygiene, outcome measurability, and financial auditability.

## 1. Mandatory Statutory Baseline for Corporate CSR Eligibility
Ensure your Trust, Society, or Section 8 Company maintains valid Section 12A and 80G renewals under the Income Tax Act, an active NITI Aayog NGO DARPAN ID, and Form CSR-1 filed with the Ministry of Corporate Affairs (MCA). Missing renewals or mismatched PAN/entity names across portals are the single most common reason proposals are screened out early.

### Documents Corporate Due-Diligence Teams Request First
- Valid registration certificate (Trust Deed, Society Registration, or Section 8 Certificate of Incorporation)
- Current 12A and 80G approval orders along with Form 10BD/10BE filing discipline
- MCA Form CSR-1 acknowledgement and last 3 years of audited financial statements (where applicable)

## 2. Structuring a Decision-Ready Detailed Project Report (DPR)
A Detailed Project Report (DPR) should present unit economics clearly — cost per beneficiary, quarterly milestones, risk controls, local implementation staffing, and independent impact metrics aligned with Schedule VII priorities of the Companies Act, 2013.

## 3. Governance, Utilization Certificates & Grant Continuity
Maintain quarterly board minutes, clean project-wise accounting ledgers, and timely Utilization Certificates (UCs) certified by a Chartered Accountant. At TiyaSo Advisory Consultation, our NGO Growth desk walks trustees through end-to-end documentation, CSR proposal writing, and government grant alignment.`,
    coverImage: IMG_NGO,
    coverAlt: 'Indian NGO leadership and community coordinators reviewing CSR project documentation and grant plans',
    readTimeMinutes: 5,
    published: true,
    publishedAt: '2026-11-18T10:00:00.000Z',
    updatedAt: '2026-11-26T09:00:00.000Z',
    relatedVertical: 'ngo-growth',
    references: [
      'Companies Act, 2013 — Section 135 & Schedule VII CSR Framework (Ministry of Corporate Affairs, Government of India)',
      'Income Tax Act, 1961 — Sections 12AB & 80G Charitable Registration & Renewal Guidelines',
      'NITI Aayog NGO-DARPAN Portal Registration Standards',
    ],
    faqs: [
      {
        question: 'Is Form CSR-1 mandatory before receiving corporate CSR funds in India?',
        answer:
          'Yes. Implementing agencies (Registered Trusts, Societies, or Section 8 Companies) must file Form CSR-1 on the MCA portal to obtain a unique CSR registration number before undertaking CSR-funded projects for Indian corporates.',
      },
      {
        question: 'What is the difference between 12A/80G registration and DPR preparation?',
        answer:
          '12A and 80G establish tax-exemption and donor-deduction eligibility, whereas a Detailed Project Report (DPR) is the operational and financial blueprint corporate CSR boards use to evaluate project budgets, beneficiary outcomes, and monitoring milestones.',
      },
    ],
  },
  {
    id: 'blog-playschool-launch-blueprint',
    title: 'How to Plan a High-Trust Montessori Play School Campus in 90 Days',
    slug: 'plan-montessori-play-school-90-days',
    category: 'Play School Setup',
    author: 'Rajeshwari Kulkarni',
    authorRole: 'Early Education Practice Lead, TiyaSo Advisory Consultation',
    seoTitle: 'How to Start a Montessori Play School in India (90-Day Guide) — TiyaSo',
    seoDescription:
      'Step-by-step guide to starting a Play School or Montessori campus in India: catchment feasibility, child-safe interiors, NEP curriculum, ERP, and admission marketing.',
    excerpt:
      'From catchment feasibility and child-safe furniture spacing to Montessori kit curation and pre-launch parent outreach that fills your inaugural batch.',
    content: `Opening a successful preschool in India begins well before interior carpentry starts. Catchment mapping — analyzing young-family household density within a 2.5 km radius, competing fee bands, and safe drop-off accessibility — determines long-term occupancy and payback speed.

## Phase-by-Phase 90-Day Play School Execution Roadmap

### Weeks 1–3: Feasibility, Brand Architecture & Safety Zoning
Complete a local market feasibility study, unit-economics project report, independent brand or preschool franchise evaluation, space zoning (classrooms, play zone, reception, infirmary), and CCTV/fire-safety layout planning.

### Weeks 4–7: Child-Safe Interiors & Montessori Learning Kits
Execute non-toxic, rounded-edge classroom interiors, anti-skid flooring, Montessori sensory/practical-life material procurement, and NEP-aligned Nursery, LKG, and UKG curriculum and worksheet kits.

### Weeks 8–10: Faculty Training & School ERP Configuration
Recruit early-childhood educators, run hands-on Montessori pedagogy and child-safety workshops, and configure School ERP software for fee billing, attendance, and parent communication.

### Weeks 11–13: Local Admission Marketing & Open House Launch
Optimize your Google Business Profile, launch hyper-local parent outreach campaigns, train the admission counseling desk, and host weekend campus orientation events.

## Independent Preschool vs. Preschool Franchise
Founders with strong local visibility often prefer launching an independent preschool brand to avoid ongoing royalties, while first-time investors may compare structured franchise models. TiyaSo Advisory provides turnkey project oversight so founders launch on schedule with full operational readiness.`,
    coverImage: IMG_PLAYSCHOOL,
    coverAlt: 'Bright contemporary Montessori play school classroom with birch child-safe furniture and learning stations',
    readTimeMinutes: 6,
    published: true,
    publishedAt: '2026-11-12T10:00:00.000Z',
    updatedAt: '2026-11-26T09:00:00.000Z',
    relatedVertical: 'play-school',
    references: [
      'National Education Policy (NEP) 2020 — Foundational Stage & Early Childhood Care and Education (ECCE) Framework',
      'National Commission for Protection of Child Rights (NCPCR) — Regulatory Guidelines for Private Play Schools',
    ],
    faqs: [
      {
        question: 'How much area is generally recommended to start a Montessori play school in India?',
        answer:
          'Most neighborhood play schools start effectively in 1,500 to 3,500 sq. ft. of well-ventilated ground-floor or low-rise space with dedicated indoor activity zones, child-safe washrooms, and safe parent pickup access, subject to local municipal and state norms.',
      },
      {
        question: 'Can TiyaSo Advisory help launch an independent preschool without paying franchise royalties?',
        answer:
          'Yes. Our Play School Setup vertical delivers complete brand identity, Montessori curriculum, classroom interior design, teacher training, and admission marketing so you own 100% of your preschool brand.',
      },
    ],
  },
  {
    id: 'blog-msme-franchise-scaling',
    title: 'Converting a Profitable Single-Unit MSME Into a Scalable Franchise Model',
    slug: 'converting-msme-into-franchise-model',
    category: 'Business Growth',
    author: 'Vikramaditya Mehta',
    authorRole: 'Corporate Strategy Partner, TiyaSo Advisory Consultation',
    seoTitle: 'MSME to Franchise Model Consulting Guide in India | TiyaSo Advisory',
    seoDescription:
      'Learn the unit economics, SOP manuals, LLP/Company structuring, trademark protection, and CRM automation needed to franchise a profitable MSME across India.',
    excerpt:
      'Unit-economics validation, SOP codification, brand governance, and CRM automation required before onboarding your first five franchise partners.',
    content: `Many profitable Indian businesses attempt franchising prematurely — before documenting repeatable operating procedures or verifying realistic franchisee payback periods. Sustainable franchise networks are engineered on standardized unit economics rather than ad-hoc expansion.

## Four Foundations Required Before Onboarding Franchise Partners

### 1. Verified Unit Economics & Bankable Financial Model
Demonstrate consistent store-level contribution margins and a realistic payback horizon backed by at least 12 months of audited financial records and clear capital-expenditure budgets.

### 2. Operations Manual, SOPs & Training Architecture
Codify vendor sourcing, staff hiring criteria, quality audits, inventory controls, and daily service workflows so a new partner can replicate quality without founder dependency.

### 3. Corporate Structuring, Statutory Registrations & Brand Protection
Ensure clean Company or LLP incorporation, MSME/Udyam and GST compliance, trademark registration, and transparent franchise disclosure and royalty frameworks.

### 4. Centralized Digital Marketing & CRM Lead Engine
Equip every outlet with unified brand positioning, local Google Business Profile governance, SEO, and CRM pipeline tracking so franchisees receive measurable customer acquisition support.

## Preparing Your Expansion Roadmap
Our Business Growth vertical prepares investor-grade business plans, franchise manuals, pitch decks, and multi-city expansion roadmaps tailored to Indian tier-1 and tier-2 markets.`,
    coverImage: IMG_BUSINESS,
    coverAlt: 'Corporate strategy advisors reviewing MSME franchise expansion models and financial plans in a boardroom',
    readTimeMinutes: 4,
    published: true,
    publishedAt: '2026-11-06T10:00:00.000Z',
    updatedAt: '2026-11-26T09:00:00.000Z',
    relatedVertical: 'business-growth',
    references: [
      'Ministry of Micro, Small & Medium Enterprises (MSME) — Udyam Registration & Enterprise Classification Norms',
      'DPIIT Startup India Recognition Framework',
    ],
    faqs: [
      {
        question: 'When is a single-unit MSME ready to franchise in India?',
        answer:
          'A business is typically ready when it has a proven profitable flagship unit, documented Standard Operating Procedures (SOPs), protected brand identity, and clear unit economics showing viable ROI for franchise partners.',
      },
      {
        question: 'Does TiyaSo Advisory also assist with project reports and business registrations?',
        answer:
          'Yes. Alongside franchise model development, our Business Growth desk handles Company/LLP registration, MSME/Udyam, GST, Startup India registration, bankable project reports, and CRM setup.',
      },
    ],
  },
  {
    id: 'blog-booth-analytics-ethics',
    title: 'Data-Disciplined Booth Management & Statutory Compliance in Modern Campaigns',
    slug: 'booth-management-statutory-compliance',
    category: 'Election Campaign',
    author: 'Siddharth Rao',
    authorRole: 'Political Strategy Director, TiyaSo Advisory Consultation',
    seoTitle: 'Booth Management & Election Campaign Compliance Guide India — TiyaSo',
    seoDescription:
      'How structured constituency research, pre-election voter surveys, booth management, and Model Code of Conduct compliance strengthen civic campaigns in India.',
    excerpt:
      'How structured pre-election surveys, constituency development reports, and transparent war-room coordination strengthen civic outreach within electoral norms.',
    content: `Effective civic campaigns rely on listening systematically to voters across every ward and polling booth rather than relying on informal assumptions. Research-backed communication connects candidate vision directly to local development realities.

## Constituency Research & Evidence-Based Manifesto Design
Structured pre-election surveys and demographic reviews identify hyper-local civic priorities — drinking water access, road connectivity, local schooling, sanitation, and primary healthcare — enabling credible, verifiable constituency development reports and manifestos.

## Synchronized Booth Architecture & War Room Discipline
Modern campaign coordination pairs grassroots booth-level volunteer rosters with centralized feedback desks, scheduled town-hall calendars, and bilingual creative communication across digital and print channels.

## Statutory Compliance & Model Code of Conduct Governance
Equally critical is institutional compliance: every digital advertisement, public rally schedule, volunteer communication workflow, and voter outreach initiative must operate strictly under applicable Indian election laws, Election Commission guidelines, the Model Code of Conduct (MCC), statutory advertising permissions, and personal data privacy obligations. TiyaSo Advisory embeds compliance review into every campaign consulting engagement.`,
    coverImage: IMG_ELECTION,
    coverAlt: 'Political consulting team analyzing constituency maps and ward development priorities in a campaign strategy room',
    readTimeMinutes: 5,
    published: true,
    publishedAt: '2026-11-02T10:00:00.000Z',
    updatedAt: '2026-11-26T09:00:00.000Z',
    relatedVertical: 'election-campaign',
    references: [
      'Election Commission of India (ECI) — Model Code of Conduct & Political Advertising Pre-Certification Guidelines',
      'Digital Personal Data Protection Principles for Civic & Public Outreach Communications',
    ],
    faqs: [
      {
        question: 'What does booth-level campaign management include?',
        answer:
          'Booth-level management structures ward and polling-station priority mapping, volunteer training and shift scheduling, voter grievance feedback tracking, and compliant local outreach coordination.',
      },
      {
        question: 'Are TiyaSo Advisory’s election consulting services aligned with election laws?',
        answer:
          'Yes. All election campaign strategy, branding, and digital outreach services strictly operate within applicable Indian electoral laws, the Model Code of Conduct, advertising rules, data privacy norms, and required permissions.',
      },
    ],
  },
  {
    id: 'blog-5',
    slug: 'gst-itr-mca-compliance-calendar-indian-startups-msmes-2026',
    title: 'GST, ITR & MCA ROC Compliance Calendar for Indian Startups and MSMEs (2026–27)',
    category: 'Business Growth',
    author: 'TiyaSo Tax & Corporate Compliance Desk',
    authorRole: 'GST, Income Tax & ROC Advisory Team',
    excerpt:
      'A complete monthly, quarterly, and annual compliance guide covering GSTR-1/3B, TDS/TCS, ITR-1 to ITR-6, MCA AOC-4/MGT-7, DIR-3 KYC, ISO, and Trademark readiness for Indian businesses.',
    content: `Staying compliant with Indian tax and corporate filings is the single strongest foundation for bank loan approvals, government tender eligibility (GeM), and institutional funding. Missing routine GST or ROC deadlines triggers cascading late fees, ITC mismatches, and DIN deactivation.

## Monthly & Quarterly GST Compliance (GSTR-1, GSTR-3B & ITC Reconciliation)

Regular GST-registered businesses must reconcile purchase invoices against GSTR-2B before filing GSTR-3B each month (or quarterly under QRMP/IFF). Timely ITC reconciliation prevents Section 73/74 mismatch notices and keeps cash-ledger refunds unobstructed for exporters filing LUT.

- GSTR-1 / IFF outward supply reporting by the 11th / 13th of the following month
- GSTR-3B summary return & tax payment by the 20th (or 22nd/24th under QRMP)
- Quarterly TDS/TCS return filing and Form 16/16A certificate issuance
- Monthly EPF & ESI payroll compliance filings where employee thresholds apply

## Annual Income Tax (ITR-1 to ITR-6) & Tax Audit Readiness

Choosing the accurate ITR form—ITR-3/ITR-4 for proprietors and professionals, ITR-5 for Partnerships and LLPs, ITR-6 for Private Limited and One Person Companies, and ITR-7 for Trusts, Societies, and Section 8 NGOs—ensures clean assessment and faster TDS refunds. Businesses crossing statutory turnover limits should finalize audited Balance Sheets, Profit & Loss accounts, and CMA/DSCR projections well ahead of filing deadlines.

## MCA / ROC Filings, DIR-3 KYC & Intellectual Property Protection

Every Private Limited Company, OPC, and LLP must complete annual statutory filings—including DIR-3 KYC for all active directors, ADT-1 auditor appointment, DPT-3 return of deposits, and annual financial statements (AOC-4 & MGT-7 / Form 8 & Form 11 for LLPs). Pairing clean ROC compliance with Trademark Registration, MSME Udyam, FSSAI/IEC licensing, and ISO 9001:2015 or ISO 27001 certification dramatically elevates enterprise trust with banks and corporate buyers.`,
    coverImage: IMG_BUSINESS,
    coverAlt: 'Indian business advisors reviewing GST, Income Tax, and MCA ROC annual compliance schedules in an executive boardroom',
    readTimeMinutes: 6,
    published: true,
    publishedAt: '2026-11-22T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    relatedVertical: 'business-growth',
    references: [
      'Central Board of Indirect Taxes and Customs (CBIC) — GST Portal Return Filing Rules',
      'Income Tax Department of India — ITR-1 to ITR-7 & Section 44AB Audit Guidelines',
      'Ministry of Corporate Affairs (MCA V3) — Annual ROC Filing & DIR-3 KYC Norms',
    ],
    faqs: [
      {
        question: 'Which ITR form applies to Private Limited Companies, LLPs, and NGOs in India?',
        answer:
          'Private Limited Companies and One Person Companies (OPC) file ITR-6, Partnerships and LLPs file ITR-5, individuals/proprietors file ITR-1 to ITR-4 depending on income streams, and charitable Trusts, Societies, and Section 8 NGOs file ITR-7.',
      },
      {
        question: 'What happens if DIR-3 KYC or annual ROC filings (AOC-4, MGT-7) are delayed?',
        answer:
          'Late DIR-3 KYC temporarily deactivates a director’s DIN until regularized with penalty, while delayed AOC-4 and MGT-7 filings attract per-day statutory additional fees on the MCA portal and can block bank credit or tender participation.',
      },
      {
        question: 'Does TiyaSo Advisory handle GST notices, appeals (APL-01), and ITC reconciliation?',
        answer:
          'Yes. Our Business Growth & Compliance practice delivers end-to-end GSTR-1/3B filings, ITC reconciliation, ASMT-10 notice replies, GST appeals (APL-01), cancellation revocations, and CA-certified financial reports across India.',
      },
    ],
  },
  {
    id: 'blog-6',
    slug: 'ngo-registration-india-trust-society-section-8-guide',
    title: 'NGO Registration in India: Trust vs Society vs Section 8 + 12A, 80G & CSR-1 Guide',
    category: 'NGO Growth',
    author: 'Sudama (Ankit)',
    authorRole: 'Director, TiyaSo Advisory Consultation (Tiyaso Pvt Ltd)',
    excerpt:
      'Compare Public Charitable Trust, Society, and Section 8 Company structures in India—and follow the exact registration order for DARPAN, 12A, 80G, ITR-7, and MCA CSR-1 funding eligibility.',
    content: `Choosing the right legal entity at inception determines how smoothly your nonprofit secures corporate CSR grants, government funding, and donor trust over the next decade. Before drafting your deed or memorandum, founders should evaluate governance structure, national scale, and regulatory upkeep.

## Comparing Trust, Society, and Section 8 Company in India

- Public Charitable Trust: Ideal for founder-led or family philanthropic initiatives with quick state-level deed registration and streamlined board governance.
- Registered Society: Suited for membership-based community, educational, or district-level welfare organizations (typically requiring 7 founding members).
- Section 8 Company (MCA): Incorporated under the Companies Act, 2013; preferred by corporate CSR committees, institutional foundations, and pan-India impact programs because of standardized national MCA governance.

## Mandatory Registrations After NGO Incorporation

Once your Trust Deed, Society Certificate, or Section 8 Certificate of Incorporation is issued, complete these statutory filings in sequence:

- NGO PAN, TAN & Dedicated Current Bank Account
- NITI Aayog NGO DARPAN Unique ID (mandatory for Central/State E-Anudaan grants)
- Income Tax 12A Registration (exempts surplus charitable income from tax) and 80G Approval (grants tax deduction benefits to Indian donors)
- MCA Form CSR-1 Registration (mandatory for receiving Section 135 Corporate CSR funds)
- Annual ITR-7 Filing, Audited Balance Sheets & Form 10BD/10BE Donor Statements

## Preparing for Corporate CSR & Government Grants

Registrations unlock eligibility, while documentation wins funding. Corporate CSR boards expect a Schedule VII-aligned Detailed Project Report (DPR), baseline beneficiary data, milestone budgets, transparent utilization certificates, and clear third-party impact reporting. TiyaSo Advisory Consultation guides Indian NGOs end to end across all 74 social-sector services—from incorporation to donor outreach.`,
    coverImage: IMG_NGO,
    coverAlt: 'Indian nonprofit founders and CSR consultants reviewing Trust, Society, Section 8, and 12A/80G registration documents',
    readTimeMinutes: 6,
    published: true,
    publishedAt: '2026-11-28T10:00:00.000Z',
    updatedAt: '2026-12-03T10:00:00.000Z',
    relatedVertical: 'ngo-growth',
    references: [
      'Ministry of Corporate Affairs — Companies (CSR Policy) Rules & Section 8 Incorporation',
      'Income Tax Act, 1961 — Sections 12AB, 80G, Form 10BD & ITR-7 Compliance',
      'NITI Aayog — NGO DARPAN Portal & Central Ministry E-Anudaan Grant Framework',
    ],
    faqs: [
      {
        question: 'Which NGO structure is best for receiving Corporate CSR funding in India?',
        answer:
          'All three structures (Trust, Society, and Section 8 Company) are eligible for CSR funding once they hold valid 12A, 80G, and MCA CSR-1 registrations, though Section 8 Companies are frequently favored by large national CSR boards for their standardized MCA governance.',
      },
      {
        question: 'Is NGO DARPAN mandatory before applying for government grants?',
        answer:
          'Yes. A valid NITI Aayog NGO DARPAN Unique ID is mandatory for applying to Central and State ministry grants including E-Anudaan schemes.',
      },
      {
        question: 'Can a newly registered NGO apply for 12A, 80G, and CSR-1 immediately?',
        answer:
          'Yes. Newly registered Trusts, Societies, and Section 8 Companies can apply for provisional 12A and 80G registration immediately after incorporation and PAN issuance, followed by MCA Form CSR-1.',
      },
    ],
  },
];

export const TESTIMONIALS: Testimonial[] = [
  // 01. Business Growth & Development
  {
    id: 'test-biz-1',
    name: 'Devendra Pratap Singh',
    role: 'Managing Director',
    organization: 'Aravalli Agro Foods Pvt Ltd',
    city: 'Jaipur',
    vertical: 'business-growth',
    quote:
      'Before engaging TiyaSo Advisory, our expansion stalled because banks rejected our informal projections. They rebuilt our project report, Startup India filing, and distributor franchise kit from scratch—within seven months we closed our working-capital facility and signed 6 regional franchise partners.',
    outcome: '6 Franchise Outlets Launched in 7 Months',
    metricValue: '6 Outlets',
    metricLabel: 'Regional franchise partners signed after restructuring',
    engagementScope: 'Franchise Model Development & Startup India',
    timeframe: '7 Months',
  },
  {
    id: 'test-biz-2',
    name: 'Karanveer Malhotra',
    role: 'Co-Founder & CEO',
    organization: 'Malhotra Cold-Chain Logistics',
    city: 'Ahmedabad',
    vertical: 'business-growth',
    quote:
      'Our regional warehousing business needed institutional capital but lacked financial controls and CRM visibility. TiyaSo prepared our investor pitch deck, structured our LLP-to-Pvt Ltd conversion, and automated our B2B sales pipeline, helping us secure Rs. 3.2 Cr in growth funding.',
    outcome: 'Rs. 3.2 Cr Growth Capital Raised in 5 Months',
    metricValue: 'Rs. 3.2 Cr',
    metricLabel: 'Seed & working-capital facility closed with institutional lenders',
    engagementScope: 'Investor Pitch Deck, Incorporation & CRM Automation',
    timeframe: '5 Months',
  },
  {
    id: 'test-biz-3',
    name: 'Shalini Deshmukh',
    role: 'Founder',
    organization: 'VedaCraft Ayurvedic Formulations',
    city: 'Indore',
    vertical: 'business-growth',
    quote:
      'We had strong repeat retail customers but zero online presence or GST-ready distributor onboarding. Their team built our e-commerce storefront, optimized our Google Business Profiles across 14 districts, and trained our sales desk—qualified wholesale inquiries rose 185% in two quarters.',
    outcome: '+185% Qualified Wholesale Inquiries in 6 Months',
    metricValue: '+185%',
    metricLabel: 'Increase in qualified B2B & e-commerce orders',
    engagementScope: 'E-Commerce, Brand Positioning & Lead Generation',
    timeframe: '6 Months',
  },

  // 02. Play School Setup & Development
  {
    id: 'test-play-1',
    name: 'Dr. Meenakshi Nair',
    role: 'Founder & Principal',
    organization: 'Little Banyan Montessori Academy',
    city: 'Pune',
    vertical: 'play-school',
    quote:
      'Launching a Montessori campus from an empty commercial floor felt overwhelming. From catchment feasibility and child-safe classroom zoning to Montessori kit sourcing, faculty certification, and our admission ERP, TiyaSo delivered every milestone ahead of our academic calendar.',
    outcome: '112 Inaugural Admissions in First Quarter',
    metricValue: '112 Students',
    metricLabel: 'Enrolled in inaugural Nursery, LKG & UKG batches',
    engagementScope: 'Turnkey Campus Setup, Montessori Kits & ERP',
    timeframe: '14 Weeks',
  },
  {
    id: 'test-play-2',
    name: 'Neha & Rohit Agarwal',
    role: 'Managing Directors',
    organization: 'Sprout Kids Early Learning Hub',
    city: 'Ghaziabad',
    vertical: 'play-school',
    quote:
      'Rather than paying recurring royalties to a national chain, we wanted our own defensible preschool brand. TiyaSo designed our NEP-aligned curriculum, CCTV and safety architecture, and local parent open-house campaign—we hit 92% seat occupancy within 90 days of launch.',
    outcome: '92% Inaugural Seat Occupancy in 90 Days',
    metricValue: '92% Filled',
    metricLabel: 'Campus capacity reached in opening admission cycle',
    engagementScope: 'Independent Preschool Brand, Curriculum & Launch Marketing',
    timeframe: '90 Days',
  },
  {
    id: 'test-play-3',
    name: 'Anuradha Kulkarni',
    role: 'Academic Director',
    organization: 'Suryodaya Kinderhaus',
    city: 'Bengaluru',
    vertical: 'play-school',
    quote:
      'Our existing preschool had high teacher turnover and declining parent referrals. TiyaSo audited our classroom operations, introduced structured Montessori pedagogy workshops, and modernized parent communication through a dedicated ERP—annual re-enrollment climbed from 64% to 94%.',
    outcome: '94% Parent Retention & Zero Faculty Attrition',
    metricValue: '94% Retained',
    metricLabel: 'Year-on-year student renewal after operational turnaround',
    engagementScope: 'Teacher Training, Operations SOPs & Parent ERP',
    timeframe: '1 Academic Year',
  },

  // 03. Election Campaign & Political Consulting
  {
    id: 'test-elec-1',
    name: 'Harshvardhan Deshpande',
    role: 'Campaign Coordinator',
    organization: 'Nagrik Vikas Manch',
    city: 'Nagpur',
    vertical: 'election-campaign',
    quote:
      'Earlier campaigns relied on guesswork and fragmented ward volunteers. TiyaSo deployed a structured booth-level voter survey and constituency development report that unified our manifesto priorities and synchronized real-time reporting across 210 polling booths.',
    outcome: '210 Polling Booth Teams Synchronized',
    metricValue: '210 Booths',
    metricLabel: 'Mapped with verified ward priorities and volunteer rosters',
    engagementScope: 'Constituency Research, Manifesto & Booth Architecture',
    timeframe: '4 Months',
  },
  {
    id: 'test-elec-2',
    name: 'Prashant Narayan Verma',
    role: 'Chief Campaign Strategist',
    organization: 'Jan Chetna Civic Front',
    city: 'Patna',
    vertical: 'election-campaign',
    quote:
      'Managing digital outreach alongside daily public meetings requires tight statutory discipline. Their war room team built our call-centre feedback desk, bilingual video messaging, and MCC-compliant ad monitoring—tripling verified citizen engagement across 38 wards in six weeks.',
    outcome: '3.1x Verified Citizen Outreach Across 38 Wards',
    metricValue: '3.1x Reach',
    metricLabel: 'Verified local voter engagement across digital & field desks',
    engagementScope: 'Campaign War Room, Digital Media & Call Centre Setup',
    timeframe: '6 Weeks',
  },
  {
    id: 'test-elec-3',
    name: 'Meera Rathore',
    role: 'Public Outreach Secretary',
    organization: 'Sankalp Urban Development Forum',
    city: 'Bhopal',
    vertical: 'election-campaign',
    quote:
      'Our candidate had strong grassroots work on water and sanitation that voters rarely heard about. TiyaSo structured an evidence-backed constituency report card, trained booth spokespersons, and coordinated town-hall dialogues that lifted positive awareness ratings by 29 percentage points.',
    outcome: '+29% Positive Candidate Recall in Tracking Polls',
    metricValue: '+29 pts',
    metricLabel: 'Net gain in documented civic awareness across target wards',
    engagementScope: 'Candidate Branding, Survey Analytics & Ground Outreach',
    timeframe: '10 Weeks',
  },

  // 04. NGO Growth & Development
  {
    id: 'test-ngo-1',
    name: 'Raghavendra Joshi',
    role: 'Managing Trustee',
    organization: 'Navjeevan Rural Welfare Foundation',
    city: 'Lucknow',
    vertical: 'ngo-growth',
    quote:
      'We struggled for two years with stalled CSR proposals and fragmented statutory filings. TiyaSo streamlined our 12A/80G renewals, CSR-1 registration, NITI Aayog DARPAN profile, and audited DPR budgets—resulting in our first two multi-year corporate CSR grants.',
    outcome: 'Rs. 1.4 Cr CSR & Grant Funding Secured',
    metricValue: 'Rs. 1.4 Cr',
    metricLabel: 'Multi-year corporate CSR grants approved for rural skilling',
    engagementScope: '12A/80G, CSR-1 Filing & Corporate DPR Preparation',
    timeframe: '6 Months',
  },
  {
    id: 'test-ngo-2',
    name: 'Dr. Farhana Siddiqui',
    role: 'Executive Director',
    organization: 'Asha Kiran Maternal Health Trust',
    city: 'Hyderabad',
    vertical: 'ngo-growth',
    quote:
      'Applying for central ministry schemes on E-Anudaan required technical documentation our field nurses did not have time to compile. TiyaSo prepared our project proposals, utilization certificate templates, and impact evaluation framework—securing funding for 4 mobile health clinics.',
    outcome: '4 Mobile Health Units Funded via Govt Grants',
    metricValue: '4 Clinics',
    metricLabel: 'Serving 18,500 rural families under sanctioned grant cycle',
    engagementScope: 'E-Anudaan Government Grants & Impact Reporting',
    timeframe: '8 Months',
  },
  {
    id: 'test-ngo-3',
    name: 'Suresh Chandra Patel',
    role: 'General Secretary',
    organization: 'Kisan Utthan Section 8 Foundation',
    city: 'Surat',
    vertical: 'ngo-growth',
    quote:
      'Transitioning from an informal farmer collective to an institutional Section 8 company felt daunting. TiyaSo handled incorporation, board governance bylaws, FCRA readiness audits, and our online donation portal—expanding our recurring donor base to 640 patrons.',
    outcome: '640 Recurring Donors & Section 8 Compliance',
    metricValue: '640 Donors',
    metricLabel: 'Active monthly supporters onboarded via compliant portal',
    engagementScope: 'Section 8 Formation, Governance & Digital Fundraising',
    timeframe: '5 Months',
  },
];

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  id: 'main',
  brandName: 'TiyaSo Advisory Consultation',
  poweredBy: 'Powered by Tiyaso Pvt Ltd',
  logoDataUrl: DEFAULT_LOGO_PATH,
  headerCtaLabel: 'Book Consultation',
  announcementText:
    'Now accepting Q1 2027 mandates across Business Growth, Play School Setup, Election Strategy & NGO CSR Advisory.',
  showAnnouncement: false,
  footerTagline:
    'Strategic multi-vertical advisory empowering enterprises, educators, public leaders, and social impact organizations across India.',
  copyrightText: '© 2026 TiyaSo Advisory Consultation · Powered by Tiyaso Pvt Ltd. All rights reserved.',
  newsletterHeading: 'Receive Monthly Advisory Briefs',
  contactEmail: 'advisory@tiyaso.com',
  contactPhone: '+91 98110 42780',
  whatsappNumber: '+91 98110 42780',
  officeAddress:
    'Suite 604, Pinnacle Corporate Chambers, Sector 16B, Noida, Uttar Pradesh 201301, India',
  workingHours: 'Monday – Saturday · 9:30 AM – 6:30 PM IST',
  regionalOffices: 'New Delhi NCR · Mumbai · Lucknow · Bengaluru · Jaipur',
  linkedinUrl: 'https://linkedin.com',
  twitterUrl: 'https://x.com',
  facebookUrl: 'https://facebook.com',
  instagramUrl: 'https://instagram.com',
  youtubeUrl: 'https://youtube.com',
  packagesPageEyebrow: 'OUR PACKAGES',
  packagesPageHeading: 'Choose the Right Solution for Your Growth',
  packagesPageDescription:
    'Explore our professionally designed service packages for business development, NGO growth, preschool setup and election campaign consulting.',
  packagesDeliveryNote:
    '99% Online Advisory Delivery · Pan-India Remote Consultation & Documentation Support',
  packagesPageSeoTitle:
    'Premium Business, NGO, Preschool & Election Campaign Packages | TiyaSo',
  packagesPageSeoDescription:
    'Explore professional business growth, NGO development, play school setup and election campaign consulting packages by TiyaSo Advisory Consultation.',
  testimonialsEyebrow: 'Verified Client Outcomes',
  testimonialsHeading:
    'Trusted by Founders, Educators, Trustees & Campaign Teams',
  googleSheetsWebhookUrl: DEFAULT_GOOGLE_SHEETS_WEBHOOK_URL,
  updatedAt: SEED_DATE,
};

export const INITIAL_APPOINTMENTS: Appointment[] = [
  {
    id: 'apt-1001',
    referenceCode: 'TSA-482910',
    clientName: 'Sandeep Kulkarni',
    clientEmail: 'sandeep@kulkarnimanufacturing.in',
    clientPhone: '+91 98230 11204',
    organization: 'Kulkarni Precision Works',
    vertical: 'business-growth',
    serviceTitle: 'Franchise Model Development',
    preferredDate: '2026-12-03',
    preferredSlot: '11:00 AM IST',
    notes: 'Looking to expand our B2B service centers into 4 states.',
    status: 'confirmed',
    gdprConsent: true,
    createdAt: '2026-11-24T08:30:00.000Z',
    updatedAt: '2026-11-24T10:15:00.000Z',
  },
  {
    id: 'apt-1002',
    referenceCode: 'TSA-482944',
    clientName: 'Neha Agarwal',
    clientEmail: 'neha@sproutkidsacademy.in',
    clientPhone: '+91 98102 65912',
    organization: 'Sprout Kids Education Trust',
    vertical: 'play-school',
    serviceTitle: 'Play School Startup Consulting',
    preferredDate: '2026-12-04',
    preferredSlot: '02:30 PM IST',
    notes: '3,500 sq ft commercial property leased in Indirapuram; need turnkey interior & Montessori setup.',
    status: 'pending',
    gdprConsent: true,
    createdAt: '2026-11-25T11:20:00.000Z',
    updatedAt: '2026-11-25T11:20:00.000Z',
  },
  {
    id: 'apt-1003',
    referenceCode: 'TSA-482978',
    clientName: 'Dr. Vivek Mishra',
    clientEmail: 'vivek@gramodaya.org',
    clientPhone: '+91 94150 88219',
    organization: 'Gramodaya Social Initiative',
    vertical: 'ngo-growth',
    serviceTitle: 'CSR Funding Consultancy',
    preferredDate: '2026-12-06',
    preferredSlot: '04:00 PM IST',
    notes: 'Have 12A and 80G; need CSR-1, DPR preparation, and corporate donor outreach.',
    status: 'completed',
    gdprConsent: true,
    createdAt: '2026-11-20T09:45:00.000Z',
    updatedAt: '2026-11-23T14:00:00.000Z',
  },
  {
    id: 'apt-1004',
    referenceCode: 'TSA-483012',
    clientName: 'Amitabh Tiwari',
    clientEmail: 'office@tiwaricivic.in',
    clientPhone: '+91 97920 33410',
    organization: 'Jan Seva Campaign Committee',
    vertical: 'election-campaign',
    serviceTitle: 'Constituency Research & Analysis',
    preferredDate: '2026-12-08',
    preferredSlot: '10:00 AM IST',
    notes: 'Seeking pre-election voter survey and booth-level management blueprint.',
    status: 'confirmed',
    gdprConsent: true,
    createdAt: '2026-11-25T16:10:00.000Z',
    updatedAt: '2026-11-25T17:00:00.000Z',
  },
];

export const INITIAL_INQUIRIES: ContactInquiry[] = [
  {
    id: 'inq-2001',
    name: 'Ritu Bansal',
    email: 'ritu@bansalfoundation.org',
    phone: '+91 98114 77021',
    vertical: 'ngo-growth',
    subject: 'Section 8 & E-Anudaan Grant Advisory',
    message:
      'We are registering a women skill development nonprofit in Haryana and require complete registration plus Ministry grant proposal support.',
    status: 'new',
    createdAt: '2026-11-25T13:10:00.000Z',
  },
  {
    id: 'inq-2002',
    name: 'Karan Malhotra',
    email: 'karan@malhotralogistics.in',
    phone: '+91 98712 44019',
    vertical: 'business-growth',
    subject: 'Investor Pitch Deck & Financial Budgeting',
    message:
      'Preparing for a pre-Series A round and need an audited financial model and investor presentation within 3 weeks.',
    status: 'in-review',
    createdAt: '2026-11-24T15:40:00.000Z',
  },
];

export const INITIAL_SUBSCRIBERS: NewsletterSubscriber[] = [
  {
    id: 'sub-1',
    email: 'director@aravalliagro.in',
    subscribedAt: '2026-11-18T10:00:00.000Z',
    active: true,
  },
  {
    id: 'sub-2',
    email: 'trustee@navjeevanwelfare.org',
    subscribedAt: '2026-11-21T14:30:00.000Z',
    active: true,
  },
  {
    id: 'sub-3',
    email: 'founder@littlebanyan.edu.in',
    subscribedAt: '2026-11-23T09:15:00.000Z',
    active: true,
  },
];

export const INITIAL_TEAM: TeamMember[] = [
  {
    id: 'tm-owner',
    name: 'Tiyaso Super Admin',
    email: 'nts2tech@gmail.com',
    role: 'super_admin',
    department: 'Executive Governance',
    mfaEnabled: true,
    status: 'active',
    createdAt: SEED_DATE,
  },
];

export const INITIAL_ACTIVITY_LOGS: ActivityLog[] = [
  {
    id: 'log-101',
    actorEmail: 'nts2tech@gmail.com',
    actorRole: 'super_admin',
    action: 'MFA_POLICY_ENFORCED',
    resource: 'security/mfa',
    details: 'TOTP 2-Step verification verified for administrative console access',
    severity: 'security',
    region: 'asia-south1 (Mumbai)',
    timestamp: '2026-11-25T18:05:00.000Z',
  },
  {
    id: 'log-102',
    actorEmail: 'vikram.mehta@tiyaso.com',
    actorRole: 'operations_manager',
    action: 'APPOINTMENT_CONFIRMED',
    resource: 'appointments/apt-1004',
    details: 'Confirmed Constituency Research consultation TSA-483012 and dispatched email confirmation',
    severity: 'info',
    region: 'asia-south1 (Mumbai)',
    timestamp: '2026-11-25T17:00:00.000Z',
  },
  {
    id: 'log-103',
    actorEmail: 'ananya.verma@tiyaso.com',
    actorRole: 'content_editor',
    action: 'BLOG_PUBLISHED',
    resource: 'blogPosts/blog-csr-readiness-2026',
    details: 'Published CSR-1, 12A, and 80G Readiness Checklist for Indian Nonprofits',
    severity: 'info',
    region: 'asia-south1 (Mumbai)',
    timestamp: '2026-11-18T10:02:00.000Z',
  },
  {
    id: 'log-104',
    actorEmail: 'compliance@tiyaso.com',
    actorRole: 'compliance_auditor',
    action: 'ENCRYPTED_BACKUP_VERIFIED',
    resource: 'cloudBackups/bkp-20261124',
    details: 'Validated AES-256-GCM snapshot integrity via SHA-256 checksum',
    severity: 'security',
    region: 'asia-northeast1 / asia-south1',
    timestamp: '2026-11-24T22:00:00.000Z',
  },
];

export const INITIAL_NOTIFICATIONS: EmailNotification[] = [
  {
    id: 'notif-1',
    recipientEmail: 'neha@sproutkidsacademy.in',
    subject: 'Consultation Request Received — Ref TSA-482944 | TiyaSo Advisory',
    template: 'appointment_confirmation',
    preview:
      'Dear Neha Agarwal, your Play School Startup Consulting session for 2026-12-04 at 02:30 PM IST has been logged with Tiyaso Pvt Ltd.',
    deliveryStatus: 'dispatched',
    createdAt: '2026-11-25T11:20:05.000Z',
  },
  {
    id: 'notif-2',
    recipientEmail: 'office@tiwaricivic.in',
    subject: 'Consultation Confirmed — Ref TSA-483012 | TiyaSo Advisory',
    template: 'appointment_status',
    preview:
      'Your Constituency Research & Analysis briefing is confirmed for 2026-12-08 at 10:00 AM IST.',
    deliveryStatus: 'dispatched',
    createdAt: '2026-11-25T17:00:10.000Z',
  },
  {
    id: 'notif-3',
    recipientEmail: 'ritu@bansalfoundation.org',
    subject: 'We Received Your Inquiry — NGO Growth Desk | TiyaSo Advisory',
    template: 'contact_acknowledgement',
    preview:
      'Thank you for contacting TiyaSo Advisory Consultation regarding Section 8 & E-Anudaan Grant Advisory. An advisor will reply within 1 business day.',
    deliveryStatus: 'dispatched',
    createdAt: '2026-11-25T13:10:04.000Z',
  },
];

export const INITIAL_BACKUPS: CloudBackup[] = [
  {
    id: 'bkp-20261124',
    label: 'Scheduled Weekly Encrypted Cloud Snapshot',
    createdBy: 'nts2tech@gmail.com',
    recordCount: 204,
    sizeBytes: 148290,
    encryption: 'AES-256-GCM',
    checksumSha256: '8f3c91a4d7b260e592c4d719f84b01e3c47a2f1e09c514b8d63e2209a1f58c74',
    region: 'Multi-Region (asia-south1 + europe-west1)',
    createdAt: '2026-11-24T22:00:00.000Z',
  },
];

export const TIME_SLOTS = [
  '10:00 AM IST',
  '11:00 AM IST',
  '12:30 PM IST',
  '02:30 PM IST',
  '04:00 PM IST',
  '05:30 PM IST',
];
