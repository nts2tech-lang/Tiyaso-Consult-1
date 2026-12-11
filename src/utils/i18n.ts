import type { VerticalSlug } from '../types/advisory';

export type LanguageCode = 'en' | 'hi';

export const LANGUAGE_STORAGE_KEY = 'tiyaso_lang';

export function isValidLanguageCode(value: unknown): value is LanguageCode {
  return value === 'en' || value === 'hi';
}

export function resolveInitialLanguage(stored: string | null): LanguageCode {
  if (isValidLanguageCode(stored)) {
    return stored;
  }
  return 'en';
}

export function getNextLanguage(current: LanguageCode): LanguageCode {
  return current === 'en' ? 'hi' : 'en';
}

export function readStoredLanguage(): LanguageCode | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isValidLanguageCode(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function persistLanguagePreference(lang: LanguageCode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function applyLanguageToDocument(lang: LanguageCode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;
}

export interface LocalizedVerticalCopy {
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
}

export interface LocalizedHeroSlideCopy {
  kicker: string;
  headline: string;
  description: string;
  primaryCta: string;
  secondaryCta: string;
}

export const VERTICAL_COPY: Record<
  LanguageCode,
  Record<VerticalSlug, LocalizedVerticalCopy>
> = {
  en: {
    'business-growth': {
      title: 'Business Growth & Development',
      shortTitle: 'Business Growth',
      tagline: 'Startup, Business Consulting, Branding, Marketing & Expansion',
      description:
        'End-to-end corporate structuring, statutory registrations, investor readiness, franchise expansion, digital acquisition, and operational automation for founders and MSMEs.',
    },
    'play-school': {
      title: 'Play School Setup & Development',
      shortTitle: 'Play School Setup',
      tagline: 'Preschool Startup, Franchise, Infrastructure & Management',
      description:
        'Turnkey early-education setup covering feasibility research, Montessori interior design, child-safe infrastructure, NEP-aligned curriculum, teacher training, ERP, and admission campaigns.',
    },
    'election-campaign': {
      title: 'Election Campaign & Political Consulting',
      shortTitle: 'Election Campaign',
      tagline: 'Political Consulting, Candidate Branding & Campaign Management',
      description:
        'Data-backed constituency research, booth-level architecture, candidate branding, manifesto formulation, digital media war rooms, and disciplined ground outreach.',
    },
    'ngo-growth': {
      title: 'NGO Growth & Development',
      shortTitle: 'NGO Growth',
      tagline: 'NGO Registration, CSR Funding, Government Grants & Compliance',
      description:
        'Comprehensive lifecycle advisory for Trusts, Societies, and Section 8 Companies spanning 12A/80G/CSR-1/FCRA documentation, corporate CSR proposals, government grants, compliance, and digital fundraising.',
    },
  },
  hi: {
    'business-growth': {
      title: 'व्यवसाय वृद्धि एवं विकास',
      shortTitle: 'व्यापार वृद्धि',
      tagline: 'स्टार्टअप, बिज़नेस कंसल्टिंग, ब्रांडिंग, मार्केटिंग और विस्तार',
      description:
        'संस्थापकों और MSMEs के लिए कंपनी पंजीकरण, वैधानिक अनुपालन, निवेशक तैयारी, फ्रैंचाइज़ी विस्तार, डिजिटल मार्केटिंग और संचालन ऑटोमेशन सेवाएँ।',
    },
    'play-school': {
      title: 'प्ले स्कूल सेटअप एवं विकास',
      shortTitle: 'प्ले स्कूल सेटअप',
      tagline: 'प्री-स्कूल स्टार्टअप, फ्रैंचाइज़ी, इन्फ्रास्ट्रक्चर और प्रबंधन',
      description:
        'लोकेशन अध्ययन, मोंटेसरी इंटीरियर डिज़ाइन, सुरक्षित परिसर, NEP पाठ्यक्रम, शिक्षक प्रशिक्षण, स्कूल ERP और प्रवेश अभियानों सहित संपूर्ण प्री-स्कूल सेटअप।',
    },
    'election-campaign': {
      title: 'चुनाव प्रचार एवं राजनीतिक परामर्श',
      shortTitle: 'चुनाव प्रचार',
      tagline: 'राजनीतिक परामर्श, उम्मीदवार ब्रांडिंग और अभियान प्रबंधन',
      description:
        'डेटा-आधारित निर्वाचन क्षेत्र शोध, बूथ-स्तरीय रणनीति, उम्मीदवार ब्रांडिंग, घोषणापत्र निर्माण, डिजिटल वॉर रूम और अनुशासित जनसंपर्क प्रबंधन।',
    },
    'ngo-growth': {
      title: 'एनजीओ विकास एवं सीएसआर परामर्श',
      shortTitle: 'एनजीओ विकास',
      tagline: 'एनजीओ पंजीकरण, सीएसआर फंडिंग, सरकारी अनुदान और अनुपालन',
      description:
        'ट्रस्ट, सोसाइटी और सेक्शन 8 संस्थानों के लिए 12A/80G/CSR-1/FCRA दस्तावेज़ीकरण, कॉर्पोरेट CSR प्रस्ताव, सरकारी अनुदान और संचालन सलाह।',
    },
  },
};

export const HERO_SLIDE_COPY: Record<
  LanguageCode,
  Record<string, LocalizedHeroSlideCopy>
> = {
  en: {
    'slide-ngo': {
      kicker: '01 · NGO Growth & Development',
      headline: 'Unlock CSR Funding, Grants & NGO Compliance',
      description:
        'Complete lifecycle consulting for Trusts, Societies, and Section 8 organizations covering 12A/80G/CSR-1/FCRA documentation, DPRs, E-Anudaan grants, and governance frameworks.',
      primaryCta: 'Book Consultation',
      secondaryCta: 'Explore NGO Services',
    },
    'slide-business': {
      kicker: '02 · Business Growth & Development',
      headline: 'Advisory to Launch, Fund & Scale Your Business',
      description:
        'From company incorporation, MSME & Startup India registrations, and investor pitch decks to franchise expansion and digital growth systems — engineered by Tiyaso Pvt Ltd.',
      primaryCta: 'Book Consultation',
      secondaryCta: 'Explore Business Services',
    },
    'slide-playschool': {
      kicker: '03 · Play School Setup & Development',
      headline: 'Turnkey Play School & Montessori Setup',
      description:
        'Build an enrollment-ready preschool with site feasibility, child-safe interiors, Montessori curriculum, teacher certification, school ERP, and high-conversion admission campaigns.',
      primaryCta: 'Book Consultation',
      secondaryCta: 'Explore Play School Services',
    },
    'slide-election': {
      kicker: '04 · Election Campaign & Political Consulting',
      headline: 'Constituency Strategy & War Room Execution',
      description:
        'Booth-level analytics, voter feedback surveys, manifesto preparation, disciplined public outreach, and multi-channel digital campaign management aligned with statutory compliance.',
      primaryCta: 'Book Consultation',
      secondaryCta: 'Explore Election Services',
    },
  },
  hi: {
    'slide-ngo': {
      kicker: '01 · एनजीओ विकास एवं सीएसआर परामर्श',
      headline: 'सीएसआर फंडिंग, सरकारी अनुदान और एनजीओ अनुपालन',
      description:
        'ट्रस्ट, सोसाइटी और सेक्शन 8 संस्थानों के लिए 12A/80G/CSR-1/FCRA पंजीकरण, प्रोजेक्ट रिपोर्ट (DPR), ई-अनुदान और सुशासन ढाँचे का संपूर्ण परामर्श।',
      primaryCta: 'परामर्श बुक करें',
      secondaryCta: 'एनजीओ सेवाएँ देखें',
    },
    'slide-business': {
      kicker: '02 · व्यवसाय वृद्धि एवं विकास',
      headline: 'अपना व्यवसाय शुरू करने, फंडिंग और विस्तार हेतु विशेषज्ञ सलाह',
      description:
        'कंपनी पंजीकरण, MSME व स्टार्टअप इंडिया रजिस्ट्रेशन, इन्वेस्टर पिच डेक से लेकर फ्रैंचाइज़ी विस्तार और डिजिटल ग्रोथ सिस्टम तक — Tiyaso Pvt Ltd द्वारा संचालित।',
      primaryCta: 'परामर्श बुक करें',
      secondaryCta: 'व्यापार सेवाएँ देखें',
    },
    'slide-playschool': {
      kicker: '03 · प्ले स्कूल सेटअप एवं विकास',
      headline: 'संपूर्ण प्ले स्कूल और मोंटेसरी सेटअप समाधान',
      description:
        'लोकेशन अध्ययन, बच्चों के लिए सुरक्षित इंटीरियर, मोंटेसरी पाठ्यक्रम, शिक्षक प्रशिक्षण, स्कूल ERP और प्रभावी एडमिशन अभियानों के साथ अपना प्री-स्कूल शुरू करें।',
      primaryCta: 'परामर्श बुक करें',
      secondaryCta: 'प्ले स्कूल सेवाएँ देखें',
    },
    'slide-election': {
      kicker: '04 · चुनाव प्रचार एवं राजनीतिक परामर्श',
      headline: 'निर्वाचन क्षेत्र रणनीति और वॉर रूम संचालन',
      description:
        'बूथ-स्तरीय विश्लेषण, मतदाता सर्वेक्षण, घोषणापत्र निर्माण, अनुशासित जनसंपर्क और आचार संहिता के अनुरूप बहु-स्तरीय डिजिटल अभियान प्रबंधन।',
      primaryCta: 'परामर्श बुक करें',
      secondaryCta: 'चुनाव सेवाएँ देखें',
    },
  },
};

export const TRANSLATIONS = {
  en: {
    // Navigation & Header
    'nav.home': 'Home',
    'nav.services': 'Our Services',
    'nav.servicesShort': 'Services',
    'nav.allServicesDirectory': 'All Services Directory',
    'nav.allServicesSubtitle': 'Browse all 4 advisory verticals in one view',
    'nav.packages': 'Packages',
    'nav.shop': 'Shop',
    'nav.about': 'About Us',
    'nav.blog': 'News & Blog',
    'nav.insights': 'Insights',
    'nav.contact': 'Contact Us',
    'nav.contactShort': 'Contact',
    'nav.bookShort': 'Book',
    'nav.admin': 'Admin',
    'nav.bookConsultation': 'Book Consultation',
    'nav.searchSite': 'Search site content',
    'nav.light': 'Light',
    'nav.dark': 'Dark',
    'nav.switchToLight': 'Switch to light mode',
    'nav.switchToDark': 'Switch to dark mode',
    'nav.lightActive': 'Light active',
    'nav.darkActive': 'Dark active',
    'nav.switchLanguageLabel': 'Switch language to Hindi',
    'nav.languageRowTitle': 'Display Language',
    'nav.languageActiveBadge': 'English active',
    'nav.fourVerticals': 'Four Advisory Verticals',
    'nav.companyGovernance': 'Company & Governance',
    'nav.mobilePackages': 'Our Packages (4 Verticals)',
    'nav.mobileShop': 'Digital Shop (PDFs, Docs & Software)',
    'nav.mobileServices': 'All Services Directory',
    'nav.mobileAbout': 'About TiyaSo Advisory',
    'nav.mobileBlog': 'News & Advisory Briefs',
    'nav.mobileContact': 'Contact Office & Desks',
    'nav.mobileAdmin': 'Admin Governance Portal',

    // Homepage
    'home.servicesCount': '{count} Services',
    'home.advisoryServices': 'Advisory Services',
    'home.fourUnits': '4 Units',
    'home.coreVerticals': 'Core Verticals',
    'home.twentyFourHrs': '24 hrs',
    'home.responseSla': 'Response SLA',
    'home.searchPlaceholder': 'Find any service (GST, CSR, Montessori...)',
    'home.verticalsEyebrow': 'Dedicated Practice Verticals',
    'home.verticalsHeading': 'Four Specialized Consulting Divisions Under One Roof',
    'home.viewFullDirectory': 'View Full Services Directory',
    'home.verticalIndex': 'Vertical {index}',
    'home.explorePrefix': 'Explore {name}',
    'home.viewPackages': 'View Packages',
    'home.bookSession': 'Book Session',
    'home.insightsEyebrow': 'News & Advisory Briefs',
    'home.insightsHeading': 'Latest Playbooks & Regulatory Insights',
    'home.allArticles': 'All News & Articles',
    'home.minRead': '{minutes} min read',
    'home.readGuide': 'Read {category} Guide',
    'home.ctaHeading': 'Ready to Begin Your Business, Preschool, Campaign, or NGO Mandate?',
    'home.ctaDesc':
      'Schedule a 30-minute discovery session with a dedicated vertical advisor. Receive an instant booking confirmation and scope checklist.',
    'home.contactOffice': 'Contact Office',

    // Featured Packages on Home
    'featuredPkg.eyebrow': 'Structured Service Packages · NGO, Business & Election',
    'featuredPkg.heading': 'Explore Our Service Packages & Choose Your Roadmap',
    'featuredPkg.description':
      'Select a vertical below to preview our NGO Service Packages, Business Packages, and Election Packages, then view complete deliverables and compare options.',
    'featuredPkg.viewAll': 'View All Advisory Packages',
    'featuredPkg.openCategory': 'Open {name} Packages',
    'featuredPkg.viewDetailsAndCompare': 'View Full Package & Compare',

    // Stats Counter
    'stats.eyebrow': 'Advisory Track Record · Pan-India Delivery',
    'stats.heading': 'Proven Execution Measured Across Every Mandate',
    'stats.cta': 'Schedule Discovery Call',
    'stats.clientsLabel': 'Clients Assisted',
    'stats.clientsTimeframe': 'Across 18+ States',
    'stats.clientsContext':
      'Enterprises, play school founders, campaign teams, and registered NGOs guided end to end.',
    'stats.consultationsLabel': 'Consultations Held',
    'stats.consultationsTimeframe': 'Strategy & DPR Desk',
    'stats.consultationsContext':
      'Structured discovery calls, regulatory reviews, and implementation roadmap sessions completed.',
    'stats.successLabel': 'Success Rate',
    'stats.successTimeframe': 'Verified Milestones',
    'stats.successContext':
      'On-time statutory registrations, CSR-1/12A/80G filings, and turnkey launch deliveries.',
    'stats.servicesLabel': 'Advisory Services',
    'stats.servicesTimeframe': '4 Core Verticals',
    'stats.servicesContext':
      'Live specialized consulting deliverables spanning Business, Play School, Campaign, and NGO mandates.',

    // Services Hub Page
    'services.eyebrow': 'Complete Service Portfolio',
    'services.heading': 'Our Consulting Services Across Four Business Verticals',
    'services.description':
      'Explore all {count} active services delivered by TiyaSo Advisory Consultation (Tiyaso Pvt Ltd) across Business Growth, Play School Setup, Election Campaign Consulting, and NGO Growth & Development across India.',
    'services.allCount': 'All ({count})',
    'services.filterPlaceholder': 'Filter services by keyword...',
    'services.empty': 'No services matched your filter. Try clearing the search box.',
    'services.detailsSuffix': '{name} Details',

    // Packages Page
    'packages.eyebrow': 'Transparent Advisory Tiers · 4 Consulting Verticals',
    'packages.heading': 'Structured Consulting Packages Built for India',
    'packages.description':
      'Compare Starter, Growth, and Enterprise consulting packages across Business Growth, Play School Setup, Election Campaign Management, and NGO Development.',
    'packages.tabbedView': 'Vertical View',
    'packages.allView': 'Show All Verticals',

    // About Page
    'about.heading': 'Institutional Strategy, Field Execution, and Regulatory Discipline',
    'about.description':
      'TiyaSo Advisory Consultation, operated by Tiyaso Pvt Ltd, unites corporate strategists, early-education architects, electoral researchers, and nonprofit compliance specialists to deliver turnkey outcomes across India.',
    'about.scheduleCall': 'Schedule Discovery Call',
    'about.browseServices': 'Browse All {count} Services',
    'about.methodologyEyebrow': 'Advisory Methodology',
    'about.methodologyHeading': 'Four-Stage Delivery Framework',
    'about.securityEyebrow': 'Enterprise Security & Data Governance',
    'about.securityHeading': 'Built for Confidential Mandates & GDPR Compliance',
    'about.exploreVerticals': 'Explore Our Four Advisory Verticals',

    // Blog Page
    'blog.eyebrow': 'News, Policy & Advisory Insights',
    'blog.heading': 'Advisory Playbooks, Regulatory Updates & Growth Briefs',
    'blog.description':
      'Practical guidance on company registration, NEP play school setup, compliant campaign strategy, and NGO CSR funding in India.',
    'blog.searchPlaceholder': 'Search articles and playbooks...',
    'blog.allCategory': 'All',
    'blog.backToBlog': 'Back to News & Blog',

    // Contact Page & CSR Inquiry
    'contact.eyebrow': 'Contact {brand}',
    'contact.heading': 'Connect With Our Advisory Desk',
    'contact.description':
      'Reach out for corporate mandates, turnkey play school setup, political campaign consulting, or NGO registration & CSR funding.',
    'contact.callDesk': 'Call Desk',
    'contact.whatsapp': 'WhatsApp',
    'contact.emailUs': 'Email Us',
    'contact.hqHeading': 'Headquarters & Direct Lines',
    'contact.registeredOffice': 'Registered Office',
    'contact.helpline': 'Advisory Helpline & WhatsApp',
    'contact.officialEmail': 'Official Email',
    'contact.hours': 'Consultation Hours',
    'contact.regionalDesks': 'Regional Desks',
    'contact.bookVideoCall': 'Book a Scheduled Video/Office Call',
    'contact.whatsappDesk': 'Chat on WhatsApp Advisory Desk',
    'contact.csrBoxEyebrow': 'Corporate CSR & Institutional Donors',
    'contact.csrBoxHeading': 'Looking for Vetted NGO Implementation Partners?',
    'contact.csrBoxDesc':
      'CSR companies, PSUs, foundations, and institutional donors can reach our dedicated CSR Partnership Desk for Schedule VII program execution, CSR-1/12A/80G due diligence, and impact audits.',
    'contact.csrBoxCta': 'Open CSR & Donor Inquiry Form →',
    'contact.tabGeneral': 'General & Vertical Inquiry',
    'contact.tabCsr': 'CSR Companies & Donors',
    'contact.sendMessageHeading': 'Send a Message',
    'contact.sendMessageDesc':
      'Share your goals and our vertical lead will respond within one working day.',
    'contact.csrHeading': 'CSR Companies & Institutional Donors Inquiry',
    'contact.csrDesc':
      'Connect with our CSR Partnership Desk for vetted NGO onboarding, Schedule VII project execution, due diligence, or grant impact assessment.',
    'contact.sendInquiry': 'Send Inquiry',

    // Footer & Newsletter
    'footer.verticalsHeading': 'Advisory Verticals',
    'footer.companyHeading': 'Company',
    'footer.csrLink': 'CSR & Donor Inquiry',
    'footer.adminPortal': 'Admin Portal',
    'footer.whatsappDesk': 'WhatsApp Advisory Desk',
    'footer.newsletterHeading': 'Monthly Advisory Briefings',
    'footer.newsletterPlaceholder': 'Enter your email',
    'footer.complianceLine':
      'GDPR-Compliant Data Protection · AES-256-GCM Encrypted Records · Regional Desks: {offices}',
  },
  hi: {
    // Navigation & Header
    'nav.home': 'होम',
    'nav.services': 'हमारी सेवाएँ',
    'nav.servicesShort': 'सेवाएँ',
    'nav.allServicesDirectory': 'संपूर्ण सेवा निर्देशिका',
    'nav.allServicesSubtitle': 'सभी 4 प्रमुख परामर्श प्रभाग एक साथ देखें',
    'nav.packages': 'पैकेज',
    'nav.shop': 'शॉप',
    'nav.about': 'हमारे बारे में',
    'nav.blog': 'समाचार एवं ब्लॉग',
    'nav.insights': 'लेख',
    'nav.contact': 'संपर्क करें',
    'nav.contactShort': 'संपर्क',
    'nav.bookShort': 'बुक करें',
    'nav.admin': 'एडमिन',
    'nav.bookConsultation': 'परामर्श बुक करें',
    'nav.searchSite': 'वेबसाइट में सेवाएँ खोजें',
    'nav.light': 'लाइट',
    'nav.dark': 'डार्क',
    'nav.switchToLight': 'लाइट मोड में बदलें',
    'nav.switchToDark': 'डार्क मोड में बदलें',
    'nav.lightActive': 'लाइट मोड सक्रिय',
    'nav.darkActive': 'डार्क मोड सक्रिय',
    'nav.switchLanguageLabel': 'Switch language to English',
    'nav.languageRowTitle': 'भाषा (Language)',
    'nav.languageActiveBadge': 'हिन्दी सक्रिय',
    'nav.fourVerticals': 'चार प्रमुख परामर्श प्रभाग',
    'nav.companyGovernance': 'कंपनी एवं प्रशासन',
    'nav.mobilePackages': 'हमारे पैकेज (4 प्रभाग)',
    'nav.mobileShop': 'डिजिटल शॉप (PDF, डॉक्यूमेंट्स, सॉफ्टवेयर)',
    'nav.mobileServices': 'संपूर्ण सेवा निर्देशिका',
    'nav.mobileAbout': 'TiyaSo Advisory के बारे में',
    'nav.mobileBlog': 'समाचार एवं परामर्श लेख',
    'nav.mobileContact': 'कार्यालय एवं संपर्क डेस्क',
    'nav.mobileAdmin': 'एडमिन गवर्नेंस पोर्टल',

    // Homepage
    'home.servicesCount': '{count} सेवाएँ',
    'home.advisoryServices': 'परामर्श सेवाएँ',
    'home.fourUnits': '4 इकाइयाँ',
    'home.coreVerticals': 'मुख्य प्रभाग',
    'home.twentyFourHrs': '24 घंटे',
    'home.responseSla': 'प्रतिक्रिया समय',
    'home.searchPlaceholder': 'कोई भी सेवा खोजें (GST, CSR, मोंटेसरी...)',
    'home.verticalsEyebrow': 'विशेषज्ञ परामर्श प्रभाग',
    'home.verticalsHeading': 'एक ही छत के नीचे चार विशेष परामर्श विभाग',
    'home.viewFullDirectory': 'संपूर्ण सेवा निर्देशिका देखें',
    'home.verticalIndex': 'प्रभाग {index}',
    'home.explorePrefix': '{name} देखें',
    'home.viewPackages': 'पैकेज देखें',
    'home.bookSession': 'सत्र बुक करें',
    'home.insightsEyebrow': 'समाचार एवं परामर्श लेख',
    'home.insightsHeading': 'नवीनतम गाइड और नियामक जानकारी',
    'home.allArticles': 'सभी समाचार एवं लेख',
    'home.minRead': '{minutes} मिनट पठन',
    'home.readGuide': '{category} गाइड पढ़ें',
    'home.ctaHeading': 'क्या आप अपने व्यवसाय, प्ले स्कूल, अभियान या एनजीओ कार्य की शुरुआत के लिए तैयार हैं?',
    'home.ctaDesc':
      'अपने विषय के विशेषज्ञ सलाहकार के साथ 30 मिनट का परामर्श सत्र निर्धारित करें और त्वरित कार्ययोजना प्राप्त करें।',
    'home.contactOffice': 'कार्यालय से संपर्क करें',

    // Featured Packages on Home
    'featuredPkg.eyebrow': 'संरचित सेवा पैकेज · NGO, बिज़नेस और चुनाव',
    'featuredPkg.heading': 'हमारे सेवा पैकेज देखें और सही रोडमैप चुनें',
    'featuredPkg.description':
      'NGO सेवा पैकेज, बिज़नेस पैकेज और चुनाव पैकेज देखने के लिए नीचे श्रेणी चुनें और संपूर्ण सेवाओं की तुलना करें।',
    'featuredPkg.viewAll': 'सभी परामर्श पैकेज देखें',
    'featuredPkg.openCategory': '{name} पैकेज खोलें',
    'featuredPkg.viewDetailsAndCompare': 'पूरा पैकेज देखें और तुलना करें',

    // Stats Counter
    'stats.eyebrow': 'परामर्श ट्रैक रिकॉर्ड · अखिल भारतीय सेवा',
    'stats.heading': 'हर परियोजना में प्रमाणित और मापने योग्य परिणाम',
    'stats.cta': 'डिस्कवरी कॉल बुक करें',
    'stats.clientsLabel': 'सहायता प्राप्त ग्राहक',
    'stats.clientsTimeframe': '18+ राज्यों में सेवा',
    'stats.clientsContext':
      'उद्यम, प्ले स्कूल संस्थापक, चुनाव प्रचार टीमें और पंजीकृत एनजीओ को शुरू से अंत तक मार्गदर्शन।',
    'stats.consultationsLabel': 'पूर्ण परामर्श सत्र',
    'stats.consultationsTimeframe': 'रणनीति एवं DPR डेस्क',
    'stats.consultationsContext':
      'व्यवस्थित परामर्श कॉल, वैधानिक समीक्षा और क्रियान्वयन रोडमैप सत्र सफलतापूर्वक संपन्न।',
    'stats.successLabel': 'सफलता दर',
    'stats.successTimeframe': 'सत्यापित उपलब्धियाँ',
    'stats.successContext':
      'समय पर वैधानिक पंजीकरण, CSR-1/12A/80G फाइलिंग और टर्नकी प्रोजेक्ट लॉन्च।',
    'stats.servicesLabel': 'परामर्श सेवाएँ',
    'stats.servicesTimeframe': '4 प्रमुख प्रभाग',
    'stats.servicesContext':
      'व्यवसाय, प्ले स्कूल, चुनाव प्रचार और एनजीओ विकास में सक्रिय विशेषज्ञ सेवाएँ।',

    // Services Hub Page
    'services.eyebrow': 'संपूर्ण सेवा पोर्टफोलियो',
    'services.heading': 'चार प्रमुख प्रभागों में हमारी परामर्श सेवाएँ',
    'services.description':
      'TiyaSo Advisory Consultation (Tiyaso Pvt Ltd) द्वारा भारत भर में व्यवसाय वृद्धि, प्ले स्कूल सेटअप, चुनाव प्रचार और एनजीओ विकास हेतु प्रदान की जाने वाली सभी {count} सक्रिय सेवाएँ देखें।',
    'services.allCount': 'सभी ({count})',
    'services.filterPlaceholder': 'कीवर्ड द्वारा सेवाएँ खोजें...',
    'services.empty': 'आपके फ़िल्टर से कोई सेवा नहीं मिली। कृपया खोज शब्द बदलें।',
    'services.detailsSuffix': '{name} विवरण',

    // Packages Page
    'packages.eyebrow': 'पारदर्शी परामर्श पैकेज · 4 प्रमुख प्रभाग',
    'packages.heading': 'भारत के उद्यमों और संस्थानों के लिए संरचित परामर्श पैकेज',
    'packages.description':
      'व्यवसाय वृद्धि, प्ले स्कूल सेटअप, चुनाव प्रचार प्रबंधन और एनजीओ विकास के लिए स्टार्टर, ग्रोथ और एंटरप्राइज़ पैकेज की तुलना करें।',
    'packages.tabbedView': 'प्रभाग अनुसार',
    'packages.allView': 'सभी प्रभाग दिखाएँ',

    // About Page
    'about.heading': 'संस्थागत रणनीति, ज़मीनी क्रियान्वयन और वैधानिक अनुशासन',
    'about.description':
      'Tiyaso Pvt Ltd द्वारा संचालित TiyaSo Advisory Consultation भारत भर में कॉर्पोरेट रणनीतिकारों, प्रारंभिक शिक्षा विशेषज्ञों, चुनावी शोधकर्ताओं और एनजीओ अनुपालन सलाहकारों को एक मंच पर लाता है।',
    'about.scheduleCall': 'डिस्कवरी कॉल निर्धारित करें',
    'about.browseServices': 'सभी {count} सेवाएँ देखें',
    'about.methodologyEyebrow': 'हमारी कार्यप्रणाली',
    'about.methodologyHeading': 'चार-चरणीय कार्य निष्पादन प्रणाली',
    'about.securityEyebrow': 'एंटरप्राइज़ सुरक्षा एवं डेटा गवर्नेंस',
    'about.securityHeading': 'गोपनीय परियोजनाओं और GDPR अनुपालन के लिए निर्मित',
    'about.exploreVerticals': 'हमारे चार परामर्श प्रभाग देखें',

    // Blog Page
    'blog.eyebrow': 'समाचार, नीति एवं परामर्श विश्लेषण',
    'blog.heading': 'परामर्श गाइड, नियामक अपडेट और विकास लेख',
    'blog.description':
      'कंपनी पंजीकरण, NEP प्ले स्कूल सेटअप, वैधानिक चुनाव रणनीति और भारत में एनजीओ सीएसआर फंडिंग पर व्यावहारिक मार्गदर्शन।',
    'blog.searchPlaceholder': 'लेख और गाइड खोजें...',
    'blog.allCategory': 'सभी',
    'blog.backToBlog': 'समाचार एवं ब्लॉग पर वापस जाएँ',

    // Contact Page & CSR Inquiry
    'contact.eyebrow': '{brand} से संपर्क करें',
    'contact.heading': 'हमारे परामर्श डेस्क से जुड़ें',
    'contact.description':
      'कॉर्पोरेट सलाह, टर्नकी प्ले स्कूल सेटअप, चुनाव प्रचार परामर्श या एनजीओ पंजीकरण व सीएसआर फंडिंग के लिए संपर्क करें।',
    'contact.callDesk': 'कॉल करें',
    'contact.whatsapp': 'व्हाट्सऐप',
    'contact.emailUs': 'ईमेल करें',
    'contact.hqHeading': 'मुख्यालय एवं सीधे संपर्क सूत्र',
    'contact.registeredOffice': 'पंजीकृत कार्यालय',
    'contact.helpline': 'परामर्श हेल्पलाइन एवं व्हाट्सऐप',
    'contact.officialEmail': 'आधिकारिक ईमेल',
    'contact.hours': 'परामर्श समय',
    'contact.regionalDesks': 'क्षेत्रीय डेस्क',
    'contact.bookVideoCall': 'वीडियो या कार्यालय परामर्श बुक करें',
    'contact.whatsappDesk': 'व्हाट्सऐप परामर्श डेस्क पर चैट करें',
    'contact.csrBoxEyebrow': 'कॉर्पोरेट सीएसआर एवं संस्थागत दाता',
    'contact.csrBoxHeading': 'सत्यापित एनजीओ कार्यान्वयन भागीदार खोज रहे हैं?',
    'contact.csrBoxDesc':
      'सीएसआर कंपनियाँ, PSU, फाउंडेशन और संस्थागत दाता अनुसूची VII परियोजना क्रियान्वयन, CSR-1/12A/80G जाँच और प्रभाव मूल्यांकन हेतु हमारे CSR डेस्क से जुड़ सकते हैं।',
    'contact.csrBoxCta': 'सीएसआर एवं दाता पूछताछ फ़ॉर्म खोलें →',
    'contact.tabGeneral': 'सामान्य एवं प्रभाग पूछताछ',
    'contact.tabCsr': 'सीएसआर कंपनियाँ एवं दाता',
    'contact.sendMessageHeading': 'संदेश भेजें',
    'contact.sendMessageDesc':
      'अपनी आवश्यकताएँ साझा करें; हमारे प्रभाग प्रमुख एक कार्य दिवस के भीतर उत्तर देंगे।',
    'contact.csrHeading': 'सीएसआर कंपनियाँ एवं संस्थागत दाता पूछताछ',
    'contact.csrDesc':
      'सत्यापित एनजीओ चयन, अनुसूची VII परियोजना क्रियान्वयन, ड्यू डिलिजेंस या अनुदान प्रभाव मूल्यांकन के लिए हमारे सीएसआर पार्टनरशिप डेस्क से जुड़ें।',
    'contact.sendInquiry': 'पूछताछ भेजें',

    // Footer & Newsletter
    'footer.verticalsHeading': 'परामर्श प्रभाग',
    'footer.companyHeading': 'कंपनी',
    'footer.csrLink': 'सीएसआर एवं दाता पूछताछ',
    'footer.adminPortal': 'एडमिन पोर्टल',
    'footer.whatsappDesk': 'व्हाट्सऐप परामर्श डेस्क',
    'footer.newsletterHeading': 'मासिक परामर्श समाचार पत्र',
    'footer.newsletterPlaceholder': 'अपना ईमेल दर्ज करें',
    'footer.complianceLine':
      'GDPR-अनुपालित डेटा सुरक्षा · AES-256-GCM एन्क्रिप्टेड रिकॉर्ड · क्षेत्रीय डेस्क: {offices}',
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.en;

export function translate(
  lang: LanguageCode,
  key: TranslationKey,
  vars?: Record<string, string | number>
): string {
  const dict = TRANSLATIONS[lang] ?? TRANSLATIONS.en;
  const template: string = dict[key] ?? TRANSLATIONS.en[key] ?? key;
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (_, token: string) =>
    vars[token] !== undefined ? String(vars[token]) : `{${token}}`
  );
}
