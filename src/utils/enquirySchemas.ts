import { z } from 'zod';

const PHONE_REGEX = /^[+]?[\d\s\-()]{7,20}$/;

const phoneRequiredSchema = z
  .string()
  .trim()
  .min(7, 'Please enter a valid 10-digit phone or WhatsApp number.')
  .max(24, 'Phone number cannot exceed 24 characters.')
  .regex(PHONE_REGEX, 'Please enter a valid 10-digit phone or WhatsApp number.');

const phoneOptionalSchema = z
  .string()
  .trim()
  .refine((val) => {
    if (!val) return true;
    const digits = val.replace(/\D/g, '');
    return (
      val.length >= 10 &&
      val.length <= 24 &&
      PHONE_REGEX.test(val) &&
      digits.length >= 10 &&
      digits.length <= 15
    );
  }, 'Please enter a valid 10–15 digit phone or WhatsApp number (e.g. +91 72578 22090).');

const emailRequiredSchema = z
  .string()
  .trim()
  .min(1, 'Email address is required.')
  .max(160, 'Email address cannot exceed 160 characters.')
  .email('Please enter a valid email address (e.g. name@company.in).');

export const packageEnquirySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Please enter your full name (2–120 characters).')
    .max(120, 'Full name cannot exceed 120 characters.'),
  phone: phoneRequiredSchema,
  email: emailRequiredSchema,
  city: z
    .string()
    .trim()
    .min(2, 'Please enter your city or location.')
    .max(80, 'City or location cannot exceed 80 characters.'),
  message: z
    .string()
    .trim()
    .min(10, 'Please share brief details about your requirement (10–2,000 characters).')
    .max(2000, 'Requirement details cannot exceed 2,000 characters.'),
});

export type PackageEnquiryFormValues = z.infer<typeof packageEnquirySchema>;
export type PackageEnquiryField = keyof PackageEnquiryFormValues;

export const CONTACT_INQUIRY_VERTICALS = [
  'business-growth',
  'play-school',
  'election-campaign',
  'ngo-growth',
  'digital-india',
  'general',
] as const;

export const contactInquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your full name (at least 2 characters).')
    .max(120, 'Full name cannot exceed 120 characters.')
    .refine(
      (val) => /[a-zA-Z\u0900-\u097F].*[a-zA-Z\u0900-\u097F]/.test(val),
      'Please enter a valid name containing letters.'
    ),
  email: emailRequiredSchema,
  phone: phoneOptionalSchema,
  vertical: z
    .string()
    .trim()
    .refine(
      (val) =>
        !val ||
        (CONTACT_INQUIRY_VERTICALS as readonly string[]).includes(val),
      'Please select a valid advisory vertical.'
    )
    .default('general'),
  subject: z
    .string()
    .trim()
    .min(3, 'Please add a short subject for your inquiry (at least 3 characters).')
    .max(180, 'Subject cannot exceed 180 characters.')
    .refine(
      (val) => /[a-zA-Z0-9\u0900-\u097F]{2,}/.test(val),
      'Please enter a meaningful subject for your inquiry.'
    ),
  message: z
    .string()
    .trim()
    .min(10, 'Please describe your requirement (at least 10 characters).')
    .max(2000, 'Message cannot exceed 2,000 characters.')
    .refine(
      (val) => /[a-zA-Z0-9\u0900-\u097F]{3,}/.test(val),
      'Please include clear details about your advisory requirement.'
    ),
});

export type ContactInquiryFormValues = z.infer<typeof contactInquirySchema>;
export type ContactInquiryField = keyof ContactInquiryFormValues;

export const CSR_DONOR_TYPES = [
  'Corporate CSR (Section 135)',
  'PSU / Government Enterprise',
  'Philanthropic Foundation / Trust',
  'Family Office / HNI Donor',
  'Institutional / International Donor',
] as const;

