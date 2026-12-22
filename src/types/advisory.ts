export type VerticalSlug =
  | 'business-growth'
  | 'play-school'
  | 'election-campaign'
  | 'ngo-growth';

export type PackageCategorySlug = VerticalSlug | 'digital-india';

export type RoleKey =
  | 'super_admin'
  | 'content_editor'
  | 'operations_manager'
  | 'compliance_auditor';

export type StaticRoutePath =
  | '/'
  | '/about'
  | '/services'
  | '/packages'
  | '/shop'
  | '/services/business-growth'
  | '/services/play-school'
  | '/services/election-campaign'
  | '/services/ngo-growth'
  | '/services/digital-india'
  | '/blog'
  | '/contact'
  | '/privacy-policy'
  | '/terms-and-conditions'
  | '/admin';

export type RoutePath = StaticRoutePath | `/blog/${string}`;

export interface VerticalMeta {
  slug: VerticalSlug;
  indexLabel: string;
  title: string;
  shortTitle: string;
  hindiSubtitle: string;
  tagline: string;
  description: string;
  aboutPractice: string;
  heroImage: string;
  heroAlt: string;
  keyMetricValue: string;
  keyMetricLabel: string;
  highlights: string[];
  complianceNote?: string;
  seoTitle?: string;
  seoDescription?: string;
  quickAnswer?: string;
  idealFor?: string[];
  relatedVerticals?: VerticalSlug[];
}

