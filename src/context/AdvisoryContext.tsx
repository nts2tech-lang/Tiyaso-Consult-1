import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  verifyBeforeUpdateEmail,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_SITE_CONFIG,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_APPOINTMENTS,
  INITIAL_BACKUPS,
  INITIAL_BLOG_POSTS,
  INITIAL_INQUIRIES,
  INITIAL_NOTIFICATIONS,
  INITIAL_SERVICES,
  INITIAL_SUBSCRIBERS,
  INITIAL_TEAM,
  TESTIMONIALS,
} from '../data/catalog';
import { INITIAL_FAQS } from '../data/faqs';
import {
  INITIAL_PACKAGES,
  INITIAL_PACKAGE_CATEGORIES,
  INITIAL_PACKAGE_ENQUIRIES,
} from '../data/packages';
import {
  INITIAL_DIGITAL_PRODUCTS,
  LEGACY_DEMO_DIGITAL_PRODUCT_IDS,
} from '../data/shopProducts';
import { INITIAL_PAYMENT_GATEWAYS } from '../data/paymentGateways';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type {
  ActivityLog,
  AdvisoryPackage,
  Appointment,
  BlogPost,
  CloudBackup,
  ContactInquiry,
  DigitalCartItem,
  DigitalOrder,
  DigitalOrderStatus,
  DigitalPaymentMethod,
  DigitalProduct,
  EmailNotification,
  FaqItem,
  NewsletterSubscriber,
  PackageCategory,
  PackageCategorySlug,
  PackageEnquiry,
  PackageEnquiryStatus,
  PaymentGatewayConfig,
  PaymentGatewayId,
  PaymentGatewayMode,
  RoleKey,
  RoutePath,
  ServiceItem,
  SiteConfig,
  TeamMember,
  Testimonial,
  VerticalSlug,
} from '../types/advisory';
import {
  OWNER_SUPER_ADMIN_EMAIL,
  emailToAccessDocId,
  evaluateAdminLoginAccess,
  isOwnerSuperAdminEmail,
  mergeAuthorizedTeamRoster,
  normalizeAdminEmail,
  type AdminAccessRecord,
} from '../utils/adminAccess';
import { pushDataLayerEvent } from '../utils/analytics';
import { hasPermission } from '../utils/rbac';
import {
  formatCsrDonorInquiryRecord,
  validateCsrDonorInquiryWithZod,
  validateNewsletterEmailWithZod,
  type CsrDonorInquiryFormValues,
} from '../utils/enquirySchemas';
import {
  buildAppointmentSheetPayload,
  buildContactInquirySheetPayload,
  buildCsrDonorInquirySheetPayload,
  buildNewsletterSubscriberSheetPayload,
  buildPackageEnquirySheetPayload,
  resolveGoogleSheetsWebhookUrl,
  sendLeadToGoogleSheets,
} from '../utils/googleSheets';
import {
  duplicatePackageDraft,
  isLegacySampleCategoryCatalog,
  isLegacySamplePackageCatalog,
  mergeMissingPlaySchoolCatalog,
} from '../utils/packages';
import { normalizePathname, parseAppRoute } from '../utils/seo';
import {
  THEME_STORAGE_KEY,
  type ThemeTransitionOrigin,
  applyThemeToDocument,
  getNextTheme,
  getSystemPrefersDark,
  isValidThemeMode,
  persistThemePreference,
  readStoredTheme,
  resolveInitialTheme,
  runThemeTransition,
} from '../utils/theme';
import {
  ADVISORY_SESSION_CACHE_KEYS,
  clearAdvisorySessionCache,
  invalidateSessionCache,
  isSessionCacheFresh,
  readSessionCache,
  writeSessionCache,
} from '../utils/sessionCache';
import {
  formatAdminFirestoreWriteError,
  mergeRemoteSiteConfig,
  sanitizeBlogPostPayload,
  sanitizeFaqItemPayload,
  sanitizeServiceItemPayload,
  sanitizeSiteConfigPayload,
} from '../utils/firestoreSanitizers';
import {
  addItemToCart,
  computeCartTotals,
  removeItemFromCart,
  sanitizeDigitalOrderPayload,
  sanitizeDigitalProductPayload,
  setCartItemQuantity,
} from '../utils/shop';
import type { ServerGatewaySecretStatus } from '../utils/paymentCrypto';
import {
  isValidPaymentGatewayId,
  mergePaymentGatewaysWithDefaults,
  sanitizePaymentGatewayPayload,
  setDefaultPaymentGateway,
} from '../utils/paymentGateways';
import { generateReferenceCode, slugify } from '../utils/validators';

const STORAGE_KEYS = {
  theme: 'tiyaso_theme',
  services: 'tiyaso_services_v1',
  faqs: 'tiyaso_faqs_v1',
  blogs: 'tiyaso_blogs_v1',
  appointments: 'tiyaso_appointments_v1',
  inquiries: 'tiyaso_inquiries_v1',
  subscribers: 'tiyaso_subscribers_v1',
  siteConfig: 'tiyaso_site_config_v1',
  team: 'tiyaso_team_v1',
  logs: 'tiyaso_logs_v1',
  notifications: 'tiyaso_notifications_v1',
  backups: 'tiyaso_backups_v1',
  mfaSecret: 'tiyaso_mfa_secret_v1',
  mfaEnabled: 'tiyaso_mfa_enabled_v1',
  packageCategories: 'tiyaso_package_categories_v3',
  packages: 'tiyaso_packages_v3',
  packageEnquiries: 'tiyaso_package_enquiries_v1',
  testimonials: 'tiyaso_testimonials_v1',
  digitalProducts: 'tiyaso_digital_products_v2',
  digitalOrders: 'tiyaso_digital_orders_v1',
  shopCart: 'tiyaso_shop_cart_v1',
  customerOrders: 'tiyaso_customer_orders_v1',
  paymentGateways: 'tiyaso_payment_gateways_v1',
  deletedRecordIds: 'tiyaso_deleted_record_ids_v1',
};

type DeletableEntityBucket =
  | 'services'
  | 'faqs'
  | 'blogPosts'
  | 'packages'
  | 'testimonials'
  | 'digitalProducts'
  | 'digitalOrders';

type DeletedRecordMap = Record<DeletableEntityBucket, string[]>;

const EMPTY_DELETED_RECORDS: DeletedRecordMap = {
  services: [],
  faqs: [],
  blogPosts: [],
  packages: [],
  testimonials: [],
  digitalProducts: [],
  digitalOrders: [],
};

function loadDeletedRecordSet(bucket: DeletableEntityBucket): Set<string> {
  const all = loadLocal<Partial<DeletedRecordMap>>(
    STORAGE_KEYS.deletedRecordIds,
    EMPTY_DELETED_RECORDS
  );
  const list = Array.isArray(all[bucket]) ? all[bucket] : [];
  return new Set(list.filter((id): id is string => typeof id === 'string'));
}

function recordDeletedEntityId(bucket: DeletableEntityBucket, id: string): void {
  const all = loadLocal<Partial<DeletedRecordMap>>(
    STORAGE_KEYS.deletedRecordIds,
    EMPTY_DELETED_RECORDS
  );
  const nextSet = new Set(Array.isArray(all[bucket]) ? all[bucket] : []);
  nextSet.add(id);
  saveLocal(STORAGE_KEYS.deletedRecordIds, {
    ...EMPTY_DELETED_RECORDS,
    ...all,
    [bucket]: Array.from(nextSet).slice(-400),
  });
}

function removeDeletedEntityId(bucket: DeletableEntityBucket, id: string): void {
  const all = loadLocal<Partial<DeletedRecordMap>>(
    STORAGE_KEYS.deletedRecordIds,
    EMPTY_DELETED_RECORDS
  );
  const existing = Array.isArray(all[bucket]) ? all[bucket] : [];
  if (!existing.includes(id)) return;
  saveLocal(STORAGE_KEYS.deletedRecordIds, {
    ...EMPTY_DELETED_RECORDS,
    ...all,
    [bucket]: existing.filter((item) => item !== id),
  });
}

const INITIAL_TESTIMONIALS: Testimonial[] = TESTIMONIALS.map((item, idx) => ({
  ...item,
  metricValue: item.metricValue ?? '',
  metricLabel: item.metricLabel ?? '',
  engagementScope: item.engagementScope ?? '',
  timeframe: item.timeframe ?? '',
  logoUrl: item.logoUrl ?? '',
  active: item.active ?? true,
  order: item.order ?? idx + 1,
  createdAt: item.createdAt ?? DEFAULT_SITE_CONFIG.updatedAt,
  updatedAt: item.updatedAt ?? DEFAULT_SITE_CONFIG.updatedAt,
}));

function normalizeTestimonialRecord(
  item: Testimonial,
  fallbackOrder: number,
  now: string
): Testimonial {
  return {
    id: item.id,
    name: item.name.trim().slice(0, 120),
    role: item.role.trim().slice(0, 120),
    organization: item.organization.trim().slice(0, 160),
    city: item.city.trim().slice(0, 80),
    vertical: item.vertical,
    quote: item.quote.trim().slice(0, 1200),
    outcome: item.outcome.trim().slice(0, 160),
    metricValue: (item.metricValue ?? '').trim().slice(0, 40),
    metricLabel: (item.metricLabel ?? '').trim().slice(0, 180),
    engagementScope: (item.engagementScope ?? '').trim().slice(0, 180),
    timeframe: (item.timeframe ?? '').trim().slice(0, 60),
    logoUrl: (item.logoUrl ?? '').trim().slice(0, 450000),
    active: item.active ?? true,
    order: Math.min(500, Math.max(1, Math.round(item.order ?? fallbackOrder))),
    createdAt: item.createdAt || now,
    updatedAt: item.updatedAt || now,
  };
}

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted sandboxes
  }
}

export interface BookingPrefill {
  vertical?: VerticalSlug;
  serviceTitle?: string;
}

interface AdvisoryContextValue {
  route: RoutePath;
  pathname: string;
  activeBlogSlug: string | null;
  isNotFound: boolean;
  navigate: (to: RoutePath, hash?: string) => void;
  darkMode: boolean;
  toggleDarkMode: (origin?: ThemeTransitionOrigin | HTMLElement | null) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  bookingOpen: boolean;
  bookingPrefill: BookingPrefill;
  openBookingModal: (prefill?: BookingPrefill) => void;
  closeBookingModal: () => void;

  // Data state
  services: ServiceItem[];
  faqs: FaqItem[];
  blogPosts: BlogPost[];
  appointments: Appointment[];
  inquiries: ContactInquiry[];
  subscribers: NewsletterSubscriber[];
  siteConfig: SiteConfig;
  teamMembers: TeamMember[];
  activityLogs: ActivityLog[];
  emailNotifications: EmailNotification[];
  cloudBackups: CloudBackup[];
  packageCategories: PackageCategory[];
  packages: AdvisoryPackage[];
  packageEnquiries: PackageEnquiry[];
  testimonials: Testimonial[];
  digitalProducts: DigitalProduct[];
  digitalOrders: DigitalOrder[];
  shopCart: DigitalCartItem[];
  recentCustomerOrders: DigitalOrder[];
  paymentGateways: PaymentGatewayConfig[];
  digitalProductsLoading: boolean;
  packagesLoading: boolean;
  servicesLoading: boolean;
  testimonialsLoading: boolean;
  blogPostsLoading: boolean;
  packagesError: string | null;
  pageViews: number;

  // Auth, MFA & RBAC
  firebaseUser: User | null;
  authReady: boolean;
  authChecking: boolean;
  adminAccessError: string | null;
  clearAdminAccessError: () => void;
  adminSessionMode: 'none' | 'credentials' | 'firebase';
  adminAuthStatus: {
    loading: boolean;
    backendAvailable: boolean;
    mode: 'env' | 'claimed' | 'unclaimed';
    configured: boolean;
    defaultEmail: string;
    canRotateInApp: boolean;
    updatedAt: string | null;
  };
  adminSessionExpiresAt: string | null;
  hasServerCredentialSession: boolean;
  mfaEnabled: boolean;
  mfaVerified: boolean;
  mfaSecret: string;
  activeRole: RoleKey;
  activeActorEmail: string;
  refreshAdminAuthStatus: () => Promise<void>;
  setupInitialAdminCredentials: (input: {
    email: string;
    password: string;
    confirmPassword: string;
  }) => Promise<void>;
  signInWithCredentials: (email: string, password: string) => Promise<void>;
  signInWithGoogleAdmin: () => Promise<void>;
  updateAdminCredentials: (input: {
    currentPassword: string;
    newEmail?: string;
    newPassword?: string;
    confirmPassword?: string;
  }) => Promise<{ email: string; emailChanged: boolean; passwordChanged: boolean; firebaseNote?: string }>;
  requestAdminPasswordReset: (email: string) => Promise<{
    message: string;
    emailProviderConfigured: boolean;
    firebaseEmailDispatched: boolean;
  }>;
  completeAdminPasswordReset: (input: {
    email: string;
    token: string;
    newPassword: string;
    confirmPassword: string;
  }) => Promise<{ email: string; message: string }>;
  resetAdminPasswordWithGoogle: (input: {
    newPassword: string;
    confirmPassword: string;
  }) => Promise<{ email: string; message: string }>;
  fetchAdminEmailStatus: () => Promise<{
    configured: boolean;
    fromEmail: string;
    isCustomDomain: boolean;
    adminRecipient: string;
  } | null>;
  sendTestAdminEmail: () => Promise<{
    ok: boolean;
    recipient: string;
    usedFallbackSender: boolean;
    message: string;
  }>;
  submitIndexNowPing: (urls?: string[]) => Promise<{
    ok: boolean;
    status?: number;
    submittedCount: number;
    host: string;
    keyLocation: string;
    submittedUrls: string[];
    message: string;
  }>;
  completeMfaChallenge: () => void;
  enableMfaWithCode: (code: string) => Promise<boolean>;
  disableMfa: () => void;
  signOutAdmin: (allSessions?: boolean) => Promise<void>;

  // Public actions
  bookAppointment: (input: {
    clientName: string;
    clientEmail: string;
    clientPhone: string;
    organization?: string;
    vertical: VerticalSlug;
    serviceTitle?: string;
    preferredDate: string;
    preferredSlot: string;
    notes?: string;
    gdprConsent: boolean;
  }) => Promise<{ appointment: Appointment; notification: EmailNotification }>;
  submitInquiry: (input: {
    name: string;
    email: string;
    phone?: string;
    vertical?: string;
    subject: string;
    message: string;
  }) => Promise<{ inquiry: ContactInquiry; notification: EmailNotification }>;
  submitCsrDonorInquiry: (
    input: CsrDonorInquiryFormValues
  ) => Promise<{
    inquiry: ContactInquiry;
    notification: EmailNotification;
    referenceCode: string;
  }>;
  subscribeNewsletter: (email: string) => Promise<{
    alreadySubscribed: boolean;
    error?: string;
    notification?: EmailNotification;
    firestoreSynced?: boolean;
    sheetsSynced?: boolean;
  }>;

  // Admin actions
  addService: (input: {
    vertical: VerticalSlug;
    subCategory?: string;
    title: string;
    summary: string;
    featured?: boolean;
  }) => Promise<ServiceItem>;
  deleteService: (id: string) => Promise<void>;
  addFaq: (input: {
    vertical: VerticalSlug;
    topic: string;
    question: string;
    answer: string;
  }) => Promise<FaqItem>;
  deleteFaq: (id: string) => Promise<void>;
  addBlogPost: (input: {
    title: string;
    category: string;
    author: string;
    excerpt: string;
    content: string;
    coverImage: string;
    readTimeMinutes: number;
    published: boolean;
  }) => Promise<BlogPost>;
  toggleBlogPublish: (id: string) => Promise<void>;
  deleteBlogPost: (id: string) => Promise<void>;
  updateAppointmentStatus: (
    id: string,
    status: Appointment['status']
  ) => Promise<void>;
  updateInquiryStatus: (id: string, status: ContactInquiry['status']) => Promise<void>;
  updateSiteConfig: (patch: Partial<SiteConfig>) => Promise<void>;
  addTeamMember: (input: {
    name: string;
    email: string;
    role: RoleKey;
    department: string;
  }) => Promise<TeamMember>;
  updateTeamMemberRole: (id: string, role: RoleKey) => Promise<void>;
  toggleTeamMemberMfa: (id: string) => Promise<void>;
  toggleTeamMemberStatus: (id: string) => Promise<void>;
  removeTeamMember: (id: string) => Promise<void>;
  createEncryptedBackup: (label: string, passphrase: string) => Promise<CloudBackup>;

  // Package & Category Management + Package Enquiries
  savePackage: (pkg: AdvisoryPackage) => Promise<AdvisoryPackage>;
  deletePackage: (id: string) => Promise<void>;
  duplicatePackage: (id: string) => Promise<AdvisoryPackage | null>;
  togglePackagePublish: (id: string) => Promise<void>;
  togglePackageActive: (id: string) => Promise<void>;
  togglePackageFeatured: (id: string) => Promise<void>;
  reorderPackage: (id: string, direction: 'up' | 'down') => Promise<void>;
  savePackageCategory: (cat: PackageCategory) => Promise<PackageCategory>;
  syncPackagesCatalogToCloud: () => Promise<{ categories: number; packages: number }>;
  submitPackageEnquiry: (input: {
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
  }) => Promise<{ enquiry: PackageEnquiry; notification: EmailNotification }>;
  updatePackageEnquiryStatus: (
    id: string,
    status: PackageEnquiryStatus
  ) => Promise<void>;
  deletePackageEnquiry: (id: string) => Promise<void>;

  // Client Testimonials CMS
  saveTestimonial: (
    input: Omit<Testimonial, 'id' | 'createdAt' | 'updatedAt'> & {
      id?: string;
      createdAt?: string;
      updatedAt?: string;
    }
  ) => Promise<Testimonial>;
  deleteTestimonial: (id: string) => Promise<void>;
  toggleTestimonialActive: (id: string) => Promise<void>;
  reorderTestimonial: (id: string, direction: 'up' | 'down') => Promise<void>;
  syncTestimonialsToCloud: () => Promise<number>;

  // Digital Shop Cart, Public Checkout & Admin Management
  addToShopCart: (productId: string, quantity?: number) => void;
  updateShopCartQuantity: (productId: string, quantity: number) => void;
  removeFromShopCart: (productId: string) => void;
  clearShopCart: () => void;
  submitDigitalOrder: (input: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    organization?: string;
    city?: string;
    paymentMethod: DigitalPaymentMethod;
    paymentReference?: string;
    notes?: string;
  }) => Promise<{ order: DigitalOrder; notification: EmailNotification }>;
  saveDigitalProduct: (product: DigitalProduct) => Promise<DigitalProduct>;
  deleteDigitalProduct: (id: string) => Promise<void>;
  toggleDigitalProductPublish: (id: string) => Promise<void>;
  syncDigitalProductsToCloud: () => Promise<number>;
  updateDigitalOrderStatus: (
    id: string,
    status: DigitalOrderStatus,
    notes?: string
  ) => Promise<void>;
  deleteDigitalOrder: (id: string) => Promise<void>;
  markCustomerOrderVerified: (
    orderId: string,
    details: {
      paymentReference?: string;
      status?: DigitalOrderStatus;
      emailSent?: boolean;
    }
  ) => Promise<DigitalOrder | null>;
  sendDigitalOrderDownloadEmail: (
    order: DigitalOrder
  ) => Promise<{ ok: boolean; emailSent: boolean; message: string }>;

  // Payment Gateway Integration (Non-Secret Operational Config + Server Status)
  savePaymentGateway: (
    gateway: PaymentGatewayConfig
  ) => Promise<{ gateway: PaymentGatewayConfig; syncedToCloud: boolean }>;
  togglePaymentGatewayEnabled: (
    id: PaymentGatewayId
  ) => Promise<{ syncedToCloud: boolean }>;
  setDefaultGateway: (
    id: PaymentGatewayId
  ) => Promise<{ syncedToCloud: boolean }>;
  syncPaymentGatewaysToCloud: () => Promise<number>;
  fetchPaymentGatewayServerStatus: () => Promise<ServerGatewaySecretStatus[]>;
  testPaymentGatewayConnection: (
    id: PaymentGatewayId,
    mode: PaymentGatewayMode
  ) => Promise<{ ok: boolean; message: string }>;

  // Public advisory session cache controls
  refreshAdvisoryData: (force?: boolean) => Promise<void>;
  clearAdvisoryCache: () => void;
}

const AdvisoryContext = createContext<AdvisoryContextValue | null>(null);

function getInitialPathname(): string {
  if (typeof window === 'undefined') return '/';
  return normalizePathname(window.location.pathname);
}