export const CSR_FOCUS_AREAS = [
  'Education & Literacy',
  'Healthcare & Nutrition',
  'Livelihood & Skill Development',
  'Environment & Sustainability',
  'Rural Development & Infrastructure',
  'Women Empowerment & Inclusion',
  'Multi-Sector Schedule VII Mandate',
] as const;

export const CSR_BUDGET_BANDS = [
  'Under ₹10 Lakhs',
  '₹10 Lakhs – ₹50 Lakhs',
  '₹50 Lakhs – ₹2 Crores',
  '₹2 Crores – ₹5 Crores',
  'Above ₹5 Crores',
  'To Be Discussed',
] as const;

export type CsrDonorType = (typeof CSR_DONOR_TYPES)[number];
export type CsrFocusArea = (typeof CSR_FOCUS_AREAS)[number];
export type CsrBudgetBand = (typeof CSR_BUDGET_BANDS)[number];

export const csrDonorInquirySchema = z.object({
  organizationName: z
    .string()
    .trim()
    .min(2, 'Please enter your company, foundation, or donor organization name.')
    .max(120, 'Organization name cannot exceed 120 characters.'),
  donorType: z.enum(CSR_DONOR_TYPES, {
    error: 'Please select your donor or corporate entity category.',
  }),
  contactName: z
    .string()
    .trim()
    .min(2, 'Please enter the contact person’s full name (2–120 characters).')
    .max(120, 'Contact name cannot exceed 120 characters.'),
  designation: z
    .string()
    .trim()
    .max(80, 'Designation cannot exceed 80 characters.')
    .optional()
    .default(''),
  email: emailRequiredSchema,
  phone: phoneRequiredSchema,
  geography: z
    .string()
    .trim()
    .min(2, 'Please specify your city or target implementation state/district.')
    .max(100, 'Location cannot exceed 100 characters.'),
  focusArea: z.enum(CSR_FOCUS_AREAS, {
    error: 'Please choose a Schedule VII thematic focus area.',
  }),
  budgetBand: z.enum(CSR_BUDGET_BANDS, {
    error: 'Please select an indicative CSR or grant allocation band.',
  }),
  registrationOrTimeline: z
    .string()
    .trim()
    .max(120, 'CIN or timeline note cannot exceed 120 characters.')
    .optional()
    .default(''),
  objectives: z
    .string()
    .trim()
    .min(
      15,
      'Please share brief details on your CSR mandate, partner vetting, or impact objectives (at least 15 characters).'
    )
    .max(1600, 'Project brief cannot exceed 1,600 characters.'),
});

export type CsrDonorInquiryFormValues = z.input<typeof csrDonorInquirySchema>;
export type ValidatedCsrDonorInquiryValues = z.output<typeof csrDonorInquirySchema>;
export type CsrDonorInquiryField = keyof CsrDonorInquiryFormValues;

/**
 * Strict pre-dispatch Zod schema executed directly before triggering the
 * Google Sheets Apps Script webhook, ensuring valid email format and
 * required lead fields are always satisfied.
 */
export const googleSheetLeadPayloadSchema = z.object({
  timestamp: z.string().trim().min(1, 'Timestamp is required.'),
  date: z.string().trim().min(1, 'Date is required.'),
  referenceCode: z.string().trim().min(1, 'Reference code is required.'),
  leadType: z.enum([
    'Package Enquiry',
    'Contact Inquiry',
    'CSR / Donor Inquiry',
    'Consultation Booking',
    'Newsletter Signup',
    'Test Lead',
  ]),
  name: z.string().trim().min(2, 'Lead name is required.'),
  phone: z.string().trim().max(32),
  email: emailRequiredSchema,
  city: z.string().trim().max(120),
  category: z.string().trim().max(120),
  packageName: z.string().trim().max(200),
  price: z.string().trim().max(120),
  message: z.string().trim().min(1, 'Lead message is required.').max(2500),
  status: z.string().trim().min(1),
  sourceUrl: z.string().trim().max(500),
});

function formatZodFieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!errors[key]) {
      errors[key] = issue.message;
    }
  }
  return errors;
}