export interface ServiceItem {
  id: string;
  vertical: VerticalSlug;
  subCategory?: string;
  number: number;
  title: string;
  summary: string;
  deliverables?: string[];
  featured?: boolean;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FaqItem {
  id: string;
  vertical: VerticalSlug;
  topic: string;
  question: string;
  answer: string;
  order: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  category: string;
  author: string;
  authorRole?: string;
  excerpt: string;
  content: string;
  coverImage: string;
  coverAlt?: string;
  readTimeMinutes: number;
  published: boolean;
  publishedAt: string;
  updatedAt: string;
  seoTitle?: string;
  seoDescription?: string;
  relatedVertical?: VerticalSlug;
  references?: string[];
  faqs?: Array<{ question: string; answer: string }>;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  organization: string;
  city: string;
  vertical: VerticalSlug;
  quote: string;
  outcome: string;
  metricValue?: string;
  metricLabel?: string;
  engagementScope?: string;
  timeframe?: string;
  logoUrl?: string;
  active?: boolean;
  order?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface HeroSlide {
  id: string;
  vertical: VerticalSlug;
  kicker: string;
  headline: string;
  description: string;
  image: string;
  imageAlt: string;
  primaryCta: string;
  secondaryCta: string;
  statValue: string;
  statLabel: string;
}

export interface Appointment {
  id: string;
  referenceCode: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  organization?: string;
  vertical: VerticalSlug;
  serviceTitle?: string;
  preferredDate: string;
  preferredSlot: string;
  notes?: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  gdprConsent: boolean;
  encryptedPayload?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  vertical?: string;
  subject: string;
  message: string;
  status: 'new' | 'in-review' | 'resolved';
  createdAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  subscribedAt: string;
  active: boolean;
}

export interface SiteConfig {
  id: string;
  brandName: string;
  poweredBy: string;
  logoDataUrl: string;
  headerCtaLabel: string;
  announcementText: string;
  showAnnouncement: boolean;
  footerTagline: string;
  copyrightText: string;
  newsletterHeading: string;
  contactEmail: string;
  contactPhone: string;
  whatsappNumber: string;
  officeAddress: string;
  workingHours: string;
  regionalOffices: string;
  linkedinUrl: string;
  twitterUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  youtubeUrl: string;
  packagesPageEyebrow?: string;
  packagesPageHeading?: string;
  packagesPageDescription?: string;
  packagesDeliveryNote?: string;
  packagesPageSeoTitle?: string;
  packagesPageSeoDescription?: string;
  testimonialsEyebrow?: string;
  testimonialsHeading?: string;
  googleSheetsWebhookUrl?: string;
  updatedAt: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: RoleKey;
  department: string;
  mfaEnabled: boolean;
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  resource: string;
  details: string;
  severity: 'info' | 'warning' | 'security';
  region: string;
  timestamp: string;
}

export interface EmailNotification {
  id: string;
  recipientEmail: string;
  subject: string;
  template:
    | 'appointment_confirmation'
    | 'appointment_status'
    | 'contact_acknowledgement'
    | 'package_enquiry_acknowledgement'
    | 'digital_order_confirmation'
    | 'newsletter_welcome'
    | 'security_alert';
  preview: string;
  deliveryStatus: 'dispatched' | 'queued' | 'failed';
  createdAt: string;
}

export interface CloudBackup {
  id: string;
  label: string;
  createdBy: string;
  recordCount: number;
  sizeBytes: number;
  encryption: string;
  checksumSha256: string;
  region: string;
  createdAt: string;
  encryptedBlob?: string;
}

export type PackagePricingType = 'fixed' | 'starting_from' | 'contact';

export type PackageCtaType = 'enquiry' | 'contact' | 'whatsapp' | 'custom_link';

export type PackageCardTheme = 'classic' | 'navy' | 'gold';

export type PackageIconKey =
  | 'briefcase'
  | 'trending'
  | 'crown'
  | 'heart'
  | 'shield'
  | 'award'
  | 'graduation'
  | 'sparkles'
  | 'megaphone'
  | 'compass'
  | 'layers'
  | 'target'
  | 'monitor';

export type PackageEnquiryStatus =
  | 'New'
  | 'Contacted'
  | 'In Progress'
  | 'Converted'
  | 'Closed';

export interface PackageFeatureItem {
  id: string;
  text: string;
  description?: string;
  highlighted?: boolean;
}

export interface PackageCategory {
  id: PackageCategorySlug;
  slug: PackageCategorySlug;
  name: string;
  displayTitle: string;
  subtitle: string;
  description: string;
  icon: PackageIconKey;
  image: string;
  displayOrder: number;
  isActive: boolean;
  updatedAt: string;
}

export interface AdvisoryPackage {
  id: string;
  categoryId: PackageCategorySlug;
  name: string;
  slug: string;
  subtitle: string;
  shortDescription: string;
  fullDescription: string;
  pricingType: PackagePricingType;
  price: number | null;
  previousPrice: number | null;
  currency: string;
  discountLabel: string;
  duration: string;
  features: PackageFeatureItem[];
  additionalBenefits: string[];
  icon: PackageIconKey;
  image: string;
  cardTheme: PackageCardTheme;
  badgeText: string;
  isPopular: boolean;
  isRecommended: boolean;
  isFeatured: boolean;
  isDraftSample: boolean;
  ctaText: string;
  ctaType: PackageCtaType;
  ctaCustomUrl: string;
  termsAndConditions: string;
  isPublished: boolean;
  isActive: boolean;
  displayOrder: number;
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  createdAt: string;
  updatedAt: string;
}

export interface PackageEnquiry {
  id: string;
  referenceCode: string;
  fullName: string;
  phone: string;
  email: string;
  city: string;
  categoryId: PackageCategorySlug;
  categoryName: string;
  packageId: string;
  packageName: string;
  packagePriceLabel: string;
  message: string;
  status: PackageEnquiryStatus;
  createdAt: string;
  updatedAt: string;
}

export type DigitalProductCategory =
  | 'pdf'
  | 'documents'
  | 'software'
  | 'templates';

export type DigitalDeliveryMethod = 'instant_download' | 'email_and_whatsapp';

export type DigitalOrderStatus =
  | 'Pending Payment'
  | 'Payment Verified'
  | 'Delivered'
  | 'Cancelled';

export type PaymentGatewayId =
  | 'razorpay'
  | 'cashfree'
  | 'paytm'
  | 'payu'
  | 'phonepe'
  | 'instamojo';

export type PaymentGatewayMode = 'test' | 'live';

export type DigitalPaymentMethod = PaymentGatewayId;

export interface PaymentGatewayConfig {
  id: PaymentGatewayId;
  name: string;
  tagline: string;
  checkoutDescription: string;
  supportedModes: string[];
  enabled: boolean;
  isDefault: boolean;
  mode: PaymentGatewayMode;
  checkoutUrl: string;
  displayOrder: number;
  updatedAt: string;
}

export interface DigitalProduct {
  id: string;
  title: string;
  slug: string;
  category: DigitalProductCategory;
  vertical?: VerticalSlug;
  shortDescription: string;
  fullDescription: string;
  price: number;
  originalPrice: number | null;
  currency: string;
  fileFormat: string;
  fileSize: string;
  version: string;
  licenseType: string;
  deliveryMethod: DigitalDeliveryMethod;
  downloadUrl: string;
  previewHighlights: string[];
  systemRequirements: string;
  coverImage: string;
  badgeText: string;
  featured: boolean;
  isPublished: boolean;
  isActive: boolean;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface DigitalCartItem {
  productId: string;
  quantity: number;
}

export interface DigitalOrderItem {
  productId: string;
  title: string;
  category: DigitalProductCategory;
  fileFormat: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  downloadUrl?: string;
}

export interface DigitalOrder {
  id: string;
  referenceCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  organization: string;
  city: string;
  items: DigitalOrderItem[];
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  currency: string;
  paymentMethod: DigitalPaymentMethod;
  paymentReference: string;
  notes: string;
  status: DigitalOrderStatus;
  createdAt: string;
  updatedAt: string;
}


