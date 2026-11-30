import type { BlogPost, ServiceItem, VerticalSlug } from '../types/advisory';
import { validateContactInquiryWithZod } from './enquirySchemas';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_REGEX = /^[+]?[\d\s\-()]{7,20}$/;

export function validateEmail(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length >= 5 && trimmed.length <= 160 && EMAIL_REGEX.test(trimmed);
}

export function validatePhone(phone: string): boolean {
  const trimmed = phone.trim();
  return trimmed.length >= 7 && trimmed.length <= 24 && PHONE_REGEX.test(trimmed);
}

export function validateSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface AppointmentDraft {
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  organization: string;
  vertical: VerticalSlug;
  serviceTitle: string;
  preferredDate: string;
  preferredSlot: string;
  notes: string;
  gdprConsent: boolean;
}

export function validateAppointmentInput(draft: AppointmentDraft): Record<string, string> {
  const errors: Record<string, string> = {};
  if (draft.clientName.trim().length < 2) {
    errors.clientName = 'Please enter your full name (at least 2 characters).';
  }
  if (!validateEmail(draft.clientEmail)) {
    errors.clientEmail = 'Please enter a valid work or personal email address.';
  }
  if (!validatePhone(draft.clientPhone)) {
    errors.clientPhone = 'Please enter a valid 10-digit phone or WhatsApp number.';
  }
  if (!draft.preferredDate) {
    errors.preferredDate = 'Please select a preferred consultation date.';
  }
  if (!draft.preferredSlot) {
    errors.preferredSlot = 'Please select an available time slot.';
  }
  if (!draft.gdprConsent) {
    errors.gdprConsent = 'Please confirm consent to GDPR-compliant data processing.';
  }
  return errors;
}

export interface InquiryDraft {
  name: string;
  email: string;
  phone: string;
  vertical: string;
  subject: string;
  message: string;
}

export function validateInquiryInput(draft: InquiryDraft): Record<string, string> {
  return validateContactInquiryWithZod(draft).errors;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 120);
}

export interface SiteSearchResult {
  type: 'service' | 'blog' | 'page';
  id: string;
  title: string;
  subtitle: string;
  excerpt?: string;
  route: string;
  vertical?: VerticalSlug;
}

export function searchSiteContent(
  query: string,
  services: ServiceItem[],
  posts: BlogPost[]
): SiteSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const staticPages: SiteSearchResult[] = [
    {
      type: 'page',
      id: 'page-home',
      title: 'Home — TiyaSo Advisory Consultation',
      subtitle: 'Featured updates, four business verticals, and client booking',
      route: '/',
    },
    {
      type: 'page',
      id: 'page-about',
      title: 'About Us — Tiyaso Pvt Ltd',
      subtitle: 'Leadership, advisory methodology, and GDPR compliance standards',
      route: '/about',
    },
    {
      type: 'page',
      id: 'page-services',
      title: 'Our Services Directory',
      subtitle: 'Complete catalog across Business, Play School, Election & NGO verticals',
      route: '/services',
    },
    {
      type: 'page',
      id: 'page-packages',
      title: 'Our Consulting Packages',
      subtitle: 'Starter, Growth & Premium packages for Business, NGO, Play School & Election',
      route: '/packages',
    },
    {
      type: 'page',
      id: 'page-business',
      title: 'Business Growth & Development Services',
      subtitle: 'Startup, MSME, GST, Franchise, Funding & Digital Marketing',
      route: '/services/business-growth',
      vertical: 'business-growth',
    },
    {
      type: 'page',
      id: 'page-playschool',
      title: 'Play School Setup & Development Services',
      subtitle: 'Montessori curriculum, franchise, interiors, ERP & admissions',
      route: '/services/play-school',
      vertical: 'play-school',
    },
    {
      type: 'page',
      id: 'page-election',
      title: 'Election Campaign & Political Consulting Services',
      subtitle: 'Constituency research, war room, candidate branding & outreach',
      route: '/services/election-campaign',
      vertical: 'election-campaign',
    },
    {
      type: 'page',
      id: 'page-ngo',
      title: 'NGO Growth & Development Services',
      subtitle: '12A/80G/FCRA, CSR Funding, Government Grants & Compliance',
      route: '/services/ngo-growth',
      vertical: 'ngo-growth',
    },
    {
      type: 'page',
      id: 'page-blog',
      title: 'News & Advisory Blog',
      subtitle: 'Research briefs, regulatory updates, and strategic playbooks',
      route: '/blog',
    },
    {
      type: 'page',
      id: 'page-contact',
      title: 'Contact Us',
      subtitle: 'Direct office inquiry, regional desks, and consultation scheduling',
      route: '/contact',
    },
  ];

  const pageMatches = staticPages.filter(
    (p) =>
      p.title.toLowerCase().includes(q) || p.subtitle.toLowerCase().includes(q)
  );

  const serviceMatches: SiteSearchResult[] = services
    .filter(
      (s) =>
        s.active &&
        (s.title.toLowerCase().includes(q) ||
          s.summary.toLowerCase().includes(q) ||
          (s.subCategory && s.subCategory.toLowerCase().includes(q)))
    )
    .slice(0, 14)
    .map((s) => ({
      type: 'service',
      id: s.id,
      title: s.title,
      subtitle: s.subCategory ? `${s.vertical.replace('-', ' ')} · ${s.subCategory}` : s.vertical.replace('-', ' '),
      excerpt: s.summary,
      route: `/services/${s.vertical}`,
      vertical: s.vertical,
    }));

  const blogMatches: SiteSearchResult[] = posts
    .filter(
      (p) =>
        p.published &&
        (p.title.toLowerCase().includes(q) ||
          p.excerpt.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q))
    )
    .slice(0, 6)
    .map((p) => ({
      type: 'blog',
      id: p.id,
      title: p.title,
      subtitle: `${p.category} · ${p.readTimeMinutes} min read`,
      excerpt: p.excerpt,
      route: `/blog/${p.slug}`,
    }));

  return [...pageMatches, ...serviceMatches, ...blogMatches];
}

export function generateReferenceCode(prefix = 'TSA'): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${num}`;
}