/**
 * Validates a single Package Enquiry field in real time (onChange / onBlur).
 */
export function validatePackageEnquiryField(
  field: PackageEnquiryField,
  value: string
): string | undefined {
  const fieldSchema = packageEnquirySchema.shape[field];
  const result = fieldSchema.safeParse(value);
  if (result.success) return undefined;
  return result.error.issues[0]?.message;
}

/**
 * Validates all Package Enquiry fields via Zod before submission & Sheets sync.
 */
export function validatePackageEnquiryWithZod(
  draft: PackageEnquiryFormValues
): {
  success: boolean;
  errors: Record<string, string>;
  data?: PackageEnquiryFormValues;
} {
  const parsed = packageEnquirySchema.safeParse(draft);
  if (parsed.success) {
    return { success: true, errors: {}, data: parsed.data };
  }
  return {
    success: false,
    errors: formatZodFieldErrors(parsed.error),
  };
}

/**
 * Validates a single Contact / Vertical Enquiry field in real time (onChange / onBlur).
 */
export function validateContactInquiryField(
  field: ContactInquiryField,
  value: string
): string | undefined {
  const fieldSchema = contactInquirySchema.shape[field];
  const result = fieldSchema.safeParse(value);
  if (result.success) return undefined;
  return result.error.issues[0]?.message;
}

/**
 * Validates all Contact / Vertical Enquiry fields via Zod before submission & Sheets sync.
 */
export function validateContactInquiryWithZod(
  draft: ContactInquiryFormValues
): {
  success: boolean;
  errors: Record<string, string>;
  data?: ContactInquiryFormValues;
} {
  const parsed = contactInquirySchema.safeParse(draft);
  if (parsed.success) {
    return { success: true, errors: {}, data: parsed.data };
  }
  return {
    success: false,
    errors: formatZodFieldErrors(parsed.error),
  };
}

/**
 * Validates a single CSR Companies & Donors Inquiry field in real time (onChange / onBlur).
 */
export function validateCsrDonorInquiryField(
  field: CsrDonorInquiryField,
  value: string
): string | undefined {
  const fieldSchema = csrDonorInquirySchema.shape[field];
  const result = fieldSchema.safeParse(value);
  if (result.success) return undefined;
  return result.error.issues[0]?.message;
}

/**
 * Validates all CSR Companies & Donors Inquiry fields via Zod before submission & Sheets sync.
 */
export function validateCsrDonorInquiryWithZod(
  draft: CsrDonorInquiryFormValues
): {
  success: boolean;
  errors: Record<string, string>;
  data?: ValidatedCsrDonorInquiryValues;
} {
  const parsed = csrDonorInquirySchema.safeParse(draft);
  if (parsed.success) {
    return { success: true, errors: {}, data: parsed.data };
  }
  return {
    success: false,
    errors: formatZodFieldErrors(parsed.error),
  };
}

/**
 * Formats a validated CSR / Donor inquiry into Firestore ContactInquiry-compliant
 * fields strictly obeying blueprint length caps (name <= 120, subject <= 180, message <= 2500).
 */
export function formatCsrDonorInquiryRecord(
  data: ValidatedCsrDonorInquiryValues
): {
  name: string;
  subject: string;
  message: string;
} {
  const name = data.contactName.trim().slice(0, 120);
  const rawSubject = `[CSR / Donor] ${data.organizationName} — ${data.focusArea} (${data.budgetBand})`;
  const subject = rawSubject.trim().slice(0, 180);

  const lines = [
    `Organization: ${data.organizationName}`,
    `Donor Category: ${data.donorType}`,
    `Contact Person: ${data.contactName}${data.designation ? ` (${data.designation})` : ''}`,
    `Target Geography: ${data.geography}`,
    `Schedule VII Focus Area: ${data.focusArea}`,
    `Indicative CSR / Grant Budget: ${data.budgetBand}`,
    data.registrationOrTimeline
      ? `CIN / Timeline Note: ${data.registrationOrTimeline}`
      : null,
    '',
    'Partnership Objectives & Brief:',
    data.objectives,
  ].filter((line): line is string => line !== null);

  const message = lines.join('\n').trim().slice(0, 2480);
  return { name, subject, message };
}