export function AdvisoryProvider({ children }: { children: React.ReactNode }) {
  const [pathname, setPathname] = useState<string>(getInitialPathname);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const initial = resolveInitialTheme(readStoredTheme(), getSystemPrefersDark());
    return initial === 'dark';
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookingPrefill, setBookingPrefill] = useState<BookingPrefill>({});

  const mergeSeededServices = (stored: ServiceItem[]): ServiceItem[] => {
    const deletedIds = loadDeletedRecordSet('services');
    const byId = new Map<string, ServiceItem>();
    const existingKeys = new Set<string>();
    const normalizeKey = (vertical: string, title: string) =>
      `${vertical}::${title.trim().toLowerCase().replace(/\s+/g, ' ')}`;

    for (const item of stored) {
      if (deletedIds.has(item.id)) continue;
      byId.set(item.id, item);
      existingKeys.add(normalizeKey(item.vertical, item.title));
    }
    for (const seed of INITIAL_SERVICES) {
      if (deletedIds.has(seed.id)) continue;
      const key = normalizeKey(seed.vertical, seed.title);
      if (!byId.has(seed.id) && !existingKeys.has(key)) {
        byId.set(seed.id, seed);
        existingKeys.add(key);
      }
    }
    return Array.from(byId.values()).sort((a, b) => a.number - b.number);
  };

  const mergeSeededBlogPosts = (stored: BlogPost[]): BlogPost[] => {
    const deletedIds = loadDeletedRecordSet('blogPosts');
    const byId = new Map<string, BlogPost>();
    const existingSlugs = new Set<string>();
    for (const post of stored) {
      if (deletedIds.has(post.id)) continue;
      byId.set(post.id, post);
      existingSlugs.add(post.slug.trim().toLowerCase());
    }
    for (const seed of INITIAL_BLOG_POSTS) {
      if (deletedIds.has(seed.id)) continue;
      const slugKey = seed.slug.trim().toLowerCase();
      if (!byId.has(seed.id) && !existingSlugs.has(slugKey)) {
        byId.set(seed.id, seed);
        existingSlugs.add(slugKey);
      }
    }
    return Array.from(byId.values()).sort((a, b) =>
      b.publishedAt.localeCompare(a.publishedAt)
    );
  };

  const [services, setServices] = useState<ServiceItem[]>(() => {
    const cached = readSessionCache<ServiceItem[]>(
      ADVISORY_SESSION_CACHE_KEYS.services
    );
    return mergeSeededServices(
      cached ?? loadLocal(STORAGE_KEYS.services, INITIAL_SERVICES)
    );
  });
  const [faqs, setFaqs] = useState<FaqItem[]>(() => {
    const deletedFaqIds = loadDeletedRecordSet('faqs');
    const cached = readSessionCache<FaqItem[]>(ADVISORY_SESSION_CACHE_KEYS.faqs);
    const source = cached ?? loadLocal(STORAGE_KEYS.faqs, INITIAL_FAQS);
    return source.filter((f) => !deletedFaqIds.has(f.id));
  });
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>(() => {
    const cached = readSessionCache<BlogPost[]>(
      ADVISORY_SESSION_CACHE_KEYS.blogPosts
    );
    return mergeSeededBlogPosts(
      cached ?? loadLocal(STORAGE_KEYS.blogs, INITIAL_BLOG_POSTS)
    );
  });
  const [appointments, setAppointments] = useState<Appointment[]>(() =>
    loadLocal(STORAGE_KEYS.appointments, INITIAL_APPOINTMENTS)
  );
  const [inquiries, setInquiries] = useState<ContactInquiry[]>(() =>
    loadLocal(STORAGE_KEYS.inquiries, INITIAL_INQUIRIES)
  );
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>(() =>
    loadLocal(STORAGE_KEYS.subscribers, INITIAL_SUBSCRIBERS)
  );
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() => {
    const cached = readSessionCache<SiteConfig>(
      ADVISORY_SESSION_CACHE_KEYS.siteConfig
    );
    return cached ?? loadLocal(STORAGE_KEYS.siteConfig, DEFAULT_SITE_CONFIG);
  });
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(() =>
    loadLocal(STORAGE_KEYS.team, INITIAL_TEAM)
  );
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(() =>
    loadLocal(STORAGE_KEYS.logs, INITIAL_ACTIVITY_LOGS)
  );
  const [emailNotifications, setEmailNotifications] = useState<EmailNotification[]>(
    () => loadLocal(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS)
  );
  const [cloudBackups, setCloudBackups] = useState<CloudBackup[]>(() =>
    loadLocal(STORAGE_KEYS.backups, INITIAL_BACKUPS)
  );
  const [packageCategories, setPackageCategories] = useState<PackageCategory[]>(() => {
    const cached = readSessionCache<{
      categories: PackageCategory[];
      packages: AdvisoryPackage[];
    }>(ADVISORY_SESSION_CACHE_KEYS.packagesBundle);
    if (
      cached?.categories &&
      cached?.packages &&
      !isLegacySampleCategoryCatalog(cached.categories) &&
      !isLegacySamplePackageCatalog(cached.packages)
    ) {
      return mergeMissingPlaySchoolCatalog(
        cached.categories,
        cached.packages,
        INITIAL_PACKAGE_CATEGORIES,
        INITIAL_PACKAGES,
        { deletedPackageIds: loadDeletedRecordSet('packages') }
      ).categories;
    }
    const local = loadLocal(
      STORAGE_KEYS.packageCategories,
      INITIAL_PACKAGE_CATEGORIES
    );
    return isLegacySampleCategoryCatalog(local)
      ? INITIAL_PACKAGE_CATEGORIES
      : local;
  });
  const [packages, setPackages] = useState<AdvisoryPackage[]>(() => {
    const cached = readSessionCache<{
      categories: PackageCategory[];
      packages: AdvisoryPackage[];
    }>(ADVISORY_SESSION_CACHE_KEYS.packagesBundle);
    if (
      cached?.categories &&
      cached?.packages &&
      !isLegacySampleCategoryCatalog(cached.categories) &&
      !isLegacySamplePackageCatalog(cached.packages)
    ) {
      return mergeMissingPlaySchoolCatalog(
        cached.categories,
        cached.packages,
        INITIAL_PACKAGE_CATEGORIES,
        INITIAL_PACKAGES,
        { deletedPackageIds: loadDeletedRecordSet('packages') }
      ).packages;
    }
    const local = loadLocal(STORAGE_KEYS.packages, INITIAL_PACKAGES);
    return isLegacySamplePackageCatalog(local) ? INITIAL_PACKAGES : local;
  });
  const [packageEnquiries, setPackageEnquiries] = useState<PackageEnquiry[]>(() =>
    loadLocal(STORAGE_KEYS.packageEnquiries, INITIAL_PACKAGE_ENQUIRIES)
  );
  const [testimonials, setTestimonials] = useState<Testimonial[]>(() => {
    const cached = readSessionCache<Testimonial[]>(
      ADVISORY_SESSION_CACHE_KEYS.testimonials
    );
    const source =
      cached ?? loadLocal<Testimonial[]>(STORAGE_KEYS.testimonials, INITIAL_TESTIMONIALS);
    return source
      .map((item, idx) =>
        normalizeTestimonialRecord(item, idx + 1, DEFAULT_SITE_CONFIG.updatedAt)
      )
      .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  });
  const [packagesLoading, setPackagesLoading] = useState<boolean>(
    () => !isSessionCacheFresh(ADVISORY_SESSION_CACHE_KEYS.packagesBundle)
  );
  const [servicesLoading, setServicesLoading] = useState<boolean>(
    () => !isSessionCacheFresh(ADVISORY_SESSION_CACHE_KEYS.services)
  );
  const [testimonialsLoading, setTestimonialsLoading] = useState<boolean>(
    () => !isSessionCacheFresh(ADVISORY_SESSION_CACHE_KEYS.testimonials)
  );
  const [blogPostsLoading, setBlogPostsLoading] = useState<boolean>(
    () => !isSessionCacheFresh(ADVISORY_SESSION_CACHE_KEYS.blogPosts)
  );
  const [digitalProducts, setDigitalProducts] = useState<DigitalProduct[]>(() => {
    const cached = readSessionCache<DigitalProduct[]>(
      ADVISORY_SESSION_CACHE_KEYS.digitalProducts
    );
    if (cached) {
      return cached.filter((p) => !LEGACY_DEMO_DIGITAL_PRODUCT_IDS.has(p.id));
    }
    const saved = loadLocal<DigitalProduct[]>(
      STORAGE_KEYS.digitalProducts,
      INITIAL_DIGITAL_PRODUCTS
    );
    return saved.filter((p) => !LEGACY_DEMO_DIGITAL_PRODUCT_IDS.has(p.id));
  });
  const [digitalOrders, setDigitalOrders] = useState<DigitalOrder[]>(() =>
    loadLocal<DigitalOrder[]>(STORAGE_KEYS.digitalOrders, [])
  );
  const [shopCart, setShopCart] = useState<DigitalCartItem[]>(() =>
    loadLocal<DigitalCartItem[]>(STORAGE_KEYS.shopCart, [])
  );
  const [recentCustomerOrders, setRecentCustomerOrders] = useState<DigitalOrder[]>(
    () => loadLocal<DigitalOrder[]>(STORAGE_KEYS.customerOrders, [])
  );
  const [paymentGateways, setPaymentGateways] = useState<PaymentGatewayConfig[]>(
    () => {
      const cached = readSessionCache<PaymentGatewayConfig[]>(
        ADVISORY_SESSION_CACHE_KEYS.paymentGateways
      );
      if (cached && Array.isArray(cached) && cached.length > 0) {
        return mergePaymentGatewaysWithDefaults(cached);
      }
      const saved = loadLocal<PaymentGatewayConfig[]>(
        STORAGE_KEYS.paymentGateways,
        INITIAL_PAYMENT_GATEWAYS
      );
      return mergePaymentGatewaysWithDefaults(saved);
    }
  );
  const [digitalProductsLoading, setDigitalProductsLoading] = useState<boolean>(
    () => !isSessionCacheFresh(ADVISORY_SESSION_CACHE_KEYS.digitalProducts)
  );
  const [packagesError, setPackagesError] = useState<string | null>(null);
  const [pageViews, setPageViews] = useState<number>(1284);

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [adminAccessError, setAdminAccessError] = useState<string | null>(null);
  const [verifiedAdminRole, setVerifiedAdminRole] = useState<RoleKey | null>(null);
  const [adminSessionMode, setAdminSessionMode] = useState<
    'none' | 'credentials' | 'firebase'
  >('none');
  // In-memory only Bearer session token (never stored in localStorage/sessionStorage)
  const [adminBearerToken, setAdminBearerToken] = useState<string | null>(null);
  const [adminCredentialEmail, setAdminCredentialEmail] = useState<string>('');
  const [adminSessionExpiresAt, setAdminSessionExpiresAt] = useState<string | null>(null);
  const [adminAuthStatus, setAdminAuthStatus] = useState<{
    loading: boolean;
    backendAvailable: boolean;
    mode: 'env' | 'claimed' | 'unclaimed';
    configured: boolean;
    defaultEmail: string;
    canRotateInApp: boolean;
    updatedAt: string | null;
  }>({
    loading: true,
    backendAvailable: true,
    mode: 'unclaimed',
    configured: false,
    defaultEmail: 'nts2tech@gmail.com',
    canRotateInApp: true,
    updatedAt: null,
  });
  const [mfaEnabled, setMfaEnabled] = useState<boolean>(() =>
    loadLocal<boolean>(STORAGE_KEYS.mfaEnabled, false)
  );
  const [mfaVerified, setMfaVerified] = useState<boolean>(() => !loadLocal<boolean>(STORAGE_KEYS.mfaEnabled, false));
  const [mfaSecret, setMfaSecret] = useState<string>(() => {
    const existing = loadLocal<string | null>(STORAGE_KEYS.mfaSecret, null);
    return existing && existing.length >= 16 ? existing : '';
  });

  const parseAdminApiJson = useCallback(async <T,>(res: Response): Promise<T> => {
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const rawText = await res.text();
    const trimmed = rawText.trim();
    if (!contentType.includes('application/json') || trimmed.startsWith('<')) {
      throw new Error(
        'Backend API (/api/admin) is not running on static Vite hosting. Use "Sign In with Google" below, or deploy with the Express (server.ts) preset.'
      );
    }
    try {
      return JSON.parse(trimmed) as T;
    } catch {
      throw new Error(
        'Server returned an unexpected response. Use "Sign In with Google" or verify Express backend deployment.'
      );
    }
  }, []);

  const refreshAdminAuthStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/auth/status', {
        method: 'GET',
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('Unable to load admin auth status');
      const data = await parseAdminApiJson<{
        mode: 'env' | 'claimed' | 'unclaimed';
        configured: boolean;
        defaultEmail: string;
        canRotateInApp: boolean;
        updatedAt: string | null;
      }>(res);
      setAdminAuthStatus({
        loading: false,
        backendAvailable: true,
        mode: data.mode,
        configured: data.configured,
        defaultEmail: data.defaultEmail || 'nts2tech@gmail.com',
        canRotateInApp: Boolean(data.canRotateInApp),
        updatedAt: data.updatedAt ?? null,
      });
    } catch {
      setAdminAuthStatus((prev) => ({
        ...prev,
        loading: false,
        backendAvailable: false,
      }));
    }
  }, [parseAdminApiJson]);

  // Load admin auth status & lazily generate TOTP secret when visiting /admin
  useEffect(() => {
    if (pathname !== '/admin') return;
    void refreshAdminAuthStatus();
  }, [pathname, refreshAdminAuthStatus]);

  useEffect(() => {
    if (pathname !== '/admin' || mfaSecret.length >= 16) return;
    let active = true;
    import('../utils/mfa').then(({ generateTotpSecret }) => {
      if (!active) return;
      const generated = generateTotpSecret(16);
      saveLocal(STORAGE_KEYS.mfaSecret, generated);
      setMfaSecret(generated);
    });
    return () => {
      active = false;
    };
  }, [pathname, mfaSecret]);

  useEffect(() => saveLocal(STORAGE_KEYS.mfaEnabled, mfaEnabled), [mfaEnabled]);

  // Sync dark mode class, data-theme, and color-scheme on <html>
  useEffect(() => {
    applyThemeToDocument(darkMode ? 'dark' : 'light');
  }, [darkMode]);

  // Keep theme and admin CMS edits synchronized across open browser tabs via localStorage events
  // and follow live OS theme changes when no explicit preference is saved
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (!event.newValue) return;
      if (event.key === THEME_STORAGE_KEY && isValidThemeMode(event.newValue)) {
        setDarkMode(event.newValue === 'dark');
        return;
      }
      try {
        if (event.key === STORAGE_KEYS.siteConfig) {
          const parsed = JSON.parse(event.newValue) as Partial<SiteConfig>;
          const merged = mergeRemoteSiteConfig(DEFAULT_SITE_CONFIG, parsed);
          setSiteConfig(merged);
          writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.siteConfig, merged);
        } else if (event.key === STORAGE_KEYS.services) {
          const parsed = JSON.parse(event.newValue) as ServiceItem[];
          if (Array.isArray(parsed)) setServices(mergeSeededServices(parsed));
        } else if (event.key === STORAGE_KEYS.faqs) {
          const parsed = JSON.parse(event.newValue) as FaqItem[];
          if (Array.isArray(parsed)) setFaqs(parsed);
        } else if (event.key === STORAGE_KEYS.blogs) {
          const parsed = JSON.parse(event.newValue) as BlogPost[];
          if (Array.isArray(parsed)) setBlogPosts(mergeSeededBlogPosts(parsed));
        } else if (event.key === STORAGE_KEYS.packageCategories) {
          const parsed = JSON.parse(event.newValue) as PackageCategory[];
          if (Array.isArray(parsed)) setPackageCategories(parsed);
        } else if (event.key === STORAGE_KEYS.packages) {
          const parsed = JSON.parse(event.newValue) as AdvisoryPackage[];
          if (Array.isArray(parsed)) setPackages(parsed);
        } else if (event.key === STORAGE_KEYS.testimonials) {
          const parsed = JSON.parse(event.newValue) as Testimonial[];
          if (Array.isArray(parsed)) setTestimonials(parsed);
        } else if (event.key === STORAGE_KEYS.paymentGateways) {
          const parsed = JSON.parse(event.newValue) as PaymentGatewayConfig[];
          if (Array.isArray(parsed)) {
            setPaymentGateways(mergePaymentGatewaysWithDefaults(parsed));
          }
        }
      } catch {
        // Ignore malformed cross-tab storage payloads
      }
    };
    window.addEventListener('storage', handleStorage);

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    const handleSystemThemeChange = (e: MediaQueryListEvent) => {
      if (!readStoredTheme()) {
        setDarkMode(e.matches);
      }
    };
    mediaQuery?.addEventListener?.('change', handleSystemThemeChange);

    return () => {
      window.removeEventListener('storage', handleStorage);
      mediaQuery?.removeEventListener?.('change', handleSystemThemeChange);
    };
  }, []);

  // Persist local mirror whenever state changes
  useEffect(() => saveLocal(STORAGE_KEYS.services, services), [services]);
  useEffect(() => saveLocal(STORAGE_KEYS.faqs, faqs), [faqs]);
  useEffect(() => saveLocal(STORAGE_KEYS.blogs, blogPosts), [blogPosts]);
  useEffect(() => saveLocal(STORAGE_KEYS.appointments, appointments), [appointments]);
  useEffect(() => saveLocal(STORAGE_KEYS.inquiries, inquiries), [inquiries]);
  useEffect(() => saveLocal(STORAGE_KEYS.subscribers, subscribers), [subscribers]);
  useEffect(() => saveLocal(STORAGE_KEYS.siteConfig, siteConfig), [siteConfig]);
  useEffect(() => saveLocal(STORAGE_KEYS.team, teamMembers), [teamMembers]);
  useEffect(() => saveLocal(STORAGE_KEYS.logs, activityLogs), [activityLogs]);
  useEffect(
    () => saveLocal(STORAGE_KEYS.notifications, emailNotifications),
    [emailNotifications]
  );
  useEffect(() => saveLocal(STORAGE_KEYS.backups, cloudBackups), [cloudBackups]);
  useEffect(
    () => saveLocal(STORAGE_KEYS.packageCategories, packageCategories),
    [packageCategories]
  );
  useEffect(() => saveLocal(STORAGE_KEYS.packages, packages), [packages]);
  useEffect(
    () => saveLocal(STORAGE_KEYS.packageEnquiries, packageEnquiries),
    [packageEnquiries]
  );
  useEffect(() => saveLocal(STORAGE_KEYS.testimonials, testimonials), [testimonials]);
  useEffect(
    () => saveLocal(STORAGE_KEYS.digitalProducts, digitalProducts),
    [digitalProducts]
  );
  useEffect(
    () => saveLocal(STORAGE_KEYS.digitalOrders, digitalOrders),
    [digitalOrders]
  );
  useEffect(() => saveLocal(STORAGE_KEYS.shopCart, shopCart), [shopCart]);
  useEffect(
    () => saveLocal(STORAGE_KEYS.customerOrders, recentCustomerOrders),
    [recentCustomerOrders]
  );
  useEffect(
    () => saveLocal(STORAGE_KEYS.paymentGateways, paymentGateways),
    [paymentGateways]
  );

  // Keyboard shortcut Cmd/Ctrl+K for global search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setPathname(getInitialPathname());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const parsedRoute = useMemo(
    () =>
      parseAppRoute(
        pathname,
        blogPosts.filter((p) => p.published).map((p) => p.slug)
      ),
    [pathname, blogPosts]
  );

  const route: RoutePath =
    parsedRoute.kind === 'static' && parsedRoute.staticRoute
      ? parsedRoute.staticRoute
      : parsedRoute.kind === 'blog-post' && parsedRoute.blogSlug
        ? (`/blog/${parsedRoute.blogSlug}` as RoutePath)
        : '/';
  const activeBlogSlug =
    parsedRoute.kind === 'blog-post' ? (parsedRoute.blogSlug ?? null) : null;
  const isNotFound = parsedRoute.kind === 'not-found';

  const isMountedRef = useRef(true);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const publicDataRef = useRef({
    siteConfig,
    services,
    faqs,
    blogPosts,
    packageCategories,
    packages,
    testimonials,
    digitalProducts,
  });
  publicDataRef.current = {
    siteConfig,
    services,
    faqs,
    blogPosts,
    packageCategories,
    packages,
    testimonials,
    digitalProducts,
  };

  const isVerifiedFirebaseAdmin =
    adminSessionMode === 'firebase' && Boolean(firebaseUser?.emailVerified);
  const isVerifiedFirebaseAdminRef = useRef(isVerifiedFirebaseAdmin);
  isVerifiedFirebaseAdminRef.current = isVerifiedFirebaseAdmin;

  // Load public siteConfig & advisory catalog from Firestore in parallel using
  // stale-while-revalidate: paint sessionStorage immediately, then always verify
  // against live Cloud Firestore so admin text edits appear on client pages immediately.
  const hydratePublicFirestore = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) {
      clearAdvisorySessionCache();
    }

    await Promise.allSettled([
      (async () => {
        if (!forceRefresh) {
          const cached = readSessionCache<SiteConfig>(
            ADVISORY_SESSION_CACHE_KEYS.siteConfig
          );
          if (cached && isMountedRef.current) {
            setSiteConfig(mergeRemoteSiteConfig(DEFAULT_SITE_CONFIG, cached));
          }
        }
        try {
          const configSnap = await getDoc(doc(db, 'siteConfig', 'main'));
          if (!isMountedRef.current) return;
          const resolvedConfig = configSnap.exists()
            ? mergeRemoteSiteConfig(
                DEFAULT_SITE_CONFIG,
                configSnap.data() as Partial<SiteConfig>
              )
            : mergeRemoteSiteConfig(
                DEFAULT_SITE_CONFIG,
                publicDataRef.current.siteConfig
              );
          if (configSnap.exists()) {
            setSiteConfig(resolvedConfig);
          }
          writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.siteConfig, resolvedConfig);
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, 'siteConfig/main', false);
        }
      })(),
      (async () => {
        if (!forceRefresh) {
          const cached = readSessionCache<ServiceItem[]>(
            ADVISORY_SESSION_CACHE_KEYS.services
          );
          if (cached && isMountedRef.current) {
            setServices(mergeSeededServices(cached));
            setServicesLoading(false);
          }
        }
        try {
          const svcQuery = query(
            collection(db, 'services'),
            where('active', '==', true)
          );
          const svcSnap = await getDocs(svcQuery);
          if (!isMountedRef.current) return;
          let resolvedServices = mergeSeededServices(publicDataRef.current.services);
          if (!svcSnap.empty) {
            const remote = svcSnap.docs.map((d) => d.data() as ServiceItem);
            const byId = new Map(INITIAL_SERVICES.map((s) => [s.id, s]));
            remote.forEach((r) => byId.set(r.id, r));
            resolvedServices = mergeSeededServices(Array.from(byId.values()));
            setServices(resolvedServices);
          }
          writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.services, resolvedServices);
        } catch {
          // Keep seeded catalog if Firestore collection is empty or offline
        } finally {
          if (isMountedRef.current) setServicesLoading(false);
        }
      })(),
      (async () => {
        if (!forceRefresh) {
          const cached = readSessionCache<FaqItem[]>(
            ADVISORY_SESSION_CACHE_KEYS.faqs
          );
          if (cached && isMountedRef.current) {
            setFaqs(cached);
          }
        }
        try {
          const faqQuery = query(
            collection(db, 'faqs'),
            where('active', '==', true)
          );
          const faqSnap = await getDocs(faqQuery);
          if (!isMountedRef.current) return;
          let resolvedFaqs = publicDataRef.current.faqs;
          if (!faqSnap.empty) {
            const remote = faqSnap.docs.map((d) => d.data() as FaqItem);
            const byId = new Map(INITIAL_FAQS.map((f) => [f.id, f]));
            remote.forEach((r) => byId.set(r.id, r));
            resolvedFaqs = Array.from(byId.values()).sort((a, b) => a.order - b.order);
            setFaqs(resolvedFaqs);
          }
          writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.faqs, resolvedFaqs);
        } catch {
          // Keep seeded FAQs if Firestore collection is empty or offline
        }
      })(),
      (async () => {
        if (!forceRefresh) {
          const cached = readSessionCache<BlogPost[]>(
            ADVISORY_SESSION_CACHE_KEYS.blogPosts
          );
          if (cached && isMountedRef.current) {
            setBlogPosts(mergeSeededBlogPosts(cached));
            setBlogPostsLoading(false);
          }
        }
        try {
          const blogQuery = query(
            collection(db, 'blogPosts'),
            where('published', '==', true)
          );
          const blogSnap = await getDocs(blogQuery);
          if (!isMountedRef.current) return;
          let resolvedPosts = mergeSeededBlogPosts(publicDataRef.current.blogPosts);
          if (!blogSnap.empty) {
            const remote = blogSnap.docs.map((d) => d.data() as BlogPost);
            const byId = new Map(INITIAL_BLOG_POSTS.map((b) => [b.id, b]));
            remote.forEach((r) => byId.set(r.id, r));
            resolvedPosts = mergeSeededBlogPosts(Array.from(byId.values()));
            setBlogPosts(resolvedPosts);
          }
          writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.blogPosts, resolvedPosts);
        } catch {
          // Keep seeded posts
        } finally {
          if (isMountedRef.current) setBlogPostsLoading(false);
        }
      })(),
      (async () => {
        if (isVerifiedFirebaseAdminRef.current) {
          if (isMountedRef.current) setPackagesLoading(false);
          return;
        }
        const deletedPkgIds = loadDeletedRecordSet('packages');
        if (!forceRefresh) {
          const cached = readSessionCache<{
            categories: PackageCategory[];
            packages: AdvisoryPackage[];
          }>(ADVISORY_SESSION_CACHE_KEYS.packagesBundle);
          if (
            cached &&
            isMountedRef.current &&
            !isVerifiedFirebaseAdminRef.current &&
            !isLegacySamplePackageCatalog(cached.packages) &&
            !isLegacySampleCategoryCatalog(cached.categories)
          ) {
            const hydrated = mergeMissingPlaySchoolCatalog(
              cached.categories,
              cached.packages,
              INITIAL_PACKAGE_CATEGORIES,
              INITIAL_PACKAGES,
              { deletedPackageIds: deletedPkgIds }
            );
            setPackageCategories(hydrated.categories);
            setPackages(hydrated.packages);
            setPackagesError(null);
            setPackagesLoading(false);
          }
        }
        try {
          const [catSnap, pkgSnap] = await Promise.all([
            getDocs(
              query(
                collection(db, 'packageCategories'),
                where('isActive', '==', true),
                limit(50)
              )
            ),
            getDocs(
              query(
                collection(db, 'packages'),
                where('isPublished', '==', true),
                where('isActive', '==', true),
                limit(200)
              )
            ),
          ]);
          if (!isMountedRef.current || isVerifiedFirebaseAdminRef.current) return;

          const dbLooksUnseeded = catSnap.empty && pkgSnap.empty;
          const remoteCats = catSnap.docs
            .map((d) => d.data() as PackageCategory)
            .sort((a, b) => a.displayOrder - b.displayOrder);
          const remotePkgs = pkgSnap.docs
            .map((d) => d.data() as AdvisoryPackage)
            .sort((a, b) => a.displayOrder - b.displayOrder);

          const baseCategories = dbLooksUnseeded
            ? INITIAL_PACKAGE_CATEGORIES
            : isLegacySampleCategoryCatalog(remoteCats)
              ? INITIAL_PACKAGE_CATEGORIES
              : remoteCats;
          const basePackages = dbLooksUnseeded
            ? INITIAL_PACKAGES
            : isLegacySamplePackageCatalog(remotePkgs)
              ? INITIAL_PACKAGES
              : remotePkgs;

          const mergedPublic = mergeMissingPlaySchoolCatalog(
            baseCategories,
            basePackages,
            INITIAL_PACKAGE_CATEGORIES,
            INITIAL_PACKAGES,
            { deletedPackageIds: deletedPkgIds }
          );
          const resolvedCategories = mergedPublic.categories;
          const resolvedPackages = mergedPublic.packages;
          setPackageCategories(resolvedCategories);
          setPackages(resolvedPackages);
          setPackagesError(null);
          writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.packagesBundle, {
            categories: resolvedCategories,
            packages: resolvedPackages,
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'packages', false);
        } finally {
          if (isMountedRef.current) setPackagesLoading(false);
        }
      })(),
      (async () => {
        if (!forceRefresh) {
          const cached = readSessionCache<Testimonial[]>(
            ADVISORY_SESSION_CACHE_KEYS.testimonials
          );
          if (cached && isMountedRef.current) {
            setTestimonials(cached);
            setTestimonialsLoading(false);
          }
        }
        try {
          const testSnap = await getDocs(
            query(collection(db, 'testimonials'), where('active', '==', true))
          );
          if (!isMountedRef.current) return;
          let resolvedTestimonials = publicDataRef.current.testimonials;
          if (!testSnap.empty) {
            resolvedTestimonials = testSnap.docs
              .map((d, idx) =>
                normalizeTestimonialRecord(
                  d.data() as Testimonial,
                  idx + 1,
                  DEFAULT_SITE_CONFIG.updatedAt
                )
              )
              .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
            setTestimonials(resolvedTestimonials);
          }
          writeSessionCache(
            ADVISORY_SESSION_CACHE_KEYS.testimonials,
            resolvedTestimonials
          );
        } catch {
          // Keep locally seeded testimonials if Firestore collection is unseeded or offline
        } finally {
          if (isMountedRef.current) setTestimonialsLoading(false);
        }
      })(),
      (async () => {
        if (!forceRefresh) {
          const cached = readSessionCache<DigitalProduct[]>(
            ADVISORY_SESSION_CACHE_KEYS.digitalProducts
          );
          if (cached && isMountedRef.current) {
            setDigitalProducts(
              cached.filter((p) => !LEGACY_DEMO_DIGITAL_PRODUCT_IDS.has(p.id))
            );
            setDigitalProductsLoading(false);
          }
        }
        try {
          const shopSnap = await getDocs(
            query(
              collection(db, 'digitalProducts'),
              where('isPublished', '==', true),
              where('isActive', '==', true)
            )
          );
          if (!isMountedRef.current) return;
          const resolvedProducts = shopSnap.empty
            ? []
            : shopSnap.docs
                .map((d) => sanitizeDigitalProductPayload(d.data() as DigitalProduct))
                .filter((p) => !LEGACY_DEMO_DIGITAL_PRODUCT_IDS.has(p.id))
                .sort((a, b) => a.displayOrder - b.displayOrder);
          setDigitalProducts(resolvedProducts);
          writeSessionCache(
            ADVISORY_SESSION_CACHE_KEYS.digitalProducts,
            resolvedProducts
          );
        } catch {
          // Keep current local digital products if Firestore is offline
        } finally {
          if (isMountedRef.current) setDigitalProductsLoading(false);
        }
      })(),
      (async () => {
        if (!forceRefresh) {
          const cached = readSessionCache<PaymentGatewayConfig[]>(
            ADVISORY_SESSION_CACHE_KEYS.paymentGateways
          );
          if (cached && Array.isArray(cached) && cached.length > 0 && isMountedRef.current) {
            setPaymentGateways(mergePaymentGatewaysWithDefaults(cached));
          }
        }
        try {
          const gwSnap = await getDocs(
            query(
              collection(db, 'paymentGateways'),
              where('enabled', '==', true)
            )
          );
          if (!isMountedRef.current) return;
          if (!gwSnap.empty) {
            const enabledById = new Map<string, PaymentGatewayConfig>();
            gwSnap.docs.forEach((d) => {
              const raw = d.data() as Partial<PaymentGatewayConfig>;
              const candidateId = raw.id ?? d.id;
              if (!isValidPaymentGatewayId(candidateId)) return;
              const sanitized = sanitizePaymentGatewayPayload({
                ...raw,
                id: candidateId,
              });
              if (sanitized) enabledById.set(sanitized.id, sanitized);
            });
            if (enabledById.size > 0) {
              const resolved = INITIAL_PAYMENT_GATEWAYS.map((base) => {
                const remote = enabledById.get(base.id);
                return remote
                  ? remote
                  : { ...base, enabled: false, isDefault: false };
              }).sort((a, b) => a.displayOrder - b.displayOrder);
              setPaymentGateways(resolved);
              writeSessionCache(
                ADVISORY_SESSION_CACHE_KEYS.paymentGateways,
                resolved
              );
            }
          }
        } catch {
          // Keep current local payment gateway defaults if Firestore is offline or unseeded
        }
      })(),
    ]);
  }, []);

  const refreshAdvisoryData = useCallback(
    async (force = true) => {
      if (force) {
        setServicesLoading(true);
        setPackagesLoading(true);
        setTestimonialsLoading(true);
        setBlogPostsLoading(true);
        setDigitalProductsLoading(true);
      }
      await hydratePublicFirestore(force);
    },
    [hydratePublicFirestore]
  );

  const clearAdvisoryCache = useCallback(() => {
    clearAdvisorySessionCache();
  }, []);

  useEffect(() => {
    void hydratePublicFirestore(false);
  }, [hydratePublicFirestore]);

  // Real-time Firestore listener for `siteConfig/main` so admin edits to header,
  // footer, branding, contact info, packages headings, or testimonials headings
  // reflect immediately on all open client pages without a manual refresh.
  useEffect(() => {
    const configRef = doc(db, 'siteConfig', 'main');
    const unsubscribe = onSnapshot(
      configRef,
      (snap) => {
        if (!isMountedRef.current || !snap.exists()) return;
        const resolvedConfig = mergeRemoteSiteConfig(
          DEFAULT_SITE_CONFIG,
          snap.data() as Partial<SiteConfig>
        );
        setSiteConfig(resolvedConfig);
        writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.siteConfig, resolvedConfig);
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'siteConfig/main', false);
      }
    );
    return () => {
      unsubscribe();
    };
  }, []);

  // Real-time Firestore listener for `packageCategories` and `packages` so admin
  // edits, unpublishes, reorders, and deletions reflect immediately across all open
  // client tabs and devices without waiting for a manual refresh.
  // Verified Firebase admins subscribe to the full unfiltered collections so drafts
  // and inactive packages remain visible in the Admin Console.
  useEffect(() => {
    if (!authReady) return;

    let active = true;
    let hasCats = false;
    let hasPkgs = false;
    let latestCats: PackageCategory[] = [];
    let latestPkgs: AdvisoryPackage[] = [];

    const applySnapshots = () => {
      if (!active || !isMountedRef.current || !hasCats || !hasPkgs) return;
      const dbLooksUnseeded = latestCats.length === 0 && latestPkgs.length === 0;
      const baseCategories = dbLooksUnseeded
        ? INITIAL_PACKAGE_CATEGORIES
        : isLegacySampleCategoryCatalog(latestCats)
          ? INITIAL_PACKAGE_CATEGORIES
          : latestCats;
      const basePackages = dbLooksUnseeded
        ? INITIAL_PACKAGES
        : isLegacySamplePackageCatalog(latestPkgs)
          ? INITIAL_PACKAGES
          : latestPkgs;

      const merged = mergeMissingPlaySchoolCatalog(
        baseCategories,
        basePackages,
        INITIAL_PACKAGE_CATEGORIES,
        INITIAL_PACKAGES,
        { deletedPackageIds: loadDeletedRecordSet('packages') }
      );

      setPackageCategories(merged.categories);
      setPackages(merged.packages);
      setPackagesError(null);
      setPackagesLoading(false);

      // Only cache public-filtered snapshots so admin drafts never leak into public session cache.
      if (!isVerifiedFirebaseAdmin) {
        writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.packagesBundle, {
          categories: merged.categories,
          packages: merged.packages,
        });
      }
    };

    const categoriesQuery = isVerifiedFirebaseAdmin
      ? query(collection(db, 'packageCategories'), limit(50))
      : query(
          collection(db, 'packageCategories'),
          where('isActive', '==', true),
          limit(50)
        );
    const packagesQuery = isVerifiedFirebaseAdmin
      ? query(collection(db, 'packages'), limit(200))
      : query(
          collection(db, 'packages'),
          where('isPublished', '==', true),
          where('isActive', '==', true),
          limit(200)
        );

    const unsubCats = onSnapshot(
      categoriesQuery,
      (snap) => {
        latestCats = snap.docs
          .map((d) => d.data() as PackageCategory)
          .sort((a, b) => a.displayOrder - b.displayOrder);
        hasCats = true;
        applySnapshots();
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'packageCategories', false);
      }
    );

    const unsubPkgs = onSnapshot(
      packagesQuery,
      (snap) => {
        latestPkgs = snap.docs
          .map((d) => d.data() as AdvisoryPackage)
          .sort((a, b) => a.displayOrder - b.displayOrder);
        hasPkgs = true;
        applySnapshots();
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'packages', false);
      }
    );

    return () => {
      active = false;
      unsubCats();
      unsubPkgs();
    };
  }, [authReady, isVerifiedFirebaseAdmin]);

  const suppressFirebaseAutoLoginRef = useRef(false);

  const clearAdminAccessError = useCallback(() => {
    setAdminAccessError(null);
  }, []);

  /**
   * Zero-trust verification against OWNER_SUPER_ADMIN_EMAIL (`nts2tech@gmail.com`)
   * and Firestore `adminAccess/{emailDocId}`. Immediately signs out any unauthorized
   * Google account so it can never enter the Admin Console.
   */
  const verifyFirebaseAdminAccess = useCallback(
    async (user: User): Promise<{ allowed: boolean; role: RoleKey | null; reason?: string }> => {
      const normalized = normalizeAdminEmail(user.email);

      // Fast path for the permanent Owner Super Admin (still requires verified email)
      if (isOwnerSuperAdminEmail(normalized)) {
        const ownerVerdict = evaluateAdminLoginAccess({
          email: normalized,
          emailVerified: user.emailVerified,
        });
        if (!ownerVerdict.allowed || !ownerVerdict.role) {
          await signOut(auth).catch(() => undefined);
          return {
            allowed: false,
            role: null,
            reason: ownerVerdict.reason || 'Access Denied.',
          };
        }
        return { allowed: true, role: ownerVerdict.role };
      }

      if (!normalized || !user.emailVerified) {
        await signOut(auth).catch(() => undefined);
        const verdict = evaluateAdminLoginAccess({
          email: normalized,
          emailVerified: user.emailVerified,
        });
        return { allowed: false, role: null, reason: verdict.reason };
      }

      // Fetch live allowlist record from Firestore `adminAccess/{emailDocId}`
      let accessRecord: Partial<AdminAccessRecord> | null = null;
      const accessDocRef = doc(db, 'adminAccess', emailToAccessDocId(normalized));
      try {
        const snap = await getDocFromServer(accessDocRef);
        if (snap.exists()) {
          accessRecord = snap.data() as Partial<AdminAccessRecord>;
        }
      } catch {
        try {
          const fallbackSnap = await getDoc(accessDocRef);
          if (fallbackSnap.exists()) {
            accessRecord = fallbackSnap.data() as Partial<AdminAccessRecord>;
          }
        } catch {
          accessRecord = null;
        }
      }

      const verdict = evaluateAdminLoginAccess({
        email: normalized,
        emailVerified: user.emailVerified,
        accessRecord,
      });

      if (!verdict.allowed || !verdict.role) {
        await signOut(auth).catch(() => undefined);
        return {
          allowed: false,
          role: null,
          reason:
            verdict.reason ||
            `Access Denied: "${normalized}" is not authorized for the Admin Console.`,
        };
      }

      return { allowed: true, role: verdict.role };
    },
    []
  );

  // Track Firebase Auth session with mandatory allowlist verification
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (suppressFirebaseAutoLoginRef.current) return;
      if (!user) {
        if (!active) return;
        setFirebaseUser(null);
        setVerifiedAdminRole(null);
        setAdminSessionMode((prev) => (prev === 'firebase' ? 'none' : prev));
        setAuthChecking(false);
        setAuthReady(true);
        return;
      }

      setAuthChecking(true);
      void (async () => {
        const verdict = await verifyFirebaseAdminAccess(user);
        if (!active) return;
        if (verdict.allowed && verdict.role) {
          setFirebaseUser(user);
          setVerifiedAdminRole(verdict.role);
          setAdminSessionMode('firebase');
          setAdminAccessError(null);
          setMfaVerified(!loadLocal<boolean>(STORAGE_KEYS.mfaEnabled, false));
        } else {
          setFirebaseUser(null);
          setVerifiedAdminRole(null);
          setAdminSessionMode((prev) => (prev === 'firebase' ? 'none' : prev));
          setAdminAccessError(
            verdict.reason ||
              'Access Denied: Your email is not authorized for the TiyaSo Admin Console.'
          );
        }
        setAuthChecking(false);
        setAuthReady(true);
      })();
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [verifyFirebaseAdminAccess]);

  // Hydrate admin collections from Firestore once authenticated as an authorized Firebase admin
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified || adminSessionMode !== 'firebase') return;
    let active = true;
    async function hydrateAdminCollections() {
      const fetchList = async <T,>(colName: string, setter: (items: T[]) => void) => {
        try {
          const snap = await getDocs(collection(db, colName));
          if (active && !snap.empty) {
            setter(snap.docs.map((d) => d.data() as T));
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, colName, false);
        }
      };

      await Promise.all([
        (async () => {
          try {
            const configSnap = await getDocFromServer(doc(db, 'siteConfig', 'main'));
            if (active && configSnap.exists()) {
              const resolvedConfig = mergeRemoteSiteConfig(
                DEFAULT_SITE_CONFIG,
                configSnap.data() as Partial<SiteConfig>
              );
              setSiteConfig(resolvedConfig);
              writeSessionCache(
                ADVISORY_SESSION_CACHE_KEYS.siteConfig,
                resolvedConfig
              );
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.GET, 'siteConfig/main', false);
          }
        })(),
        (async () => {
          try {
            const svcSnap = await getDocs(collection(db, 'services'));
            if (active && !svcSnap.empty) {
              const remote = svcSnap.docs.map((d) => d.data() as ServiceItem);
              const byId = new Map(INITIAL_SERVICES.map((s) => [s.id, s]));
              remote.forEach((r) => byId.set(r.id, r));
              const merged = mergeSeededServices(Array.from(byId.values()));
              setServices(merged);
              writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.services, merged);
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, 'services', false);
          }
        })(),
        (async () => {
          try {
            const faqSnap = await getDocs(collection(db, 'faqs'));
            if (active && !faqSnap.empty) {
              const deletedFaqIds = loadDeletedRecordSet('faqs');
              const remote = faqSnap.docs.map((d) => d.data() as FaqItem);
              const byId = new Map(
                INITIAL_FAQS.filter((f) => !deletedFaqIds.has(f.id)).map((f) => [f.id, f])
              );
              remote.forEach((r) => {
                if (!deletedFaqIds.has(r.id)) byId.set(r.id, r);
              });
              const merged = Array.from(byId.values()).sort(
                (a, b) => a.order - b.order
              );
              setFaqs(merged);
              writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.faqs, merged);
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, 'faqs', false);
          }
        })(),
        (async () => {
          try {
            const blogSnap = await getDocs(collection(db, 'blogPosts'));
            if (active && !blogSnap.empty) {
              const remote = blogSnap.docs.map((d) => d.data() as BlogPost);
              const byId = new Map(INITIAL_BLOG_POSTS.map((b) => [b.id, b]));
              remote.forEach((r) => byId.set(r.id, r));
              const merged = mergeSeededBlogPosts(Array.from(byId.values()));
              setBlogPosts(merged);
              writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.blogPosts, merged);
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, 'blogPosts', false);
          }
        })(),
        fetchList<Appointment>('appointments', (remote) =>
          setAppointments((prev) => {
            const map = new Map(prev.map((x) => [x.id, x]));
            remote.forEach((r) => map.set(r.id, r));
            return Array.from(map.values()).sort((a, b) =>
              b.createdAt.localeCompare(a.createdAt)
            );
          })
        ),
        fetchList<ContactInquiry>('inquiries', (remote) =>
          setInquiries((prev) => {
            const map = new Map(prev.map((x) => [x.id, x]));
            remote.forEach((r) => map.set(r.id, r));
            return Array.from(map.values()).sort((a, b) =>
              b.createdAt.localeCompare(a.createdAt)
            );
          })
        ),
        fetchList<NewsletterSubscriber>('subscribers', (remote) =>
          setSubscribers((prev) => {
            const map = new Map(prev.map((x) => [x.id, x]));
            remote.forEach((r) => map.set(r.id, r));
            return Array.from(map.values());
          })
        ),
        fetchList<ActivityLog>('activityLogs', (remote) =>
          setActivityLogs((prev) => {
            const map = new Map(prev.map((x) => [x.id, x]));
            remote.forEach((r) => map.set(r.id, r));
            return Array.from(map.values()).sort((a, b) =>
              b.timestamp.localeCompare(a.timestamp)
            );
          })
        ),
        fetchList<EmailNotification>('emailNotifications', (remote) =>
          setEmailNotifications((prev) => {
            const map = new Map(prev.map((x) => [x.id, x]));
            remote.forEach((r) => map.set(r.id, r));
            return Array.from(map.values()).sort((a, b) =>
              b.createdAt.localeCompare(a.createdAt)
            );
          })
        ),
        fetchList<PackageEnquiry>('packageEnquiries', (remote) =>
          setPackageEnquiries((prev) => {
            const map = new Map(prev.map((x) => [x.id, x]));
            remote.forEach((r) => map.set(r.id, r));
            return Array.from(map.values()).sort((a, b) =>
              b.createdAt.localeCompare(a.createdAt)
            );
          })
        ),
        (async () => {
          try {
            const [catSnap, pkgSnap] = await Promise.all([
              getDocs(collection(db, 'packageCategories')),
              getDocs(collection(db, 'packages')),
            ]);
            if (!active) return;

            const remoteCats = catSnap.docs.map((d) => d.data() as PackageCategory);
            const remotePkgs = pkgSnap.docs.map((d) => d.data() as AdvisoryPackage);

            const dbLooksUnseeded = catSnap.empty && pkgSnap.empty;
            const shouldResetCategories =
              dbLooksUnseeded || isLegacySampleCategoryCatalog(remoteCats);
            const shouldResetPackages =
              dbLooksUnseeded || isLegacySamplePackageCatalog(remotePkgs);

            if (shouldResetCategories || shouldResetPackages) {
              try {
                const ops: Promise<unknown>[] = [];
                if (shouldResetCategories) {
                  ops.push(
                    ...INITIAL_PACKAGE_CATEGORIES.map((c) =>
                      setDoc(doc(db, 'packageCategories', c.id), c)
                    )
                  );
                }
                if (shouldResetPackages) {
                  const newIds = new Set(INITIAL_PACKAGES.map((p) => p.id));
                  const staleDeletes = pkgSnap.docs
                    .filter((d) => !newIds.has(d.id))
                    .map((d) => deleteDoc(doc(db, 'packages', d.id)));
                  ops.push(
                    ...staleDeletes,
                    ...INITIAL_PACKAGES.map((p) => setDoc(doc(db, 'packages', p.id), p))
                  );
                }
                await Promise.all(ops);
                if (active) {
                  const nextCats = (
                    shouldResetCategories ? INITIAL_PACKAGE_CATEGORIES : remoteCats
                  )
                    .slice()
                    .sort((a, b) => a.displayOrder - b.displayOrder);
                  const nextPkgs = (
                    shouldResetPackages ? INITIAL_PACKAGES : remotePkgs
                  )
                    .slice()
                    .sort((a, b) => a.displayOrder - b.displayOrder);
                  setPackageCategories(nextCats);
                  setPackages(nextPkgs);
                  invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.packagesBundle);
                }
              } catch (writeErr) {
                handleFirestoreError(
                  writeErr,
                  OperationType.WRITE,
                  'packages',
                  false
                );
              }
            } else {
              const merged = mergeMissingPlaySchoolCatalog(
                remoteCats,
                remotePkgs,
                INITIAL_PACKAGE_CATEGORIES,
                INITIAL_PACKAGES,
                { deletedPackageIds: loadDeletedRecordSet('packages') }
              );
              if (merged.needsPlaySchoolSeed || merged.needsDigitalIndiaSeed) {
                try {
                  const seedOps: Promise<unknown>[] = [];
                  if (merged.needsPlaySchoolSeed) {
                    const playSchoolCat = merged.categories.find(
                      (c) => c.id === 'play-school'
                    );
                    const playSchoolPkgs = merged.packages.filter(
                      (p) => p.categoryId === 'play-school'
                    );
                    if (playSchoolCat) {
                      seedOps.push(
                        setDoc(doc(db, 'packageCategories', playSchoolCat.id), playSchoolCat)
                      );
                    }
                    seedOps.push(
                      ...playSchoolPkgs.map((p) => setDoc(doc(db, 'packages', p.id), p))
                    );
                  }
                  if (merged.needsDigitalIndiaSeed) {
                    const digitalIndiaCat = merged.categories.find(
                      (c) => c.id === 'digital-india'
                    );
                    const digitalIndiaPkgs = merged.packages.filter(
                      (p) => p.categoryId === 'digital-india'
                    );
                    if (digitalIndiaCat) {
                      seedOps.push(
                        setDoc(doc(db, 'packageCategories', digitalIndiaCat.id), digitalIndiaCat)
                      );
                    }
                    seedOps.push(
                      ...digitalIndiaPkgs.map((p) => setDoc(doc(db, 'packages', p.id), p))
                    );
                  }
                  await Promise.all(seedOps);
                  invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.packagesBundle);
                } catch (writeErr) {
                  handleFirestoreError(
                    writeErr,
                    OperationType.WRITE,
                    'packages',
                    false
                  );
                }
              }
              if (active) {
                setPackageCategories(merged.categories);
                setPackages(merged.packages);
              }
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, 'packages', false);
          }
        })(),
        (async () => {
          try {
            const testSnap = await getDocs(collection(db, 'testimonials'));
            if (!active) return;
            if (testSnap.empty) {
              try {
                await Promise.all(
                  INITIAL_TESTIMONIALS.map((t) =>
                    setDoc(doc(db, 'testimonials', t.id), t)
                  )
                );
                if (active) {
                  setTestimonials(
                    [...INITIAL_TESTIMONIALS].sort(
                      (a, b) => (a.order ?? 999) - (b.order ?? 999)
                    )
                  );
                }
              } catch (writeErr) {
                handleFirestoreError(
                  writeErr,
                  OperationType.WRITE,
                  'testimonials',
                  false
                );
              }
            } else {
              const remote = testSnap.docs
                .map((d, idx) =>
                  normalizeTestimonialRecord(
                    d.data() as Testimonial,
                    idx + 1,
                    DEFAULT_SITE_CONFIG.updatedAt
                  )
                )
                .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
              setTestimonials(remote);
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, 'testimonials', false);
          }
        })(),
        (async () => {
          try {
            const [prodSnap, ordSnap] = await Promise.all([
              getDocs(collection(db, 'digitalProducts')).catch(() => null),
              getDocs(collection(db, 'digitalOrders')).catch(() => null),
            ]);
            if (!active) return;
            if (prodSnap) {
              if (prodSnap.empty) {
                setDigitalProducts([]);
              } else {
                const legacyDemoDocs = prodSnap.docs.filter((d) =>
                  LEGACY_DEMO_DIGITAL_PRODUCT_IDS.has(d.id)
                );
                if (legacyDemoDocs.length > 0) {
                  await Promise.all(
                    legacyDemoDocs.map((d) =>
                      deleteDoc(doc(db, 'digitalProducts', d.id)).catch(() => null)
                    )
                  );
                }
                const remoteProducts = prodSnap.docs
                  .filter((d) => !LEGACY_DEMO_DIGITAL_PRODUCT_IDS.has(d.id))
                  .map((d) => sanitizeDigitalProductPayload(d.data() as DigitalProduct))
                  .sort((a, b) => a.displayOrder - b.displayOrder);
                if (active) {
                  setDigitalProducts(remoteProducts);
                }
              }
              invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.digitalProducts);
            }
            if (ordSnap) {
              const remoteOrders = ordSnap.docs
                .map((d) => sanitizeDigitalOrderPayload(d.data() as DigitalOrder))
                .sort(
                  (a, b) =>
                    new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
                );
              setDigitalOrders(remoteOrders);
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, 'digitalProducts', false);
          }
        })(),
        (async () => {
          try {
            const gwSnap = await getDocs(collection(db, 'paymentGateways'));
            if (!active) return;
            if (!gwSnap.empty) {
              const remote = gwSnap.docs
                .map((d) => {
                  const raw = d.data() as Partial<PaymentGatewayConfig>;
                  const candidateId = raw.id ?? d.id;
                  if (!isValidPaymentGatewayId(candidateId)) return null;
                  return sanitizePaymentGatewayPayload({
                    ...raw,
                    id: candidateId,
                  });
                })
                .filter((g): g is PaymentGatewayConfig => g !== null);
              const merged = mergePaymentGatewaysWithDefaults(remote);
              setPaymentGateways(merged);
              invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.paymentGateways);
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, 'paymentGateways', false);
          }
        })(),
        (async () => {
          try {
            const [accessSnap, teamSnap] = await Promise.all([
              getDocs(collection(db, 'adminAccess')).catch(() => null),
              getDocs(collection(db, 'teamMembers')).catch(() => null),
            ]);
            if (!active) return;
            const accessRecords = accessSnap
              ? accessSnap.docs.map((d) => d.data() as AdminAccessRecord)
              : [];
            const teamMeta = teamSnap
              ? teamSnap.docs.map((d) => d.data() as TeamMember)
              : [];
            if (accessSnap || teamSnap) {
              setTeamMembers(
                mergeAuthorizedTeamRoster({
                  accessRecords,
                  teamMetadata: teamMeta,
                  fallbackDate: DEFAULT_SITE_CONFIG.updatedAt,
                })
              );
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.LIST, 'adminAccess', false);
          }
        })(),
      ]);
    }
    void hydrateAdminCollections();
    return () => {
      active = false;
    };
  }, [firebaseUser, adminSessionMode]);

  const activeActorEmail = useMemo(() => {
    if (adminSessionMode === 'firebase' && firebaseUser?.email) {
      return firebaseUser.email;
    }
    if (adminSessionMode === 'credentials' && adminCredentialEmail) {
      return adminCredentialEmail;
    }
    return 'visitor@tiyaso.com';
  }, [adminSessionMode, firebaseUser, adminCredentialEmail]);

  const activeRole: RoleKey = useMemo(() => {
    if (adminSessionMode === 'firebase' && firebaseUser?.email) {
      if (isOwnerSuperAdminEmail(firebaseUser.email)) {
        return 'super_admin';
      }
      if (verifiedAdminRole) {
        return verifiedAdminRole;
      }
      const member = teamMembers.find(
        (m) =>
          normalizeAdminEmail(m.email) === normalizeAdminEmail(firebaseUser.email) &&
          m.status === 'active'
      );
      return member?.role ?? 'compliance_auditor';
    }
    if (adminSessionMode === 'credentials') {
      return 'super_admin';
    }
    return 'compliance_auditor';
  }, [adminSessionMode, firebaseUser, verifiedAdminRole, teamMembers]);

  const appendAuditLog = useCallback(
    async (
      action: string,
      resource: string,
      details: string,
      severity: ActivityLog['severity'] = 'info'
    ) => {
      const log: ActivityLog = {
        id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        actorEmail: activeActorEmail,
        actorRole: activeRole,
        action,
        resource,
        details,
        severity,
        region: 'asia-south1 (Mumbai)',
        timestamp: new Date().toISOString(),
      };
      setActivityLogs((prev) => [log, ...prev]);

      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await setDoc(doc(db, 'activityLogs', log.id), log);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `activityLogs/${log.id}`, false);
        }
      }
    },
    [activeActorEmail, activeRole, adminSessionMode, firebaseUser]
  );

  const navigate = useCallback((to: RoutePath, hash?: string) => {
    const cleanTo = normalizePathname(to);
    const cleanHash = hash ? `#${hash.replace(/^#/, '')}` : '';
    const targetUrl = `${cleanTo}${cleanHash}`;
    setPathname(cleanTo);
    setPageViews((v) => v + 1);
    if (`${window.location.pathname}${window.location.hash}` !== targetUrl) {
      window.history.pushState({}, '', targetUrl);
    }
    if (cleanHash) {
      window.dispatchEvent(new Event('hashchange'));
      const targetId = cleanHash.slice(1);
      window.setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const toggleDarkMode = useCallback(
    (origin?: ThemeTransitionOrigin | HTMLElement | null) => {
      const nextTheme = getNextTheme(darkMode ? 'dark' : 'light');
      runThemeTransition(
        () => {
          flushSync(() => {
            persistThemePreference(nextTheme);
            applyThemeToDocument(nextTheme);
            setDarkMode(nextTheme === 'dark');
          });
        },
        { origin }
      );
    },
    [darkMode]
  );

  const openBookingModal = useCallback((prefill?: BookingPrefill) => {
    setBookingPrefill(prefill ?? {});
    setBookingOpen(true);
  }, []);

  const closeBookingModal = useCallback(() => {
    setBookingOpen(false);
  }, []);

  const setupInitialAdminCredentials: AdvisoryContextValue['setupInitialAdminCredentials'] =
    useCallback(
      async ({ email, password, confirmPassword }) => {
        const res = await fetch('/api/admin/auth/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, confirmPassword }),
        });
        const data = await parseAdminApiJson<{
          token?: string;
          email?: string;
          expiresAt?: string;
          canRotateInApp?: boolean;
          error?: string;
        }>(res);
        if (!res.ok || !data.token || !data.email) {
          throw new Error(data.error || 'Could not activate admin credentials.');
        }

        setAdminBearerToken(data.token);
        setAdminCredentialEmail(data.email);
        setAdminSessionExpiresAt(data.expiresAt ?? null);
        setAdminSessionMode(firebaseUser ? 'firebase' : 'credentials');
        setMfaVerified(!mfaEnabled);
        setAdminAuthStatus({
          loading: false,
          backendAvailable: true,
          mode: 'claimed',
          configured: true,
          defaultEmail: data.email,
          canRotateInApp: Boolean(data.canRotateInApp ?? true),
          updatedAt: new Date().toISOString(),
        });

        await appendAuditLog(
          'ADMIN_CREDENTIALS_ACTIVATED',
          'auth/credentials',
          `Initial Super Admin credentials claimed for ${data.email}`,
          'security'
        );
      },
      [firebaseUser, mfaEnabled, appendAuditLog, parseAdminApiJson]
    );

  const signInWithCredentials: AdvisoryContextValue['signInWithCredentials'] =
    useCallback(
      async (email, password) => {
        const res = await fetch('/api/admin/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await parseAdminApiJson<{
          token?: string;
          email?: string;
          expiresAt?: string;
          mode?: 'env' | 'claimed';
          canRotateInApp?: boolean;
          error?: string;
        }>(res);
        if (!res.ok || !data.token || !data.email) {
          throw new Error(data.error || 'Invalid Admin ID or password.');
        }

        setAdminBearerToken(data.token);
        setAdminCredentialEmail(data.email);
        setAdminSessionExpiresAt(data.expiresAt ?? null);
        setAdminSessionMode(firebaseUser ? 'firebase' : 'credentials');
        setMfaVerified(!mfaEnabled);

        // Best-effort Firebase Email/Password sign-in if the provider is enabled in Firebase Console
        if (!firebaseUser) {
          try {
            const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
            if (cred.user) {
              setAdminSessionMode('firebase');
            }
          } catch {
            // Firebase Email/Password provider is optional; server-verified session remains active
          }
        }

        await appendAuditLog(
          'ADMIN_LOGIN_SUCCESS',
          'auth/credentials',
          `Authenticated Super Admin session started for ${data.email}`,
          'security'
        );
      },
      [firebaseUser, mfaEnabled, appendAuditLog]
    );

  const signInWithGoogleAdmin = useCallback(async () => {
    setAdminAccessError(null);
    suppressFirebaseAutoLoginRef.current = true;
    setAuthChecking(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (!result.user) {
        throw new Error('Google sign-in did not return an account.');
      }

      const verdict = await verifyFirebaseAdminAccess(result.user);
      if (!verdict.allowed || !verdict.role) {
        setFirebaseUser(null);
        setVerifiedAdminRole(null);
        setAdminSessionMode('none');
        const message =
          verdict.reason ||
          `Access Denied: This Google account is not authorized. Ask ${OWNER_SUPER_ADMIN_EMAIL} to add your email in Admin Access.`;
        setAdminAccessError(message);
        throw new Error(message);
      }

      setFirebaseUser(result.user);
      setVerifiedAdminRole(verdict.role);
      setAdminSessionMode('firebase');
      setAdminAccessError(null);
      setMfaVerified(!mfaEnabled);
    } finally {
      setAuthChecking(false);
      suppressFirebaseAutoLoginRef.current = false;
    }
  }, [mfaEnabled, verifyFirebaseAdminAccess]);

  const updateAdminCredentials: AdvisoryContextValue['updateAdminCredentials'] =
    useCallback(
      async ({ currentPassword, newEmail, newPassword, confirmPassword }) => {
        if (!adminBearerToken) {
          throw new Error(
            'Sign in with your Admin ID & Password to rotate server-side credentials.'
          );
        }

        const res = await fetch('/api/admin/auth/update-credentials', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminBearerToken}`,
          },
          body: JSON.stringify({
            currentPassword,
            newEmail: newEmail?.trim() || undefined,
            newPassword: newPassword || undefined,
            confirmPassword: confirmPassword || undefined,
          }),
        });
        const data = await parseAdminApiJson<{
          token?: string;
          email?: string;
          expiresAt?: string;
          updatedAt?: string;
          emailChanged?: boolean;
          passwordChanged?: boolean;
          error?: string;
        }>(res);
        if (!res.ok || !data.token || !data.email) {
          throw new Error(data.error || 'Unable to update admin credentials.');
        }

        setAdminBearerToken(data.token);
        setAdminCredentialEmail(data.email);
        setAdminSessionExpiresAt(data.expiresAt ?? null);
        setAdminAuthStatus((prev) => ({
          ...prev,
          defaultEmail: data.email!,
          updatedAt: data.updatedAt ?? new Date().toISOString(),
        }));

        let firebaseNote: string | undefined;
        const isPasswordProvider = Boolean(
          firebaseUser?.providerData?.some((p) => p.providerId === 'password')
        );
        if (firebaseUser && isPasswordProvider && firebaseUser.email) {
          try {
            const cred = EmailAuthProvider.credential(
              firebaseUser.email,
              currentPassword
            );
            await reauthenticateWithCredential(firebaseUser, cred);
            if (data.passwordChanged && newPassword) {
              await updatePassword(firebaseUser, newPassword);
            }
            if (data.emailChanged && newEmail) {
              await verifyBeforeUpdateEmail(firebaseUser, newEmail.trim());
              firebaseNote =
                'Verification email sent to confirm your new Firebase Auth email address.';
            }
          } catch {
            firebaseNote =
              'Server credentials updated. If you also use Firebase Email/Password sign-in, re-authenticate to sync Firebase Auth.';
          }
        }

        await appendAuditLog(
          'ADMIN_CREDENTIALS_ROTATED',
          'auth/credentials',
          `Updated admin ${[
            data.emailChanged ? `ID to ${data.email}` : '',
            data.passwordChanged ? 'password' : '',
          ]
            .filter(Boolean)
            .join(' & ')}`,
          'security'
        );

        return {
          email: data.email,
          emailChanged: Boolean(data.emailChanged),
          passwordChanged: Boolean(data.passwordChanged),
          firebaseNote,
        };
      },
      [adminBearerToken, firebaseUser, appendAuditLog]
    );

  const requestAdminPasswordReset: AdvisoryContextValue['requestAdminPasswordReset'] =
    useCallback(
      async (email) => {
        const normalizedEmail = email.trim().toLowerCase();
        const res = await fetch('/api/admin/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: normalizedEmail }),
        });
        const data = await parseAdminApiJson<{
          ok?: boolean;
          message?: string;
          emailProviderConfigured?: boolean;
          error?: string;
        }>(res);
        if (!res.ok) {
          throw new Error(
            data.error || 'Unable to process password reset request right now.'
          );
        }

        // Also trigger Firebase Auth password reset email if Email/Password is enabled
        // Suppress user-not-found / provider-disabled errors to prevent account enumeration
        let firebaseEmailDispatched = false;
        try {
          await sendPasswordResetEmail(auth, normalizedEmail);
          firebaseEmailDispatched = true;
        } catch {
          firebaseEmailDispatched = false;
        }

        await appendAuditLog(
          'ADMIN_PASSWORD_RESET_REQUESTED',
          'auth/recovery',
          'Password reset request initiated from AdminAuthGate',
          'security'
        );

        return {
          message:
            data.message ||
            'If that address matches the registered Super Admin email, password reset instructions have been initiated.',
          emailProviderConfigured: Boolean(data.emailProviderConfigured),
          firebaseEmailDispatched,
        };
      },
      [appendAuditLog]
    );

  const completeAdminPasswordReset: AdvisoryContextValue['completeAdminPasswordReset'] =
    useCallback(
      async ({ email, token, newPassword, confirmPassword }) => {
        const res = await fetch('/api/admin/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            token: token.trim(),
            newPassword,
            confirmPassword,
          }),
        });
        const data = await parseAdminApiJson<{
          ok?: boolean;
          email?: string;
          message?: string;
          error?: string;
        }>(res);
        if (!res.ok || !data.ok) {
          throw new Error(data.error || 'Invalid or expired password reset token.');
        }

        await appendAuditLog(
          'ADMIN_PASSWORD_RESET_COMPLETED',
          'auth/recovery',
          `Admin password reset via single-use email token for ${data.email ?? email.trim().toLowerCase()}`,
          'security'
        );

        return {
          email: data.email || email.trim().toLowerCase(),
          message:
            data.message ||
            'Admin password has been reset. Sign in with your new password.',
        };
      },
      [appendAuditLog]
    );

  const resetAdminPasswordWithGoogle: AdvisoryContextValue['resetAdminPasswordWithGoogle'] =
    useCallback(
      async ({ newPassword, confirmPassword }) => {
        suppressFirebaseAutoLoginRef.current = true;
        try {
          const result = await signInWithPopup(auth, googleProvider);
          const idToken = await result.user.getIdToken(true);
          const res = await fetch('/api/admin/auth/reset-password-google', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken, newPassword, confirmPassword }),
          });
          const data = await parseAdminApiJson<{
            ok?: boolean;
            email?: string;
            message?: string;
            error?: string;
          }>(res);
          if (!res.ok || !data.ok) {
            throw new Error(
              data.error || 'Google account verification failed for password reset.'
            );
          }

          await appendAuditLog(
            'ADMIN_PASSWORD_RESET_GOOGLE_VERIFIED',
            'auth/recovery',
            `Admin password reset verified via registered Google account (${data.email ?? 'admin'})`,
            'security'
          );

          return {
            email: data.email || '',
            message:
              data.message ||
              'Admin password has been reset. Sign in with your new password.',
          };
        } finally {
          try {
            await signOut(auth);
          } catch {
            // ignore sign-out cleanup errors
          }
          suppressFirebaseAutoLoginRef.current = false;
        }
      },
      [appendAuditLog]
    );

  const completeMfaChallenge = useCallback(() => {
    setMfaVerified(true);
    void appendAuditLog(
      'MFA_VERIFIED',
      'auth/totp',
      'Administrative session unlocked after RFC 6238 6-digit TOTP verification',
      'security'
    );
  }, [appendAuditLog]);

  const enableMfaWithCode = useCallback(
    async (code: string) => {
      if (!mfaSecret) return false;
      const { verifyTotpCode } = await import('../utils/mfa');
      const ok = await verifyTotpCode(mfaSecret, code);
      if (!ok) return false;
      setMfaEnabled(true);
      setMfaVerified(true);
      await appendAuditLog(
        'MFA_ENABLED',
        'auth/totp',
        'Admin enabled RFC 6238 Authenticator App 2FA',
        'security'
      );
      return true;
    },
    [mfaSecret, appendAuditLog]
  );

  const disableMfa = useCallback(() => {
    setMfaEnabled(false);
    setMfaVerified(true);
    void appendAuditLog(
      'MFA_DISABLED',
      'auth/totp',
      'Admin disabled optional TOTP 2FA',
      'warning'
    );
  }, [appendAuditLog]);

  const signOutAdmin = useCallback(
    async (allSessions = false) => {
      if (adminBearerToken) {
        try {
          await fetch('/api/admin/auth/logout', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${adminBearerToken}`,
            },
            body: JSON.stringify({ allSessions }),
          });
        } catch {
          // Proceed with local sign-out even if network request fails
        }
      }
      if (firebaseUser) {
        await signOut(auth);
      }
      setFirebaseUser(null);
      setVerifiedAdminRole(null);
      setAdminAccessError(null);
      setAdminBearerToken(null);
      setAdminCredentialEmail('');
      setAdminSessionExpiresAt(null);
      setAdminSessionMode('none');
      setMfaVerified(!mfaEnabled);
    },
    [adminBearerToken, firebaseUser, mfaEnabled]
  );

  const resolveAdminAuthHeader = useCallback(async (): Promise<string | null> => {
    if (adminBearerToken) {
      return `Bearer ${adminBearerToken}`;
    }
    if (firebaseUser) {
      try {
        const idToken = await firebaseUser.getIdToken();
        if (idToken) return `Bearer ${idToken}`;
      } catch {
        return null;
      }
    }
    return null;
  }, [adminBearerToken, firebaseUser]);

  const fetchAdminEmailStatus: AdvisoryContextValue['fetchAdminEmailStatus'] = useCallback(
    async () => {
      const authHeader = await resolveAdminAuthHeader();
      if (!authHeader) return null;
      try {
        const resp = await fetch('/api/admin/email/status', {
          headers: { Authorization: authHeader },
        });
        if (!resp.ok) return null;
        return await parseAdminApiJson<{
          configured: boolean;
          fromEmail: string;
          isCustomDomain: boolean;
          adminRecipient: string;
        }>(resp);
      } catch {
        return null;
      }
    },
    [resolveAdminAuthHeader, parseAdminApiJson]
  );

  const sendTestAdminEmail: AdvisoryContextValue['sendTestAdminEmail'] = useCallback(
    async () => {
      const authHeader = await resolveAdminAuthHeader();
      if (!authHeader) {
        throw new Error('Sign in to the Admin Console before sending a test email.');
      }
      const resp = await fetch('/api/admin/email/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
      });
      const payload = await parseAdminApiJson<{
        ok?: boolean;
        recipient?: string;
        usedFallbackSender?: boolean;
        message?: string;
        error?: string;
      }>(resp);
      if (!resp.ok || !payload.ok) {
        throw new Error(
          payload.error || 'Could not send test email. Verify RESEND_API_KEY in Secrets.'
        );
      }
      return {
        ok: true,
        recipient: payload.recipient || activeActorEmail,
        usedFallbackSender: Boolean(payload.usedFallbackSender),
        message: payload.message || 'Test email delivered successfully.',
      };
    },
    [resolveAdminAuthHeader, activeActorEmail, parseAdminApiJson]
  );

  const submitIndexNowPing: AdvisoryContextValue['submitIndexNowPing'] = useCallback(
    async (urls?: string[]) => {
      const authHeader = await resolveAdminAuthHeader();
      if (!authHeader) {
        throw new Error('Sign in to the Admin Console before submitting URLs to IndexNow.');
      }
      const resp = await fetch('/api/admin/seo/indexnow-ping', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader,
        },
        body: JSON.stringify(urls && urls.length > 0 ? { urls } : {}),
      });
      const payload = await parseAdminApiJson<{
        ok?: boolean;
        status?: number;
        submittedCount?: number;
        host?: string;
        keyLocation?: string;
        submittedUrls?: string[];
        message?: string;
        error?: string;
      }>(resp);
      if (!resp.ok && !payload.submittedCount) {
        throw new Error(
          payload.error || 'Could not submit URLs to IndexNow.'
        );
      }
      return {
        ok: Boolean(payload.ok),
        status: payload.status,
        submittedCount: payload.submittedCount ?? 0,
        host: payload.host ?? 'tiyaso.com',
        keyLocation: payload.keyLocation ?? 'https://tiyaso.com/indexnow-key.txt',
        submittedUrls: Array.isArray(payload.submittedUrls) ? payload.submittedUrls : [],
        message:
          payload.message ||
          (payload.ok
            ? 'Successfully notified IndexNow.'
            : 'IndexNow request completed with warnings.'),
      };
    },
    [resolveAdminAuthHeader, parseAdminApiJson]
  );

  const dispatchServerLeadEmail = useCallback(
    (payload: {
      template:
        | 'appointment_confirmation'
        | 'contact_acknowledgement'
        | 'csr_donor_acknowledgement'
        | 'package_enquiry_acknowledgement'
        | 'newsletter_welcome';
      referenceCode: string;
      clientName: string;
      clientEmail: string;
      phone?: string;
      vertical?: string;
      subject: string;
      summary: string;
    }) => {
      void fetch('/api/notifications/lead-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }).catch(() => {
        // Non-blocking: Firestore & Google Sheets sync remain primary submission channels
      });
    },
    []
  );

  const bookAppointment: AdvisoryContextValue['bookAppointment'] = useCallback(
    async (input) => {
      const now = new Date().toISOString();
      const id = `apt-${Date.now()}`;
      const referenceCode = generateReferenceCode('TSA');

      const { encryptRecord } = await import('../utils/crypto');
      const encryptedPayload = await encryptRecord(
        JSON.stringify({
          clientEmail: input.clientEmail,
          clientPhone: input.clientPhone,
          notes: input.notes ?? '',
        }),
        `tiyaso-record-${referenceCode}`
      );

      const appointment: Appointment = {
        id,
        referenceCode,
        clientName: input.clientName.trim(),
        clientEmail: input.clientEmail.trim(),
        clientPhone: input.clientPhone.trim(),
        organization: input.organization?.trim() || undefined,
        vertical: input.vertical,
        serviceTitle: input.serviceTitle?.trim() || undefined,
        preferredDate: input.preferredDate,
        preferredSlot: input.preferredSlot,
        notes: input.notes?.trim() || undefined,
        status: 'pending',
        gdprConsent: input.gdprConsent,
        encryptedPayload,
        createdAt: now,
        updatedAt: now,
      };

      const notification: EmailNotification = {
        id: `notif-${Date.now()}`,
        recipientEmail: appointment.clientEmail,
        subject: `Consultation Booked — Ref ${referenceCode} | TiyaSo Advisory`,
        template: 'appointment_confirmation',
        preview: `Dear ${appointment.clientName}, your consultation for ${
          appointment.serviceTitle || appointment.vertical
        } on ${appointment.preferredDate} at ${
          appointment.preferredSlot
        } has been registered with Tiyaso Pvt Ltd.`,
        deliveryStatus: 'dispatched',
        createdAt: now,
      };

      setAppointments((prev) => [appointment, ...prev]);
      setEmailNotifications((prev) => [notification, ...prev]);

      // Clean undefined keys before Firestore write (sync asynchronously for <200ms UI confirmation)
      const firestoreApt = Object.fromEntries(
        Object.entries(appointment).filter(([, v]) => v !== undefined)
      );
      void (async () => {
        try {
          await setDoc(doc(db, 'appointments', appointment.id), firestoreApt);
          await setDoc(doc(db, 'emailNotifications', notification.id), notification);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `appointments/${appointment.id}`, false);
        }
      })();

      const sheetsUrl = resolveGoogleSheetsWebhookUrl(siteConfig.googleSheetsWebhookUrl);
      void sendLeadToGoogleSheets(sheetsUrl, buildAppointmentSheetPayload(appointment));
      dispatchServerLeadEmail({
        template: 'appointment_confirmation',
        referenceCode: appointment.referenceCode,
        clientName: appointment.clientName,
        clientEmail: appointment.clientEmail,
        phone: appointment.clientPhone,
        vertical: appointment.vertical,
        subject: `Consultation Booking: ${appointment.serviceTitle || appointment.vertical}`,
        summary: `Preferred Date: ${appointment.preferredDate} (${appointment.preferredSlot})${
          appointment.organization ? `\nOrganization: ${appointment.organization}` : ''
        }${appointment.notes ? `\nNotes: ${appointment.notes}` : ''}`,
      });
      pushDataLayerEvent('generate_lead', {
        lead_type: 'consultation_booking',
        vertical: appointment.vertical,
        reference_code: appointment.referenceCode,
      });

      return { appointment, notification };
    },
    [siteConfig.googleSheetsWebhookUrl]
  );

  const submitInquiry: AdvisoryContextValue['submitInquiry'] = useCallback(
    async (input) => {
      const now = new Date().toISOString();
      const inquiry: ContactInquiry = {
        id: `inq-${Date.now()}`,
        name: input.name.trim(),
        email: input.email.trim(),
        phone: input.phone?.trim() || undefined,
        vertical: input.vertical || 'general',
        subject: input.subject.trim(),
        message: input.message.trim(),
        status: 'new',
        createdAt: now,
      };

      const notification: EmailNotification = {
        id: `notif-${Date.now() + 1}`,
        recipientEmail: inquiry.email,
        subject: `Inquiry Received: ${inquiry.subject} | TiyaSo Advisory`,
        template: 'contact_acknowledgement',
        preview: `Dear ${inquiry.name}, thank you for reaching out to TiyaSo Advisory Consultation. Our specialist desk will respond within 1 business day.`,
        deliveryStatus: 'dispatched',
        createdAt: now,
      };

      setInquiries((prev) => [inquiry, ...prev]);
      setEmailNotifications((prev) => [notification, ...prev]);

      const firestoreInq = Object.fromEntries(
        Object.entries(inquiry).filter(([, v]) => v !== undefined)
      );
      try {
        await setDoc(doc(db, 'inquiries', inquiry.id), firestoreInq);
        await setDoc(doc(db, 'emailNotifications', notification.id), notification);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `inquiries/${inquiry.id}`, false);
      }

      const sheetsUrl = resolveGoogleSheetsWebhookUrl(siteConfig.googleSheetsWebhookUrl);
      void sendLeadToGoogleSheets(sheetsUrl, buildContactInquirySheetPayload(inquiry));
      dispatchServerLeadEmail({
        template: 'contact_acknowledgement',
        referenceCode: inquiry.id,
        clientName: inquiry.name,
        clientEmail: inquiry.email,
        phone: inquiry.phone || '',
        vertical: inquiry.vertical || 'general',
        subject: inquiry.subject,
        summary: inquiry.message,
      });
      pushDataLayerEvent('generate_lead', {
        lead_type: 'contact_inquiry',
        vertical: inquiry.vertical,
        inquiry_id: inquiry.id,
      });

      return { inquiry, notification };
    },
    [siteConfig.googleSheetsWebhookUrl]
  );

  const submitCsrDonorInquiry: AdvisoryContextValue['submitCsrDonorInquiry'] =
    useCallback(
      async (input) => {
        const parsed = validateCsrDonorInquiryWithZod(input);
        if (!parsed.success || !parsed.data) {
          const firstError =
            Object.values(parsed.errors)[0] ||
            'Please check all required CSR & Donor inquiry fields.';
          throw new Error(firstError);
        }

        const data = parsed.data;
        const formatted = formatCsrDonorInquiryRecord(data);
        const now = new Date().toISOString();
        const referenceCode = generateReferenceCode('CSR');

        const inquiry: ContactInquiry = {
          id: `csr-${Date.now()}`,
          name: formatted.name,
          email: data.email.trim().slice(0, 160),
          phone: data.phone.trim().slice(0, 24),
          vertical: 'csr-donor',
          subject: formatted.subject,
          message: formatted.message,
          status: 'new',
          createdAt: now,
        };

        const notifSubject = `CSR & Donor Inquiry Received (${referenceCode}) | TiyaSo Advisory`.slice(
          0,
          200
        );
        const notification: EmailNotification = {
          id: `notif-${Date.now() + 1}`,
          recipientEmail: inquiry.email,
          subject: notifSubject,
          template: 'contact_acknowledgement',
          preview:
            `Dear ${data.contactName}, thank you for contacting the TiyaSo Corporate CSR & Institutional Donors Desk on behalf of ${data.organizationName}. Reference: ${referenceCode}. Our CSR advisory partner will reach out within 1 business day.`.slice(
              0,
              600
            ),
          deliveryStatus: 'dispatched',
          createdAt: now,
        };

        setInquiries((prev) => [inquiry, ...prev]);
        setEmailNotifications((prev) => [notification, ...prev]);

        const firestoreInq = Object.fromEntries(
          Object.entries(inquiry).filter(([, v]) => v !== undefined)
        );
        try {
          await setDoc(doc(db, 'inquiries', inquiry.id), firestoreInq);
          await setDoc(doc(db, 'emailNotifications', notification.id), notification);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `inquiries/${inquiry.id}`, false);
        }

        const sheetsUrl = resolveGoogleSheetsWebhookUrl(siteConfig.googleSheetsWebhookUrl);
        void sendLeadToGoogleSheets(
          sheetsUrl,
          buildCsrDonorInquirySheetPayload(inquiry, data)
        );
        dispatchServerLeadEmail({
          template: 'csr_donor_acknowledgement',
          referenceCode,
          clientName: data.contactName,
          clientEmail: data.email,
          phone: data.phone,
          vertical: 'csr-donor',
          subject: inquiry.subject,
          summary: inquiry.message,
        });
        pushDataLayerEvent('generate_lead', {
          lead_type: 'csr_donor_inquiry',
          vertical: 'csr-donor',
          donor_type: data.donorType,
          focus_area: data.focusArea,
          budget_band: data.budgetBand,
          inquiry_id: inquiry.id,
          reference_code: referenceCode,
        });

        return { inquiry, notification, referenceCode };
      },
      [siteConfig.googleSheetsWebhookUrl]
    );

  const subscribeNewsletter: AdvisoryContextValue['subscribeNewsletter'] =
    useCallback(
      async (email) => {
        const validation = validateNewsletterEmailWithZod(email);
        if (!validation.success || !validation.email) {
          return {
            alreadySubscribed: false,
            error: validation.error || 'Please enter a valid email address.',
          };
        }

        const normalized = validation.email;
        if (subscribers.some((s) => s.email.toLowerCase() === normalized)) {
          return { alreadySubscribed: true };
        }
        const now = new Date().toISOString();
        const sub: NewsletterSubscriber = {
          id: `sub-${Date.now()}`,
          email: normalized,
          subscribedAt: now,
          active: true,
        };
        const notification: EmailNotification = {
          id: `notif-${Date.now() + 2}`,
          recipientEmail: normalized,
          subject: 'Welcome to TiyaSo Advisory Monthly Briefings',
          template: 'newsletter_welcome',
          preview:
            'Thank you for subscribing to TiyaSo Advisory Consultation insights across Business Growth, Play School Setup, Election Strategy, and NGO Grants.',
          deliveryStatus: 'dispatched',
          createdAt: now,
        };

        setSubscribers((prev) => [sub, ...prev]);
        setEmailNotifications((prev) => [notification, ...prev]);

        let firestoreSynced = false;
        try {
          await setDoc(doc(db, 'subscribers', sub.id), sub);
          await setDoc(doc(db, 'emailNotifications', notification.id), notification);
          firestoreSynced = true;
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `subscribers/${sub.id}`, false);
        }

        const sheetsUrl = resolveGoogleSheetsWebhookUrl(siteConfig.googleSheetsWebhookUrl);
        const sheetResult = await sendLeadToGoogleSheets(
          sheetsUrl,
          buildNewsletterSubscriberSheetPayload(sub)
        );

        pushDataLayerEvent('generate_lead', {
          lead_type: 'newsletter_signup',
        });

        return {
          alreadySubscribed: false,
          notification,
          firestoreSynced,
          sheetsSynced: sheetResult.sent,
        };
      },
      [subscribers, siteConfig.googleSheetsWebhookUrl]
    );

  const assertFirebaseCloudWriteSession = useCallback(
    (actionLabel: string) => {
      if (adminSessionMode !== 'firebase' || !firebaseUser?.emailVerified) {
        throw new Error(
          `Cloud Firestore sync is not active to ${actionLabel}. Please click "Connect Google Admin Sync" or sign in with your verified Google Admin account so edits publish live to all website visitors.`
        );
      }
    },
    [adminSessionMode, firebaseUser]
  );

  const addService: AdvisoryContextValue['addService'] = useCallback(
    async (input) => {
      assertFirebaseCloudWriteSession('add a consulting service');
      const now = new Date().toISOString();
      const verticalCount = services.filter((s) => s.vertical === input.vertical).length;
      const item = sanitizeServiceItemPayload(
        {
          id: `${input.vertical}-custom-${Date.now()}`,
          vertical: input.vertical,
          subCategory: input.subCategory?.trim() || 'Custom Advisory Service',
          number: verticalCount + 1,
          title: input.title.trim(),
          summary: input.summary.trim(),
          featured: Boolean(input.featured),
          active: true,
          createdAt: now,
          updatedAt: now,
        },
        now
      );
      try {
        await setDoc(doc(db, 'services', item.id), item);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `services/${item.id}`, false);
        throw new Error(formatAdminFirestoreWriteError(err, 'new service'));
      }
      setServices((prev) => [...prev, item]);
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.services);
      await appendAuditLog(
        'SERVICE_CREATED',
        `services/${item.id}`,
        `Added "${item.title}" under ${item.vertical}`
      );
      return item;
    },
    [services, appendAuditLog, assertFirebaseCloudWriteSession]
  );

  const deleteService = useCallback(
    async (id: string) => {
      if (adminSessionMode === 'none') {
        throw new Error('Sign in to the Admin Console to delete a consulting service.');
      }
      const target = services.find((s) => s.id === id);
      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await deleteDoc(doc(db, 'services', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `services/${id}`, false);
          throw new Error(formatAdminFirestoreWriteError(err, 'service removal'));
        }
      }
      recordDeletedEntityId('services', id);
      setServices((prev) => prev.filter((s) => s.id !== id));
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.services);
      await appendAuditLog(
        'SERVICE_DELETED',
        `services/${id}`,
        `Removed service "${target?.title ?? id}"`,
        'warning'
      );
    },
    [services, appendAuditLog, adminSessionMode, firebaseUser]
  );

  const addFaq: AdvisoryContextValue['addFaq'] = useCallback(
    async (input) => {
      assertFirebaseCloudWriteSession('publish a vertical FAQ');
      const now = new Date().toISOString();
      const verticalFaqs = faqs.filter((f) => f.vertical === input.vertical);
      const nextOrder =
        verticalFaqs.reduce((max, item) => Math.max(max, item.order), 0) + 1;
      const item = sanitizeFaqItemPayload(
        {
          id: `faq-${input.vertical}-${Date.now()}`,
          vertical: input.vertical,
          topic: input.topic.trim(),
          question: input.question.trim(),
          answer: input.answer.trim(),
          order: Math.min(500, nextOrder),
          active: true,
          createdAt: now,
          updatedAt: now,
        },
        now
      );
      try {
        await setDoc(doc(db, 'faqs', item.id), item);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `faqs/${item.id}`, false);
        throw new Error(formatAdminFirestoreWriteError(err, 'FAQ entry'));
      }
      setFaqs((prev) => [...prev, item]);
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.faqs);
      await appendAuditLog(
        'FAQ_CREATED',
        `faqs/${item.id}`,
        `Added FAQ under ${item.vertical}: "${item.question.slice(0, 80)}"`
      );
      return item;
    },
    [faqs, appendAuditLog, assertFirebaseCloudWriteSession]
  );

  const deleteFaq = useCallback(
    async (id: string) => {
      if (adminSessionMode === 'none') {
        throw new Error('Sign in to the Admin Console to delete a vertical FAQ.');
      }
      const target = faqs.find((f) => f.id === id);
      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await deleteDoc(doc(db, 'faqs', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `faqs/${id}`, false);
          throw new Error(formatAdminFirestoreWriteError(err, 'FAQ deletion'));
        }
      }
      recordDeletedEntityId('faqs', id);
      setFaqs((prev) => prev.filter((f) => f.id !== id));
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.faqs);
      await appendAuditLog(
        'FAQ_DELETED',
        `faqs/${id}`,
        `Removed FAQ "${target?.question.slice(0, 80) ?? id}"`,
        'warning'
      );
    },
    [faqs, appendAuditLog, adminSessionMode, firebaseUser]
  );

  const addBlogPost: AdvisoryContextValue['addBlogPost'] = useCallback(
    async (input) => {
      assertFirebaseCloudWriteSession('save a blog post');
      const now = new Date().toISOString();
      const post = sanitizeBlogPostPayload(
        {
          id: `blog-${Date.now()}`,
          title: input.title.trim(),
          slug: slugify(input.title) || `post-${Date.now()}`,
          category: input.category,
          author: input.author.trim() || 'TiyaSo Advisory Desk',
          excerpt: input.excerpt.trim(),
          content: input.content.trim(),
          coverImage: input.coverImage,
          readTimeMinutes: input.readTimeMinutes || 4,
          published: input.published,
          publishedAt: now,
          updatedAt: now,
        },
        now
      );
      try {
        await setDoc(doc(db, 'blogPosts', post.id), post);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `blogPosts/${post.id}`, false);
        throw new Error(formatAdminFirestoreWriteError(err, 'blog post'));
      }
      setBlogPosts((prev) => [post, ...prev]);
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.blogPosts);
      await appendAuditLog(
        'BLOG_CREATED',
        `blogPosts/${post.id}`,
        `${post.published ? 'Published' : 'Drafted'} article "${post.title}"`
      );
      return post;
    },
    [appendAuditLog, assertFirebaseCloudWriteSession]
  );

  const toggleBlogPublish = useCallback(
    async (id: string) => {
      assertFirebaseCloudWriteSession('update blog publication status');
      const target = blogPosts.find((b) => b.id === id);
      if (!target) return;
      const nextPublished = !target.published;
      const updatedAt = new Date().toISOString();
      const payload = sanitizeBlogPostPayload(
        {
          ...target,
          published: nextPublished,
          updatedAt,
        },
        updatedAt
      );
      try {
        await setDoc(doc(db, 'blogPosts', id), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `blogPosts/${id}`, false);
        throw new Error(formatAdminFirestoreWriteError(err, 'blog publication status'));
      }
      setBlogPosts((prev) =>
        prev.map((b) => (b.id === id ? payload : b))
      );
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.blogPosts);
      await appendAuditLog(
        'BLOG_STATUS_UPDATED',
        `blogPosts/${id}`,
        `Set "${target.title}" to ${nextPublished ? 'Published' : 'Draft'}`
      );
    },
    [blogPosts, appendAuditLog, assertFirebaseCloudWriteSession]
  );

  const deleteBlogPost = useCallback(
    async (id: string) => {
      if (adminSessionMode === 'none') {
        throw new Error('Sign in to the Admin Console to delete a blog post.');
      }
      const target = blogPosts.find((b) => b.id === id);
      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await deleteDoc(doc(db, 'blogPosts', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `blogPosts/${id}`, false);
          throw new Error(formatAdminFirestoreWriteError(err, 'blog post deletion'));
        }
      }
      recordDeletedEntityId('blogPosts', id);
      setBlogPosts((prev) => prev.filter((b) => b.id !== id));
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.blogPosts);
      await appendAuditLog(
        'BLOG_DELETED',
        `blogPosts/${id}`,
        `Deleted blog post "${target?.title ?? id}"`,
        'warning'
      );
    },
    [blogPosts, appendAuditLog, adminSessionMode, firebaseUser]
  );

  const updateAppointmentStatus = useCallback(
    async (id: string, status: Appointment['status']) => {
      assertFirebaseCloudWriteSession('update appointment status');
      const target = appointments.find((a) => a.id === id);
      if (!target) return;
      const updatedAt = new Date().toISOString();

      const notif: EmailNotification = {
        id: `notif-${Date.now()}`,
        recipientEmail: target.clientEmail,
        subject: `Appointment ${status.toUpperCase()} — Ref ${target.referenceCode}`,
        template: 'appointment_status',
        preview: `Dear ${target.clientName}, your consultation (${target.referenceCode}) status has been updated to ${status}.`,
        deliveryStatus: 'dispatched',
        createdAt: updatedAt,
      };

      try {
        await updateDoc(doc(db, 'appointments', id), { status, updatedAt });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `appointments/${id}`, false);
        throw new Error(formatAdminFirestoreWriteError(err, 'appointment status'));
      }

      try {
        await setDoc(doc(db, 'emailNotifications', notif.id), notif);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `emailNotifications/${notif.id}`, false);
      }

      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status, updatedAt } : a))
      );
      setEmailNotifications((prev) => [notif, ...prev]);

      await appendAuditLog(
        'APPOINTMENT_STATUS_CHANGED',
        `appointments/${id}`,
        `Updated ${target.referenceCode} (${target.clientName}) to ${status}`
      );
    },
    [appointments, appendAuditLog, assertFirebaseCloudWriteSession]
  );

  const updateInquiryStatus = useCallback(
    async (id: string, status: ContactInquiry['status']) => {
      assertFirebaseCloudWriteSession('update inquiry status');
      try {
        await updateDoc(doc(db, 'inquiries', id), { status });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `inquiries/${id}`, false);
        throw new Error(formatAdminFirestoreWriteError(err, 'inquiry status'));
      }
      setInquiries((prev) =>
        prev.map((inq) => (inq.id === id ? { ...inq, status } : inq))
      );
      await appendAuditLog(
        'INQUIRY_STATUS_CHANGED',
        `inquiries/${id}`,
        `Marked inquiry ${id} as ${status}`
      );
    },
    [appendAuditLog, assertFirebaseCloudWriteSession]
  );

  const updateSiteConfig = useCallback(
    async (patch: Partial<SiteConfig>) => {
      assertFirebaseCloudWriteSession('publish website text & branding changes');
      const next = sanitizeSiteConfigPayload(siteConfig, patch);
      try {
        await setDoc(doc(db, 'siteConfig', 'main'), next);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'siteConfig/main', false);
        throw new Error(formatAdminFirestoreWriteError(err, 'website settings'));
      }
      setSiteConfig(next);
      writeSessionCache(ADVISORY_SESSION_CACHE_KEYS.siteConfig, next);
      await appendAuditLog(
        'SITE_CONFIG_UPDATED',
        'siteConfig/main',
        `Updated site configuration fields: ${Object.keys(patch).join(', ')}`
      );
    },
    [siteConfig, appendAuditLog, assertFirebaseCloudWriteSession]
  );

  const addTeamMember: AdvisoryContextValue['addTeamMember'] = useCallback(
    async (input) => {
      if (!hasPermission(activeRole, 'manage_rbac')) {
        throw new Error('Only Super Admins can grant admin login access.');
      }

      const normalizedEmail = normalizeAdminEmail(input.email);
      if (!normalizedEmail || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalizedEmail) || normalizedEmail.length > 128) {
        throw new Error('Please enter a valid Google email address.');
      }
      if (isOwnerSuperAdminEmail(normalizedEmail)) {
        throw new Error(`${OWNER_SUPER_ADMIN_EMAIL} is already the permanent Super Admin.`);
      }
      if (teamMembers.some((m) => normalizeAdminEmail(m.email) === normalizedEmail)) {
        throw new Error(`"${normalizedEmail}" is already in the authorized access list.`);
      }

      const now = new Date().toISOString();
      const accessId = emailToAccessDocId(normalizedEmail);
      const memberName = input.name.trim().slice(0, 120);
      const member: TeamMember = {
        id: accessId,
        name: memberName,
        email: normalizedEmail,
        role: input.role,
        department: input.department.trim().slice(0, 100) || 'Authorized Admin',
        mfaEnabled: true,
        status: 'active',
        createdAt: now,
      };
      const accessDoc: AdminAccessRecord = {
        id: accessId,
        email: normalizedEmail,
        name: memberName,
        role: input.role,
        status: 'active',
        grantedBy: normalizeAdminEmail(activeActorEmail) || OWNER_SUPER_ADMIN_EMAIL,
        createdAt: now,
        updatedAt: now,
      };

      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await setDoc(doc(db, 'adminAccess', accessId), accessDoc);
          await setDoc(doc(db, 'teamMembers', member.id), member);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `adminAccess/${accessId}`, false);
          throw new Error(
            'Could not save authorized email to cloud security rules. Ensure you are signed in as Super Admin and try again.'
          );
        }
      }

      setTeamMembers((prev) => [
        prev[0],
        member,
        ...prev.slice(1).filter((m) => normalizeAdminEmail(m.email) !== normalizedEmail),
      ].filter(Boolean));
      await appendAuditLog(
        'ADMIN_ACCESS_GRANTED',
        `adminAccess/${accessId}`,
        `Granted ${member.role} login access to ${member.email}`,
        'security'
      );
      return member;
    },
    [activeRole, activeActorEmail, teamMembers, appendAuditLog, adminSessionMode, firebaseUser]
  );

  const updateTeamMemberRole = useCallback(
    async (id: string, role: RoleKey) => {
      if (!hasPermission(activeRole, 'manage_rbac')) return;
      const target = teamMembers.find((m) => m.id === id);
      if (!target || isOwnerSuperAdminEmail(target.email)) return;

      const accessId = emailToAccessDocId(target.email);
      const now = new Date().toISOString();

      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await updateDoc(doc(db, 'adminAccess', accessId), {
            role,
            grantedBy: normalizeAdminEmail(activeActorEmail) || OWNER_SUPER_ADMIN_EMAIL,
            updatedAt: now,
          });
          await updateDoc(doc(db, 'teamMembers', id), { role }).catch(() => undefined);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `adminAccess/${accessId}`, false);
          return;
        }
      }

      setTeamMembers((prev) =>
        prev.map((m) => (m.id === id ? { ...m, role } : m))
      );
      await appendAuditLog(
        'RBAC_ROLE_UPDATED',
        `adminAccess/${accessId}`,
        `Changed role for ${target.email} to ${role}`,
        'security'
      );
    },
    [activeRole, activeActorEmail, teamMembers, appendAuditLog, adminSessionMode, firebaseUser]
  );

  const toggleTeamMemberStatus = useCallback(
    async (id: string) => {
      if (!hasPermission(activeRole, 'manage_rbac')) return;
      const target = teamMembers.find((m) => m.id === id);
      if (!target || isOwnerSuperAdminEmail(target.email)) return;

      const nextStatus: TeamMember['status'] =
        target.status === 'active' ? 'suspended' : 'active';
      const accessId = emailToAccessDocId(target.email);
      const now = new Date().toISOString();

      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await updateDoc(doc(db, 'adminAccess', accessId), {
            status: nextStatus,
            grantedBy: normalizeAdminEmail(activeActorEmail) || OWNER_SUPER_ADMIN_EMAIL,
            updatedAt: now,
          });
          await updateDoc(doc(db, 'teamMembers', id), { status: nextStatus }).catch(
            () => undefined
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `adminAccess/${accessId}`, false);
          return;
        }
      }

      setTeamMembers((prev) =>
        prev.map((m) => (m.id === id ? { ...m, status: nextStatus } : m))
      );
      await appendAuditLog(
        nextStatus === 'suspended' ? 'ADMIN_ACCESS_SUSPENDED' : 'ADMIN_ACCESS_ACTIVATED',
        `adminAccess/${accessId}`,
        `Admin login access for ${target.email} set to ${nextStatus}`,
        'security'
      );
    },
    [activeRole, activeActorEmail, teamMembers, appendAuditLog, adminSessionMode, firebaseUser]
  );

  const removeTeamMember = useCallback(
    async (id: string) => {
      if (!hasPermission(activeRole, 'manage_rbac')) return;
      const target = teamMembers.find((m) => m.id === id);
      if (!target || isOwnerSuperAdminEmail(target.email)) return;

      const accessId = emailToAccessDocId(target.email);
      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await deleteDoc(doc(db, 'adminAccess', accessId));
          await deleteDoc(doc(db, 'teamMembers', id)).catch(() => undefined);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `adminAccess/${accessId}`, false);
          return;
        }
      }

      setTeamMembers((prev) => prev.filter((m) => m.id !== id));
      await appendAuditLog(
        'ADMIN_ACCESS_REVOKED',
        `adminAccess/${accessId}`,
        `Revoked admin login access for ${target.email}`,
        'security'
      );
    },
    [activeRole, teamMembers, appendAuditLog, adminSessionMode, firebaseUser]
  );

  const toggleTeamMemberMfa = useCallback(
    async (id: string) => {
      if (!hasPermission(activeRole, 'manage_rbac')) return;
      const target = teamMembers.find((m) => m.id === id);
      if (!target) return;
      const next = !target.mfaEnabled;
      setTeamMembers((prev) =>
        prev.map((m) => (m.id === id ? { ...m, mfaEnabled: next } : m))
      );
      await appendAuditLog(
        'TEAM_MFA_TOGGLED',
        `teamMembers/${id}`,
        `MFA enforcement for ${target.email} set to ${next ? 'Enabled' : 'Disabled'}`,
        'security'
      );
      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await updateDoc(doc(db, 'teamMembers', id), { mfaEnabled: next });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `teamMembers/${id}`, false);
        }
      }
    },
    [activeRole, teamMembers, appendAuditLog, adminSessionMode, firebaseUser]
  );

  const createEncryptedBackup = useCallback(
    async (label: string, passphrase: string) => {
      const bundle = JSON.stringify({
        exportedAt: new Date().toISOString(),
        siteConfig,
        services,
        faqs,
        blogPosts,
        packageCategories,
        packages,
        packageEnquiries,
        appointments,
        inquiries,
        subscribers,
        teamMembers,
        activityLogs,
      });

      const { computeSha256Hex, encryptRecord } = await import('../utils/crypto');
      const encryptedBlob = await encryptRecord(
        bundle,
        passphrase || 'tiyaso-default-vault-key'
      );
      const checksumSha256 = await computeSha256Hex(encryptedBlob);
      const recordCount =
        services.length +
        faqs.length +
        blogPosts.length +
        packageCategories.length +
        packages.length +
        packageEnquiries.length +
        appointments.length +
        inquiries.length +
        subscribers.length +
        teamMembers.length;

      const backup: CloudBackup = {
        id: `bkp-${Date.now()}`,
        label: label.trim() || 'On-Demand Encrypted Snapshot',
        createdBy: activeActorEmail,
        recordCount,
        sizeBytes: new Blob([encryptedBlob]).size,
        encryption: 'AES-256-GCM',
        checksumSha256,
        region: 'Multi-Region (asia-south1 + europe-west1)',
        createdAt: new Date().toISOString(),
        encryptedBlob,
      };

      setCloudBackups((prev) => [backup, ...prev]);
      await appendAuditLog(
        'CLOUD_BACKUP_CREATED',
        `cloudBackups/${backup.id}`,
        `Created AES-256-GCM snapshot (${recordCount} records, SHA-256 ${checksumSha256.slice(0, 12)}…)`,
        'security'
      );

      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        const { encryptedBlob: _omit, ...metadataOnly } = backup;
        try {
          await setDoc(doc(db, 'cloudBackups', backup.id), metadataOnly);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `cloudBackups/${backup.id}`, false);
        }
      }

      return backup;
    },
    [
      siteConfig,
      services,
      faqs,
      blogPosts,
      packageCategories,
      packages,
      packageEnquiries,
      appointments,
      inquiries,
      subscribers,
      teamMembers,
      activityLogs,
      activeActorEmail,
      appendAuditLog,
      adminSessionMode,
      firebaseUser,
    ]
  );

  // =========================================================================
  // PACKAGE, CATEGORY & PACKAGE ENQUIRY PERSISTENT CRUD
  // =========================================================================
  const savePackage: AdvisoryContextValue['savePackage'] = useCallback(
    async (pkg) => {
      const now = new Date().toISOString();
      const exists = packages.some((p) => p.id === pkg.id);
      const normalized: AdvisoryPackage = {
        ...pkg,
        id: pkg.id.trim() || `pkg-${pkg.categoryId}-${Date.now()}`,
        name: pkg.name.trim(),
        slug: (pkg.slug.trim() || slugify(pkg.name) || `pkg-${Date.now()}`).slice(0, 140),
        subtitle: pkg.subtitle.trim(),
        shortDescription: pkg.shortDescription.trim(),
        fullDescription: pkg.fullDescription.trim(),
        price:
          pkg.pricingType === 'contact' || pkg.price === null || !Number.isFinite(pkg.price)
            ? null
            : pkg.price,
        previousPrice:
          pkg.pricingType === 'contact' ||
          pkg.previousPrice === null ||
          !Number.isFinite(pkg.previousPrice)
            ? null
            : pkg.previousPrice,
        currency: (pkg.currency || 'INR').trim().toUpperCase().slice(0, 10),
        discountLabel: pkg.discountLabel.trim().slice(0, 40),
        duration: pkg.duration.trim().slice(0, 80),
        features: pkg.features.slice(0, 100).map((f, idx) => ({
          id: f.id || `${pkg.id}-f${idx + 1}`,
          text: f.text.trim().slice(0, 220),
          description: (f.description || '').trim().slice(0, 320),
          highlighted: Boolean(f.highlighted),
        })),
        additionalBenefits: pkg.additionalBenefits
          .map((b) => b.trim())
          .filter(Boolean)
          .slice(0, 30),
        badgeText: pkg.badgeText.trim().slice(0, 40),
        ctaText: pkg.ctaText.trim().slice(0, 60) || 'Get This Package',
        ctaCustomUrl: pkg.ctaCustomUrl.trim().slice(0, 300),
        termsAndConditions: pkg.termsAndConditions.trim().slice(0, 3000),
        seoTitle: pkg.seoTitle.trim().slice(0, 160),
        seoDescription: pkg.seoDescription.trim().slice(0, 320),
        canonicalUrl: pkg.canonicalUrl.trim().slice(0, 300) || '/packages',
        ogTitle: pkg.ogTitle.trim().slice(0, 160),
        ogDescription: pkg.ogDescription.trim().slice(0, 320),
        createdAt: exists ? pkg.createdAt : now,
        updatedAt: now,
      };

      assertFirebaseCloudWriteSession('save package changes');
      try {
        await setDoc(doc(db, 'packages', normalized.id), normalized);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `packages/${normalized.id}`, false);
        throw new Error(formatAdminFirestoreWriteError(err, 'package'));
      }

      removeDeletedEntityId('packages', normalized.id);
      setPackages((prev) => {
        const filtered = prev.filter((p) => p.id !== normalized.id);
        return [...filtered, normalized].sort((a, b) => a.displayOrder - b.displayOrder);
      });
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.packagesBundle);

      await appendAuditLog(
        exists ? 'PACKAGE_UPDATED' : 'PACKAGE_CREATED',
        `packages/${normalized.id}`,
        `${exists ? 'Updated' : 'Created'} package "${normalized.name}" (${normalized.categoryId})`
      );

      return normalized;
    },
    [packages, assertFirebaseCloudWriteSession, appendAuditLog]
  );

  const deletePackage = useCallback(
    async (id: string) => {
      assertFirebaseCloudWriteSession('delete packages');
      const target = packages.find((p) => p.id === id);
      try {
        await deleteDoc(doc(db, 'packages', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `packages/${id}`, false);
        throw new Error(formatAdminFirestoreWriteError(err, 'package deletion'));
      }
      recordDeletedEntityId('packages', id);
      setPackages((prev) => prev.filter((p) => p.id !== id));
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.packagesBundle);
      await appendAuditLog(
        'PACKAGE_DELETED',
        `packages/${id}`,
        `Deleted package "${target?.name ?? id}"`,
        'warning'
      );
    },
    [packages, assertFirebaseCloudWriteSession, appendAuditLog]
  );

  const duplicatePackage = useCallback(
    async (id: string): Promise<AdvisoryPackage | null> => {
      const source = packages.find((p) => p.id === id);
      if (!source) return null;
      const copy = duplicatePackageDraft(
        source,
        packages,
        `pkg-${source.categoryId}-${Date.now()}`
      );
      return savePackage(copy);
    },
    [packages, savePackage]
  );

  const togglePackagePublish = useCallback(
    async (id: string) => {
      const target = packages.find((p) => p.id === id);
      if (!target) return;
      await savePackage({ ...target, isPublished: !target.isPublished });
    },
    [packages, savePackage]
  );

  const togglePackageActive = useCallback(
    async (id: string) => {
      const target = packages.find((p) => p.id === id);
      if (!target) return;
      await savePackage({ ...target, isActive: !target.isActive });
    },
    [packages, savePackage]
  );

  const togglePackageFeatured = useCallback(
    async (id: string) => {
      const target = packages.find((p) => p.id === id);
      if (!target) return;
      await savePackage({ ...target, isFeatured: !target.isFeatured });
    },
    [packages, savePackage]
  );

  const syncPackagesCatalogToCloud = useCallback(async () => {
    if (adminSessionMode !== 'firebase' || !firebaseUser?.emailVerified) {
      throw new Error(
        'Sign in with your verified Google Admin account to sync packages to Cloud Firestore.'
      );
    }
    try {
      const existingSnap = await getDocs(collection(db, 'packages'));
      const activeIds = new Set(packages.map((p) => p.id));
      const staleDeletes = existingSnap.docs
        .filter((d) => !activeIds.has(d.id))
        .map((d) => deleteDoc(doc(db, 'packages', d.id)));
      await Promise.all([
        ...staleDeletes,
        ...packageCategories.map((c) => setDoc(doc(db, 'packageCategories', c.id), c)),
        ...packages.map((p) => setDoc(doc(db, 'packages', p.id), p)),
      ]);
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.packagesBundle);
      await appendAuditLog(
        'PACKAGES_CLOUD_SYNCED',
        'packages',
        `Synchronized ${packageCategories.length} categories and ${packages.length} packages to Cloud Firestore (removed ${staleDeletes.length} stale packages)`
      );
      return { categories: packageCategories.length, packages: packages.length };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'packages', false);
      throw new Error(
        'Failed to synchronize packages to Cloud Firestore. Please verify admin permissions.'
      );
    }
  }, [adminSessionMode, firebaseUser, packageCategories, packages, appendAuditLog]);

  const reorderPackage = useCallback(
    async (id: string, direction: 'up' | 'down') => {
      const target = packages.find((p) => p.id === id);
      if (!target) return;
      const siblings = packages
        .filter((p) => p.categoryId === target.categoryId)
        .sort((a, b) => a.displayOrder - b.displayOrder);
      const idx = siblings.findIndex((p) => p.id === id);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || swapIdx < 0 || swapIdx >= siblings.length) return;

      const current = siblings[idx];
      const neighbor = siblings[swapIdx];
      const now = new Date().toISOString();

      const updatedCurrent: AdvisoryPackage = {
        ...current,
        displayOrder: neighbor.displayOrder === current.displayOrder
          ? Math.max(1, swapIdx + 1)
          : neighbor.displayOrder,
        updatedAt: now,
      };
      const updatedNeighbor: AdvisoryPackage = {
        ...neighbor,
        displayOrder: current.displayOrder === neighbor.displayOrder
          ? Math.max(1, idx + 1)
          : current.displayOrder,
        updatedAt: now,
      };

      assertFirebaseCloudWriteSession('reorder packages');
      try {
        await Promise.all([
          setDoc(doc(db, 'packages', updatedCurrent.id), updatedCurrent),
          setDoc(doc(db, 'packages', updatedNeighbor.id), updatedNeighbor),
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `packages/${id}`, false);
        throw new Error(formatAdminFirestoreWriteError(err, 'package display order'));
      }

      setPackages((prev) =>
        prev
          .map((p) =>
            p.id === updatedCurrent.id
              ? updatedCurrent
              : p.id === updatedNeighbor.id
                ? updatedNeighbor
                : p
          )
          .sort((a, b) => a.displayOrder - b.displayOrder)
      );
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.packagesBundle);
      await appendAuditLog(
        'PACKAGE_REORDERED',
        `packages/${id}`,
        `Moved "${current.name}" ${direction} within ${current.categoryId}`
      );
    },
    [packages, assertFirebaseCloudWriteSession, appendAuditLog]
  );

  const savePackageCategory: AdvisoryContextValue['savePackageCategory'] = useCallback(
    async (cat) => {
      assertFirebaseCloudWriteSession('update package category details');
      const updated: PackageCategory = {
        ...cat,
        name: cat.name.trim().slice(0, 80),
        displayTitle: cat.displayTitle.trim().slice(0, 120),
        subtitle: cat.subtitle.trim().slice(0, 180),
        description: cat.description.trim().slice(0, 800),
        image: cat.image.trim().slice(0, 500),
        updatedAt: new Date().toISOString(),
      };

      try {
        await setDoc(doc(db, 'packageCategories', updated.id), updated);
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.WRITE,
          `packageCategories/${updated.id}`,
          false
        );
        throw new Error(formatAdminFirestoreWriteError(err, 'package category'));
      }

      setPackageCategories((prev) =>
        prev
          .map((c) => (c.id === updated.id ? updated : c))
          .sort((a, b) => a.displayOrder - b.displayOrder)
      );
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.packagesBundle);
      await appendAuditLog(
        'PACKAGE_CATEGORY_UPDATED',
        `packageCategories/${updated.id}`,
        `Updated category "${updated.displayTitle}"`
      );
      return updated;
    },
    [assertFirebaseCloudWriteSession, appendAuditLog]
  );

  const submitPackageEnquiry: AdvisoryContextValue['submitPackageEnquiry'] = useCallback(
    async (input) => {
      const now = new Date().toISOString();
      const id = `pkgenq-${Date.now()}`;
      const referenceCode = generateReferenceCode('TSP');

      const enquiry: PackageEnquiry = {
        id,
        referenceCode,
        fullName: input.fullName.trim().slice(0, 120),
        phone: input.phone.trim().slice(0, 24),
        email: input.email.trim().slice(0, 160),
        city: input.city.trim().slice(0, 80),
        categoryId: input.categoryId,
        categoryName: input.categoryName.trim().slice(0, 80),
        packageId: input.packageId,
        packageName: input.packageName.trim().slice(0, 120),
        packagePriceLabel: input.packagePriceLabel.trim().slice(0, 80),
        message: input.message.trim().slice(0, 2000),
        status: 'New',
        createdAt: now,
        updatedAt: now,
      };

      const notification: EmailNotification = {
        id: `notif-${Date.now() + 3}`,
        recipientEmail: enquiry.email,
        subject: `Package Enquiry Received (${referenceCode}): ${enquiry.packageName}`,
        template: 'package_enquiry_acknowledgement',
        preview: `Dear ${enquiry.fullName}, we have received your enquiry for ${enquiry.packageName} (${enquiry.categoryName}). Our specialist advisor will contact you shortly.`,
        deliveryStatus: 'dispatched',
        createdAt: now,
      };

      // Persist to Firestore before confirming success — never show false success on DB failure
      try {
        await setDoc(doc(db, 'packageEnquiries', enquiry.id), enquiry);
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `packageEnquiries/${enquiry.id}`,
          false
        );
        throw new Error(
          'We could not save your enquiry right now. Please check your connection and try again, or contact us via WhatsApp or phone.'
        );
      }

      // Secondary email notification log (non-blocking if primary enquiry saved)
      try {
        await setDoc(doc(db, 'emailNotifications', notification.id), notification);
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `emailNotifications/${notification.id}`,
          false
        );
      }

      setPackageEnquiries((prev) => [enquiry, ...prev]);
      setEmailNotifications((prev) => [notification, ...prev]);

      const sheetsUrl = resolveGoogleSheetsWebhookUrl(siteConfig.googleSheetsWebhookUrl);
      void sendLeadToGoogleSheets(sheetsUrl, buildPackageEnquirySheetPayload(enquiry));
      dispatchServerLeadEmail({
        template: 'package_enquiry_acknowledgement',
        referenceCode: enquiry.referenceCode,
        clientName: enquiry.fullName,
        clientEmail: enquiry.email,
        phone: enquiry.phone,
        vertical: enquiry.categoryName,
        subject: `Package Enquiry: ${enquiry.packageName}`,
        summary: `City: ${enquiry.city}\nPackage: ${enquiry.packageName} (${enquiry.packagePriceLabel})\nRequirement: ${enquiry.message}`,
      });
      pushDataLayerEvent('generate_lead', {
        lead_type: 'package_enquiry',
        vertical: enquiry.categoryId,
        package_name: enquiry.packageName,
        reference_code: enquiry.referenceCode,
      });

      return { enquiry, notification };
    },
    [siteConfig.googleSheetsWebhookUrl]
  );

  const updatePackageEnquiryStatus = useCallback(
    async (id: string, status: PackageEnquiryStatus) => {
      assertFirebaseCloudWriteSession('update package enquiry status');
      const updatedAt = new Date().toISOString();
      try {
        await updateDoc(doc(db, 'packageEnquiries', id), { status, updatedAt });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `packageEnquiries/${id}`,
          false
        );
        throw new Error(formatAdminFirestoreWriteError(err, 'package enquiry status'));
      }
      setPackageEnquiries((prev) =>
        prev.map((e) => (e.id === id ? { ...e, status, updatedAt } : e))
      );
      await appendAuditLog(
        'PACKAGE_ENQUIRY_STATUS_CHANGED',
        `packageEnquiries/${id}`,
        `Marked package enquiry ${id} as ${status}`
      );
    },
    [assertFirebaseCloudWriteSession, appendAuditLog]
  );

  const deletePackageEnquiry = useCallback(
    async (id: string) => {
      if (adminSessionMode === 'none') {
        throw new Error('Sign in to the Admin Console to delete a package enquiry.');
      }
      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await deleteDoc(doc(db, 'packageEnquiries', id));
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.DELETE,
            `packageEnquiries/${id}`,
            false
          );
          throw new Error(formatAdminFirestoreWriteError(err, 'package enquiry deletion'));
        }
      }
      setPackageEnquiries((prev) => prev.filter((e) => e.id !== id));
      await appendAuditLog(
        'PACKAGE_ENQUIRY_DELETED',
        `packageEnquiries/${id}`,
        `Deleted package enquiry ${id}`,
        'warning'
      );
    },
    [adminSessionMode, firebaseUser, appendAuditLog]
  );

  const saveTestimonial: AdvisoryContextValue['saveTestimonial'] = useCallback(
    async (input) => {
      assertFirebaseCloudWriteSession('save client testimonials');
      const now = new Date().toISOString();
      const existing = input.id
        ? testimonials.find((t) => t.id === input.id)
        : undefined;
      const maxOrder = testimonials.reduce(
        (max, item) => Math.max(max, item.order ?? 0),
        0
      );
      const id =
        existing?.id ||
        (input.id && /^[a-zA-Z0-9_-]+$/.test(input.id)
          ? input.id
          : `test-${input.vertical.split('-')[0]}-${Date.now()}`);

      const normalized = normalizeTestimonialRecord(
        {
          ...input,
          id,
          order: input.order ?? existing?.order ?? maxOrder + 1,
          active: input.active ?? existing?.active ?? true,
          createdAt: existing?.createdAt ?? input.createdAt ?? now,
          updatedAt: now,
        },
        maxOrder + 1,
        now
      );

      try {
        await setDoc(doc(db, 'testimonials', normalized.id), normalized);
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.WRITE,
          `testimonials/${normalized.id}`,
          false
        );
        throw new Error(formatAdminFirestoreWriteError(err, 'client testimonial'));
      }

      setTestimonials((prev) => {
        const filtered = prev.filter((t) => t.id !== normalized.id);
        return [...filtered, normalized].sort(
          (a, b) => (a.order ?? 999) - (b.order ?? 999)
        );
      });
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.testimonials);

      await appendAuditLog(
        existing ? 'TESTIMONIAL_UPDATED' : 'TESTIMONIAL_CREATED',
        `testimonials/${normalized.id}`,
        `${existing ? 'Updated' : 'Created'} client testimonial for "${normalized.name}" (${normalized.organization})`
      );

      return normalized;
    },
    [testimonials, assertFirebaseCloudWriteSession, appendAuditLog]
  );

  const deleteTestimonial = useCallback(
    async (id: string) => {
      if (adminSessionMode === 'none') {
        throw new Error('Sign in to the Admin Console to delete a client testimonial.');
      }
      const target = testimonials.find((t) => t.id === id);
      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await deleteDoc(doc(db, 'testimonials', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `testimonials/${id}`, false);
          throw new Error(formatAdminFirestoreWriteError(err, 'testimonial deletion'));
        }
      }
      recordDeletedEntityId('testimonials', id);
      setTestimonials((prev) => prev.filter((t) => t.id !== id));
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.testimonials);
      await appendAuditLog(
        'TESTIMONIAL_DELETED',
        `testimonials/${id}`,
        `Deleted client testimonial for "${target?.name ?? id}"`,
        'warning'
      );
    },
    [testimonials, adminSessionMode, firebaseUser, appendAuditLog]
  );

  const toggleTestimonialActive = useCallback(
    async (id: string) => {
      const target = testimonials.find((t) => t.id === id);
      if (!target) return;
      await saveTestimonial({
        ...target,
        active: !(target.active ?? true),
      });
    },
    [testimonials, saveTestimonial]
  );

  const reorderTestimonial = useCallback(
    async (id: string, direction: 'up' | 'down') => {
      assertFirebaseCloudWriteSession('reorder client testimonials');
      const sorted = [...testimonials].sort(
        (a, b) => (a.order ?? 999) - (b.order ?? 999)
      );
      const idx = sorted.findIndex((t) => t.id === id);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (idx < 0 || swapIdx < 0 || swapIdx >= sorted.length) return;

      const current = sorted[idx];
      const neighbor = sorted[swapIdx];
      const now = new Date().toISOString();

      const updatedCurrent: Testimonial = normalizeTestimonialRecord(
        {
          ...current,
          order:
            (neighbor.order ?? swapIdx + 1) === (current.order ?? idx + 1)
              ? swapIdx + 1
              : (neighbor.order ?? swapIdx + 1),
          updatedAt: now,
        },
        swapIdx + 1,
        now
      );
      const updatedNeighbor: Testimonial = normalizeTestimonialRecord(
        {
          ...neighbor,
          order:
            (current.order ?? idx + 1) === (neighbor.order ?? swapIdx + 1)
              ? idx + 1
              : (current.order ?? idx + 1),
          updatedAt: now,
        },
        idx + 1,
        now
      );

      try {
        await Promise.all([
          setDoc(doc(db, 'testimonials', updatedCurrent.id), updatedCurrent),
          setDoc(doc(db, 'testimonials', updatedNeighbor.id), updatedNeighbor),
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `testimonials/${id}`, false);
        throw new Error(formatAdminFirestoreWriteError(err, 'testimonial display order'));
      }

      setTestimonials((prev) =>
        prev
          .map((t) =>
            t.id === updatedCurrent.id
              ? updatedCurrent
              : t.id === updatedNeighbor.id
                ? updatedNeighbor
                : t
          )
          .sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
      );
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.testimonials);

      await appendAuditLog(
        'TESTIMONIAL_REORDERED',
        `testimonials/${id}`,
        `Moved testimonial "${current.name}" ${direction}`
      );
    },
    [testimonials, adminSessionMode, firebaseUser, appendAuditLog]
  );

  const syncTestimonialsToCloud = useCallback(async () => {
    if (adminSessionMode !== 'firebase' || !firebaseUser?.emailVerified) {
      throw new Error(
        'Sign in with your verified Google Admin account to sync testimonials to Cloud Firestore.'
      );
    }
    const now = new Date().toISOString();
    try {
      const normalizedList = testimonials.map((item, idx) =>
        normalizeTestimonialRecord(item, idx + 1, now)
      );
      await Promise.all(
        normalizedList.map((item) =>
          setDoc(doc(db, 'testimonials', item.id), item)
        )
      );
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.testimonials);
      await appendAuditLog(
        'TESTIMONIALS_CLOUD_SYNCED',
        'testimonials',
        `Synchronized ${normalizedList.length} client testimonials to Cloud Firestore`
      );
      return normalizedList.length;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'testimonials', false);
      throw new Error(
        'Failed to synchronize testimonials to Cloud Firestore. Please verify admin permissions.'
      );
    }
  }, [adminSessionMode, firebaseUser, testimonials, appendAuditLog]);

  // Digital Shop Cart & Public Checkout
  const addToShopCart = useCallback((productId: string, quantity = 1) => {
    setShopCart((prev) => addItemToCart(prev, productId, quantity));
  }, []);

  const updateShopCartQuantity = useCallback(
    (productId: string, quantity: number) => {
      setShopCart((prev) => setCartItemQuantity(prev, productId, quantity));
    },
    []
  );

  const removeFromShopCart = useCallback((productId: string) => {
    setShopCart((prev) => removeItemFromCart(prev, productId));
  }, []);

  const clearShopCart = useCallback(() => {
    setShopCart([]);
  }, []);

  const submitDigitalOrder = useCallback(
    async (input: {
      customerName: string;
      customerEmail: string;
      customerPhone: string;
      organization?: string;
      city?: string;
      paymentMethod: DigitalPaymentMethod;
      paymentReference?: string;
      notes?: string;
    }) => {
      const totals = computeCartTotals(shopCart, digitalProducts);
      if (totals.lines.length === 0) {
        throw new Error('Your cart is empty. Please add a digital product first.');
      }
      const now = new Date().toISOString();
      const orderId = `ord-${Date.now()}`;
      const referenceCode = generateReferenceCode('TSO');
      const order: DigitalOrder = sanitizeDigitalOrderPayload(
        {
          id: orderId,
          referenceCode,
          customerName: input.customerName.trim(),
          customerEmail: input.customerEmail.trim().toLowerCase(),
          customerPhone: input.customerPhone.trim(),
          organization: (input.organization || '').trim(),
          city: (input.city || '').trim(),
          items: totals.lines.map((line) => ({
            productId: line.product.id,
            title: line.product.title,
            category: line.product.category,
            fileFormat: line.product.fileFormat,
            unitPrice: line.product.price,
            quantity: line.quantity,
            lineTotal: line.lineTotal,
            ...(line.product.downloadUrl ? { downloadUrl: line.product.downloadUrl } : {}),
          })),
          subtotal: totals.subtotal,
          discountAmount: 0,
          totalAmount: totals.totalAmount,
          currency: 'INR',
          paymentMethod: input.paymentMethod,
          paymentReference: (input.paymentReference || '').trim(),
          notes: (input.notes || '').trim(),
          status: 'Pending Payment',
          createdAt: now,
          updatedAt: now,
        },
        now
      );

      const notification: EmailNotification = {
        id: `mail-${Date.now()}`,
        recipientEmail: order.customerEmail,
        subject: `TiyaSo Digital Order Confirmed (${order.referenceCode})`,
        template: 'digital_order_confirmation',
        preview: `Dear ${order.customerName}, your digital store order (${order.referenceCode}) for ${order.items.length} item(s) totalling ₹${order.totalAmount.toLocaleString('en-IN')} has been recorded.`,
        deliveryStatus: 'dispatched',
        createdAt: now,
      };

      setDigitalOrders((prev) => [order, ...prev]);
      setRecentCustomerOrders((prev) => [order, ...prev].slice(0, 10));
      setEmailNotifications((prev) => [notification, ...prev]);
      setShopCart([]);

      try {
        await setDoc(doc(db, 'digitalOrders', order.id), order);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `digitalOrders/${order.id}`, false);
      }
      try {
        await setDoc(doc(db, 'emailNotifications', notification.id), notification);
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `emailNotifications/${notification.id}`,
          false
        );
      }

      pushDataLayerEvent('digital_shop_order_placed', {
        order_ref: order.referenceCode,
        item_count: totals.itemCount,
        total_amount: order.totalAmount,
        payment_method: order.paymentMethod,
      });

      return { order, notification };
    },
    [shopCart, digitalProducts]
  );

  const saveDigitalProduct = useCallback(
    async (product: DigitalProduct): Promise<DigitalProduct> => {
      if (adminSessionMode !== 'firebase' || !firebaseUser?.emailVerified) {
        throw new Error(
          'Sign in with your verified Google Admin account to save digital shop products to Cloud Firestore.'
        );
      }
      const now = new Date().toISOString();
      const exists = digitalProducts.some((p) => p.id === product.id);
      const normalized = sanitizeDigitalProductPayload(
        {
          ...product,
          id: product.id || `prod-${Date.now()}`,
          createdAt: exists ? product.createdAt || now : now,
          updatedAt: now,
        },
        now
      );

      try {
        await setDoc(doc(db, 'digitalProducts', normalized.id), normalized);
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.WRITE,
          `digitalProducts/${normalized.id}`,
          false
        );
        throw new Error(formatAdminFirestoreWriteError(err, 'digital product'));
      }

      setDigitalProducts((prev) => {
        const next = exists
          ? prev.map((p) => (p.id === normalized.id ? normalized : p))
          : [...prev, normalized];
        return next.sort((a, b) => a.displayOrder - b.displayOrder);
      });
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.digitalProducts);

      await appendAuditLog(
        exists ? 'DIGITAL_PRODUCT_UPDATED' : 'DIGITAL_PRODUCT_CREATED',
        `digitalProducts/${normalized.id}`,
        `${exists ? 'Updated' : 'Created'} digital product "${normalized.title}" (₹${normalized.price})`
      );
      return normalized;
    },
    [adminSessionMode, firebaseUser, digitalProducts, appendAuditLog]
  );

  const deleteDigitalProduct = useCallback(
    async (id: string) => {
      if (adminSessionMode === 'none') {
        throw new Error('Sign in to the Admin Console to delete digital products.');
      }
      const target = digitalProducts.find((p) => p.id === id);
      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await deleteDoc(doc(db, 'digitalProducts', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `digitalProducts/${id}`, false);
          throw new Error(formatAdminFirestoreWriteError(err, 'digital product deletion'));
        }
      }
      recordDeletedEntityId('digitalProducts', id);
      setDigitalProducts((prev) => prev.filter((p) => p.id !== id));
      setShopCart((prev) => prev.filter((c) => c.productId !== id));
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.digitalProducts);
      await appendAuditLog(
        'DIGITAL_PRODUCT_DELETED',
        `digitalProducts/${id}`,
        `Deleted digital product "${target?.title || id}"`,
        'warning'
      );
    },
    [adminSessionMode, firebaseUser, digitalProducts, appendAuditLog]
  );

  const toggleDigitalProductPublish = useCallback(
    async (id: string) => {
      const target = digitalProducts.find((p) => p.id === id);
      if (!target) return;
      await saveDigitalProduct({
        ...target,
        isPublished: !target.isPublished,
      });
    },
    [digitalProducts, saveDigitalProduct]
  );

  const syncDigitalProductsToCloud = useCallback(async () => {
    if (adminSessionMode !== 'firebase' || !firebaseUser?.emailVerified) {
      throw new Error(
        'Sign in with your verified Google Admin account to sync digital products to Cloud Firestore.'
      );
    }
    const now = new Date().toISOString();
    const list = digitalProducts
      .filter((p) => !LEGACY_DEMO_DIGITAL_PRODUCT_IDS.has(p.id))
      .map((p, idx) =>
        sanitizeDigitalProductPayload(
          { ...p, displayOrder: p.displayOrder || idx + 1 },
          now
        )
      );
    if (list.length === 0) {
      return 0;
    }
    try {
      await Promise.all(
        list.map((p) => setDoc(doc(db, 'digitalProducts', p.id), p))
      );
      setDigitalProducts(list);
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.digitalProducts);
      await appendAuditLog(
        'DIGITAL_SHOP_CLOUD_SYNCED',
        'digitalProducts',
        `Synchronized ${list.length} digital shop products to Cloud Firestore`
      );
      return list.length;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'digitalProducts', false);
      throw new Error(formatAdminFirestoreWriteError(err, 'digital shop catalog'));
    }
  }, [adminSessionMode, firebaseUser, digitalProducts, appendAuditLog]);

  const updateDigitalOrderStatus = useCallback(
    async (id: string, status: DigitalOrderStatus, notes?: string) => {
      if (adminSessionMode !== 'firebase' || !firebaseUser?.emailVerified) {
        throw new Error(
          'Sign in with your verified Google Admin account to update digital order status.'
        );
      }
      const target = digitalOrders.find((o) => o.id === id);
      if (!target) return;
      const now = new Date().toISOString();
      const updatedNotes =
        typeof notes === 'string' ? notes.trim().slice(0, 1500) : target.notes;
      try {
        await updateDoc(doc(db, 'digitalOrders', id), {
          status,
          notes: updatedNotes,
          updatedAt: now,
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `digitalOrders/${id}`, false);
        throw new Error(formatAdminFirestoreWriteError(err, 'digital order status'));
      }
      setDigitalOrders((prev) =>
        prev.map((o) =>
          o.id === id ? { ...o, status, notes: updatedNotes, updatedAt: now } : o
        )
      );
      await appendAuditLog(
        'DIGITAL_ORDER_STATUS_UPDATED',
        `digitalOrders/${id}`,
        `Updated order ${target.referenceCode} status to ${status}`
      );
    },
    [adminSessionMode, firebaseUser, digitalOrders, appendAuditLog]
  );

  const deleteDigitalOrder = useCallback(
    async (id: string) => {
      if (adminSessionMode === 'none') {
        throw new Error('Sign in to the Admin Console to delete digital orders.');
      }
      const target = digitalOrders.find((o) => o.id === id);
      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await deleteDoc(doc(db, 'digitalOrders', id));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `digitalOrders/${id}`, false);
          throw new Error(formatAdminFirestoreWriteError(err, 'digital order deletion'));
        }
      }
      recordDeletedEntityId('digitalOrders', id);
      setDigitalOrders((prev) => prev.filter((o) => o.id !== id));
      setRecentCustomerOrders((prev) => prev.filter((o) => o.id !== id));
      await appendAuditLog(
        'DIGITAL_ORDER_DELETED',
        `digitalOrders/${id}`,
        `Deleted digital order ${target?.referenceCode || id}`,
        'warning'
      );
    },
    [adminSessionMode, firebaseUser, digitalOrders, appendAuditLog]
  );

  const markCustomerOrderVerified: AdvisoryContextValue['markCustomerOrderVerified'] =
    useCallback(
      async (orderId, details) => {
        const now = new Date().toISOString();
        const nextStatus: DigitalOrderStatus = details.status || 'Payment Verified';
        const nextPaymentRef = (details.paymentReference || '').trim().slice(0, 120);

        let updatedOrder: DigitalOrder | null = null;
        const applyUpdate = (list: DigitalOrder[]) =>
          list.map((o) => {
            if (o.id !== orderId) return o;
            const next: DigitalOrder = {
              ...o,
              status: nextStatus,
              paymentReference: nextPaymentRef || o.paymentReference,
              updatedAt: now,
            };
            updatedOrder = next;
            return next;
          });

        setRecentCustomerOrders((prev) => applyUpdate(prev));
        setDigitalOrders((prev) => applyUpdate(prev));

        if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
          try {
            await updateDoc(doc(db, 'digitalOrders', orderId), {
              status: nextStatus,
              paymentReference: nextPaymentRef,
              updatedAt: now,
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, `digitalOrders/${orderId}`, false);
          }
        }

        const resolved: DigitalOrder | null =
          updatedOrder ??
          recentCustomerOrders.find((o) => o.id === orderId) ??
          digitalOrders.find((o) => o.id === orderId) ??
          null;

        if (resolved && details.emailSent) {
          const notif: EmailNotification = {
            id: `mail-dl-${Date.now()}`,
            recipientEmail: resolved.customerEmail,
            subject: `Digital Downloads Delivered (${resolved.referenceCode})`,
            template: 'digital_order_confirmation',
            preview: `Download links for order ${resolved.referenceCode} were emailed to ${resolved.customerEmail}.`,
            deliveryStatus: 'dispatched',
            createdAt: now,
          };
          setEmailNotifications((prev) => [notif, ...prev]);
        }

        return resolved
          ? {
              ...resolved,
              status: nextStatus,
              paymentReference: nextPaymentRef || resolved.paymentReference,
              updatedAt: now,
            }
          : null;
      },
      [adminSessionMode, firebaseUser, recentCustomerOrders, digitalOrders]
    );

  const sendDigitalOrderDownloadEmail: AdvisoryContextValue['sendDigitalOrderDownloadEmail'] =
    useCallback(
      async (order) => {
        const authHeader = await resolveAdminAuthHeader();
        if (!authHeader) {
          throw new Error('Sign in to the Admin Console to send download emails.');
        }

        const itemsWithUrls = order.items.map((item) => {
          const prod = digitalProducts.find((p) => p.id === item.productId);
          return {
            title: item.title,
            fileFormat: item.fileFormat,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            downloadUrl: prod?.downloadUrl || item.downloadUrl || '',
          };
        });

        const resp = await fetch('/api/admin/orders/send-download-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: authHeader,
          },
          body: JSON.stringify({
            orderId: order.id,
            orderDetails: {
              referenceCode: order.referenceCode,
              customerName: order.customerName,
              customerEmail: order.customerEmail,
              totalAmount: order.totalAmount,
              paymentMethod: order.paymentMethod,
              paymentReference: order.paymentReference || '',
              items: itemsWithUrls,
            },
          }),
        });

        const data = await parseAdminApiJson<{
          ok?: boolean;
          emailSent?: boolean;
          message?: string;
          error?: string;
        }>(resp);

        if (!resp.ok || !data.ok) {
          throw new Error(data.error || 'Unable to send download email right now.');
        }

        if (data.emailSent) {
          const now = new Date().toISOString();
          const notif: EmailNotification = {
            id: `mail-dl-admin-${Date.now()}`,
            recipientEmail: order.customerEmail,
            subject: `Digital Downloads Emailed (${order.referenceCode})`,
            template: 'digital_order_confirmation',
            preview: `Admin sent download links for order ${order.referenceCode} to ${order.customerEmail}.`,
            deliveryStatus: 'dispatched',
            createdAt: now,
          };
          setEmailNotifications((prev) => [notif, ...prev]);

          if (order.status === 'Pending Payment' || order.status === 'Payment Verified') {
            await markCustomerOrderVerified(order.id, {
              paymentReference: order.paymentReference,
              status: 'Delivered',
              emailSent: false,
            });
          }
        }

        return {
          ok: true,
          emailSent: Boolean(data.emailSent),
          message:
            data.message ||
            (data.emailSent
              ? `Download email sent to ${order.customerEmail}.`
              : 'Email provider is not configured yet.'),
        };
      },
      [resolveAdminAuthHeader, digitalProducts, parseAdminApiJson, markCustomerOrderVerified]
    );

  const savePaymentGateway: AdvisoryContextValue['savePaymentGateway'] = useCallback(
    async (gateway) => {
      const now = new Date().toISOString();
      const normalized = sanitizePaymentGatewayPayload(
        { ...gateway, updatedAt: now },
        now
      );
      if (!normalized) {
        throw new Error('Invalid payment gateway configuration.');
      }

      let nextList = paymentGateways.map((g) =>
        g.id === normalized.id ? normalized : g
      );
      if (!nextList.some((g) => g.id === normalized.id)) {
        nextList.push(normalized);
      }
      if (normalized.isDefault && normalized.enabled) {
        nextList = setDefaultPaymentGateway(nextList, normalized.id);
      } else if (!normalized.enabled && normalized.isDefault) {
        const cleaned = nextList.map((g) =>
          g.id === normalized.id ? { ...g, isDefault: false } : g
        );
        const fallback = cleaned.find((g) => g.enabled);
        nextList = fallback
          ? setDefaultPaymentGateway(cleaned, fallback.id)
          : cleaned;
      }
      nextList = nextList.sort((a, b) => a.displayOrder - b.displayOrder);

      let syncedToCloud = false;
      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await Promise.all(
            nextList.map((item) =>
              setDoc(doc(db, 'paymentGateways', item.id), item)
            )
          );
          syncedToCloud = true;
        } catch (err) {
          handleFirestoreError(
            err,
            OperationType.WRITE,
            `paymentGateways/${normalized.id}`,
            false
          );
          throw new Error(formatAdminFirestoreWriteError(err, 'payment gateway'));
        }
      }

      setPaymentGateways(nextList);
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.paymentGateways);

      await appendAuditLog(
        'PAYMENT_GATEWAY_UPDATED',
        `paymentGateways/${normalized.id}`,
        `Saved ${normalized.name} (${normalized.enabled ? 'Enabled' : 'Disabled'}, ${normalized.mode.toUpperCase()} mode)`
      );

      const saved =
        nextList.find((g) => g.id === normalized.id) || normalized;
      return { gateway: saved, syncedToCloud };
    },
    [paymentGateways, adminSessionMode, firebaseUser, appendAuditLog]
  );

  const togglePaymentGatewayEnabled: AdvisoryContextValue['togglePaymentGatewayEnabled'] =
    useCallback(
      async (id) => {
        const target = paymentGateways.find((g) => g.id === id);
        if (!target) {
          throw new Error('Payment gateway not found.');
        }
        const nextEnabled = !target.enabled;
        const hasOtherEnabled = paymentGateways.some(
          (g) => g.id !== id && g.enabled
        );
        const res = await savePaymentGateway({
          ...target,
          enabled: nextEnabled,
          isDefault: nextEnabled
            ? target.isDefault || !hasOtherEnabled
            : false,
        });
        return { syncedToCloud: res.syncedToCloud };
      },
      [paymentGateways, savePaymentGateway]
    );

  const setDefaultGateway: AdvisoryContextValue['setDefaultGateway'] = useCallback(
    async (id) => {
      const target = paymentGateways.find((g) => g.id === id);
      if (!target) {
        throw new Error('Payment gateway not found.');
      }
      const now = new Date().toISOString();
      const nextList = setDefaultPaymentGateway(
        paymentGateways.map((g) =>
          g.id === id ? { ...g, enabled: true, updatedAt: now } : { ...g, updatedAt: now }
        ),
        id
      ).sort((a, b) => a.displayOrder - b.displayOrder);

      let syncedToCloud = false;
      if (adminSessionMode === 'firebase' && firebaseUser?.emailVerified) {
        try {
          await Promise.all(
            nextList.map((item) =>
              setDoc(doc(db, 'paymentGateways', item.id), item)
            )
          );
          syncedToCloud = true;
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `paymentGateways/${id}`, false);
          throw new Error(formatAdminFirestoreWriteError(err, 'default payment gateway'));
        }
      }

      setPaymentGateways(nextList);
      invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.paymentGateways);
      await appendAuditLog(
        'PAYMENT_GATEWAY_DEFAULT_CHANGED',
        `paymentGateways/${id}`,
        `Set ${target.name} as default checkout payment gateway`
      );
      return { syncedToCloud };
    },
    [paymentGateways, adminSessionMode, firebaseUser, appendAuditLog]
  );

  const syncPaymentGatewaysToCloud: AdvisoryContextValue['syncPaymentGatewaysToCloud'] =
    useCallback(async () => {
      if (adminSessionMode !== 'firebase' || !firebaseUser?.emailVerified) {
        throw new Error(
          'Sign in with your verified Google Admin account to sync payment gateways to Cloud Firestore.'
        );
      }
      const now = new Date().toISOString();
      const sanitizedList = mergePaymentGatewaysWithDefaults(paymentGateways)
        .map((g) => sanitizePaymentGatewayPayload({ ...g, updatedAt: now }, now))
        .filter((g): g is PaymentGatewayConfig => g !== null);

      try {
        await Promise.all(
          sanitizedList.map((item) =>
            setDoc(doc(db, 'paymentGateways', item.id), item)
          )
        );
        setPaymentGateways(sanitizedList);
        invalidateSessionCache(ADVISORY_SESSION_CACHE_KEYS.paymentGateways);
        await appendAuditLog(
          'PAYMENT_GATEWAYS_CLOUD_SYNCED',
          'paymentGateways',
          `Synchronized ${sanitizedList.length} payment gateway configurations to Cloud Firestore`
        );
        return sanitizedList.length;
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, 'paymentGateways', false);
        throw new Error(formatAdminFirestoreWriteError(err, 'payment gateways'));
      }
    }, [adminSessionMode, firebaseUser, paymentGateways, appendAuditLog]);

  const fetchPaymentGatewayServerStatus: AdvisoryContextValue['fetchPaymentGatewayServerStatus'] =
    useCallback(async () => {
      const authHeader = await resolveAdminAuthHeader();
      if (!authHeader) return [];
      try {
        const resp = await fetch('/api/admin/payments/status', {
          headers: { Authorization: authHeader },
          cache: 'no-store',
        });
        if (!resp.ok) return [];
        const data = await parseAdminApiJson<{
          ok?: boolean;
          gateways?: ServerGatewaySecretStatus[];
        }>(resp);
        return Array.isArray(data.gateways) ? data.gateways : [];
      } catch {
        return [];
      }
    }, [resolveAdminAuthHeader, parseAdminApiJson]);

  const testPaymentGatewayConnection: AdvisoryContextValue['testPaymentGatewayConnection'] =
    useCallback(
      async (id, mode) => {
        const authHeader = await resolveAdminAuthHeader();
        if (!authHeader) {
          throw new Error(
            'Sign in to the Admin Console before verifying payment gateway credentials.'
          );
        }
        const resp = await fetch('/api/admin/payments/test', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: authHeader,
          },
          body: JSON.stringify({ gatewayId: id, mode }),
        });
        const data = await parseAdminApiJson<{
          ok?: boolean;
          message?: string;
          error?: string;
        }>(resp);
        if (!resp.ok || !data.ok) {
          throw new Error(
            data.error || 'Payment gateway credential check failed.'
          );
        }
        return {
          ok: true,
          message:
            data.message || 'Payment gateway server credentials verified.',
        };
      },
      [resolveAdminAuthHeader, parseAdminApiJson]
    );

  const value: AdvisoryContextValue = {
    route,
    pathname,
    activeBlogSlug,
    isNotFound,
    navigate,
    darkMode,
    toggleDarkMode,
    searchOpen,
    setSearchOpen,
    bookingOpen,
    bookingPrefill,
    openBookingModal,
    closeBookingModal,
    services,
    faqs,
    blogPosts,
    appointments,
    inquiries,
    subscribers,
    siteConfig,
    teamMembers,
    activityLogs,
    emailNotifications,
    cloudBackups,
    packageCategories,
    packages,
    packageEnquiries,
    testimonials,
    digitalProducts,
    digitalOrders,
    shopCart,
    recentCustomerOrders,
    paymentGateways,
    digitalProductsLoading,
    packagesLoading,
    servicesLoading,
    testimonialsLoading,
    blogPostsLoading,
    packagesError,
    pageViews,
    firebaseUser,
    authReady,
    authChecking,
    adminAccessError,
    clearAdminAccessError,
    adminSessionMode,
    adminAuthStatus,
    adminSessionExpiresAt,
    hasServerCredentialSession: Boolean(adminBearerToken),
    mfaEnabled,
    mfaVerified,
    mfaSecret,
    activeRole,
    activeActorEmail,
    refreshAdminAuthStatus,
    setupInitialAdminCredentials,
    signInWithCredentials,
    signInWithGoogleAdmin,
    updateAdminCredentials,
    requestAdminPasswordReset,
    completeAdminPasswordReset,
    resetAdminPasswordWithGoogle,
    fetchAdminEmailStatus,
    sendTestAdminEmail,
    submitIndexNowPing,
    completeMfaChallenge,
    enableMfaWithCode,
    disableMfa,
    signOutAdmin,
    bookAppointment,
    submitInquiry,
    submitCsrDonorInquiry,
    subscribeNewsletter,
    addService,
    deleteService,
    addFaq,
    deleteFaq,
    addBlogPost,
    toggleBlogPublish,
    deleteBlogPost,
    updateAppointmentStatus,
    updateInquiryStatus,
    updateSiteConfig,
    addTeamMember,
    updateTeamMemberRole,
    toggleTeamMemberMfa,
    toggleTeamMemberStatus,
    removeTeamMember,
    createEncryptedBackup,
    savePackage,
    deletePackage,
    duplicatePackage,
    togglePackagePublish,
    togglePackageActive,
    togglePackageFeatured,
    reorderPackage,
    savePackageCategory,
    syncPackagesCatalogToCloud,
    submitPackageEnquiry,
    updatePackageEnquiryStatus,
    deletePackageEnquiry,
    saveTestimonial,
    deleteTestimonial,
    toggleTestimonialActive,
    reorderTestimonial,
    syncTestimonialsToCloud,
    addToShopCart,
    updateShopCartQuantity,
    removeFromShopCart,
    clearShopCart,
    submitDigitalOrder,
    saveDigitalProduct,
    deleteDigitalProduct,
    toggleDigitalProductPublish,
    syncDigitalProductsToCloud,
    updateDigitalOrderStatus,
    deleteDigitalOrder,
    markCustomerOrderVerified,
    sendDigitalOrderDownloadEmail,
    savePaymentGateway,
    togglePaymentGatewayEnabled,
    setDefaultGateway,
    syncPaymentGatewaysToCloud,
    fetchPaymentGatewayServerStatus,
    testPaymentGatewayConnection,
    refreshAdvisoryData,
    clearAdvisoryCache,
  };

  return (
    <AdvisoryContext.Provider value={value}>{children}</AdvisoryContext.Provider>
  );
}

export function useAdvisory(): AdvisoryContextValue {
  const ctx = useContext(AdvisoryContext);
  if (!ctx) {
    throw new Error('useAdvisory must be used inside AdvisoryProvider');
  }
  return ctx;
}