export const newsletterSignupSchema = z.object({
  email: emailRequiredSchema,
});

export type NewsletterSignupValues = z.infer<typeof newsletterSignupSchema>;

/**
 * Validates a newsletter signup email via Zod (real-time & pre-submission),
 * returning a trimmed lowercase email when valid.
 */
export function validateNewsletterEmailWithZod(email: string): {
  success: boolean;
  error?: string;
  email?: string;
} {
  const parsed = newsletterSignupSchema.safeParse({ email });
  if (parsed.success) {
    return {
      success: true,
      email: parsed.data.email.toLowerCase(),
    };
  }
  return {
    success: false,
    error: parsed.error.issues[0]?.message || 'Please enter a valid email address.',
  };
}

const DATA_IMAGE_LOGO_REGEX =
  /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/i;

export function isValidTestimonialLogoUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  if (trimmed.length > 450000) return false;
  if (DATA_IMAGE_LOGO_REGEX.test(trimmed)) return true;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const testimonialSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Client name must be at least 2 characters.')
    .max(120, 'Client name cannot exceed 120 characters.'),
  role: z
    .string()
    .trim()
    .min(2, 'Client role or designation is required.')
    .max(120, 'Role cannot exceed 120 characters.'),
  organization: z
    .string()
    .trim()
    .min(2, 'Organization name must be at least 2 characters.')
    .max(160, 'Organization cannot exceed 160 characters.'),
  city: z
    .string()
    .trim()
    .min(2, 'City is required.')
    .max(80, 'City cannot exceed 80 characters.'),
  vertical: z.enum([
    'business-growth',
    'play-school',
    'election-campaign',
    'ngo-growth',
  ]),
  quote: z
    .string()
    .trim()
    .min(15, 'Testimonial quote must be at least 15 characters.')
    .max(1200, 'Testimonial quote cannot exceed 1,200 characters.'),
  outcome: z
    .string()
    .trim()
    .min(3, 'Outcome headline must be at least 3 characters.')
    .max(160, 'Outcome headline cannot exceed 160 characters.'),
  metricValue: z
    .string()
    .trim()
    .max(40, 'Metric value cannot exceed 40 characters.')
    .optional()
    .default(''),
  metricLabel: z
    .string()
    .trim()
    .max(180, 'Metric label cannot exceed 180 characters.')
    .optional()
    .default(''),
  engagementScope: z
    .string()
    .trim()
    .max(180, 'Engagement scope cannot exceed 180 characters.')
    .optional()
    .default(''),
  timeframe: z
    .string()
    .trim()
    .max(60, 'Timeframe cannot exceed 60 characters.')
    .optional()
    .default(''),
  logoUrl: z
    .string()
    .trim()
    .max(450000, 'Logo image exceeds maximum allowed size (450KB).')
    .refine(
      isValidTestimonialLogoUrl,
      'Logo must be a valid HTTPS/HTTP image URL, relative path, or uploaded PNG/JPG/WebP/SVG image.'
    )
    .optional()
    .default(''),
  active: z.boolean().optional().default(true),
  order: z
    .number()
    .int()
    .min(1, 'Display order must be at least 1.')
    .max(500, 'Display order cannot exceed 500.')
    .optional()
    .default(1),
});

export type TestimonialFormValues = z.input<typeof testimonialSchema>;
export type ValidatedTestimonialValues = z.output<typeof testimonialSchema>;

export function validateTestimonialWithZod(draft: TestimonialFormValues): {
  success: boolean;
  errors: Record<string, string>;
  data?: ValidatedTestimonialValues;
} {
  const parsed = testimonialSchema.safeParse(draft);
  if (parsed.success) {
    return { success: true, errors: {}, data: parsed.data };
  }
  return {
    success: false,
    errors: formatZodFieldErrors(parsed.error),
  };
}


