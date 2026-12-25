import type {
  AdvisoryPackage,
  PackageCategory,
  PackageCategorySlug,
  PackageEnquiryStatus,
  PackageFeatureItem,
} from '../types/advisory';
import {
  LEGACY_SAMPLE_PACKAGE_IDS,
  LEGACY_SAMPLE_SEED_TS,
} from '../data/packages';
import { validatePackageEnquiryWithZod } from './enquirySchemas';
import { slugify, validateSafeUrl } from './validators';

export const PACKAGE_ENQUIRY_STATUSES: PackageEnquiryStatus[] = [
  'New',
  'Contacted',
  'In Progress',
  'Converted',
  'Closed',
];

export const EXPECTED_PACKAGES_PER_CATEGORY = 3;

export interface FormattedPriceDisplay {
  primaryLabel: string;
  previousLabel: string | null;
  discountBadge: string | null;
  hasNumericPrice: boolean;
}

function getCurrencySymbol(currency: string): string {
  const code = (currency || 'INR').trim().toUpperCase();
  if (code === 'INR' || code === '₹') return '₹';
  if (code === 'USD' || code === '$') return '$';
  if (code === 'EUR' || code === '€') return '€';
  if (code === 'GBP' || code === '£') return '£';
  return `${code} `;
}

function formatNumberLocale(amount: number, currency: string): string {
  const code = (currency || 'INR').trim().toUpperCase();
  const locale = code === 'INR' || code === '₹' ? 'en-IN' : 'en-US';
  return Math.round(amount).toLocaleString(locale);
}

/**
 * Formats package pricing honestly:
 * - 'contact' or missing/invalid price => "Contact for Price" (never invents fake numbers)
 * - 'starting_from' => "Starting from ₹XX,XXX"
 * - 'fixed' => "₹XX,XXX"
 * Automatically calculates discount percentage when previousPrice > price and no manual discountLabel is provided.
 */
export function formatPackagePrice(
  pkg: Pick<
    AdvisoryPackage,
    'pricingType' | 'price' | 'previousPrice' | 'currency' | 'discountLabel'
  >
): FormattedPriceDisplay {
  const manualDiscount = (pkg.discountLabel || '').trim();
  const hasValidPrice =
    typeof pkg.price === 'number' && Number.isFinite(pkg.price) && pkg.price > 0;

  if (pkg.pricingType === 'contact' || !hasValidPrice) {
    return {
      primaryLabel: 'Contact for Price',
      previousLabel: null,
      discountBadge: manualDiscount || null,
      hasNumericPrice: false,
    };
  }

  const symbol = getCurrencySymbol(pkg.currency);
  const formattedCurrent = `${symbol}${formatNumberLocale(pkg.price!, pkg.currency)}`;
  const primaryLabel =
    pkg.pricingType === 'starting_from'
      ? `Starting from ${formattedCurrent}`
      : formattedCurrent;

  const hasValidPrevious =
    typeof pkg.previousPrice === 'number' &&
    Number.isFinite(pkg.previousPrice) &&
    pkg.previousPrice > pkg.price!;

  const previousLabel = hasValidPrevious
    ? `${symbol}${formatNumberLocale(pkg.previousPrice!, pkg.currency)}`
    : null;

  let discountBadge: string | null = manualDiscount || null;
  if (!discountBadge && hasValidPrevious) {
    const pct = Math.round(((pkg.previousPrice! - pkg.price!) / pkg.previousPrice!) * 100);
    if (pct > 0 && pct < 100) {
      discountBadge = `Save ${pct}%`;
    }
  }

  return {
    primaryLabel,
    previousLabel,
    discountBadge,
    hasNumericPrice: true,
  };
}

/**
 * Returns active categories sorted by displayOrder for the public /packages page.
 */
export function getPublicCategories(categories: PackageCategory[]): PackageCategory[] {
  return categories
    .filter((c) => c.isActive)
    .slice()
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

/**
 * Returns published & active packages for a category sorted by displayOrder.
 * Draft or inactive packages are strictly excluded from public rendering.
 */
export function getPublicPackagesByCategory(
  packages: AdvisoryPackage[],
  categoryId: PackageCategorySlug
): AdvisoryPackage[] {
  return packages
    .filter((p) => p.categoryId === categoryId && p.isPublished && p.isActive)
    .slice()
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

export interface CategoryPackageCountSummary {
  categoryId: PackageCategorySlug;
  categoryName: string;
  totalCount: number;
  publishedActiveCount: number;
  isBalanced: boolean;
  warningMessage: string | null;
}

/**
 * Computes category-wise package counts and warns admins whenever any active category
 * has zero published+active packages.
 */
export function getCategoryPackageCountWarnings(
  categories: PackageCategory[],
  packages: AdvisoryPackage[]
): CategoryPackageCountSummary[] {
  return categories
    .slice()
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((cat) => {
      const catPackages = packages.filter((p) => p.categoryId === cat.id);
      const publishedActive = catPackages.filter((p) => p.isPublished && p.isActive);
      const isBalanced = !cat.isActive || publishedActive.length >= 1;
      let warningMessage: string | null = null;
      if (cat.isActive && publishedActive.length === 0) {
        warningMessage = `${cat.displayTitle} is active but currently has 0 published active packages.`;
      }
      return {
        categoryId: cat.id,
        categoryName: cat.name,
        totalCount: catPackages.length,
        publishedActiveCount: publishedActive.length,
        isBalanced,
        warningMessage,
      };
    });
}

/**
 * Immutably moves an item in an array from fromIndex to toIndex.
 */
export function reorderList<T>(items: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items.slice();
  }
  const next = items.slice();
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

/**
 * Duplicates a package as a safe unpublished Draft copy with unique slug and incremented displayOrder.
 */
export function duplicatePackageDraft(
  source: AdvisoryPackage,
  allPackages: AdvisoryPackage[],
  newId: string,
  nowIso: string = new Date().toISOString()
): AdvisoryPackage {
  const sameCategory = allPackages.filter((p) => p.categoryId === source.categoryId);
  const maxOrder = sameCategory.reduce((m, p) => Math.max(m, p.displayOrder), 0);
  const copyName = `${source.name} (Copy)`.slice(0, 120);
  const baseSlug = slugify(`${source.slug || source.name}-copy`) || `package-copy`;
  const existingSlugs = new Set(allPackages.map((p) => p.slug));
  let uniqueSlug = baseSlug;
  let suffix = 2;
  while (existingSlugs.has(uniqueSlug)) {
    uniqueSlug = `${baseSlug}-${suffix}`.slice(0, 140);
    suffix += 1;
  }

  return {
    ...source,
    id: newId,
    name: copyName,
    slug: uniqueSlug,
    isPublished: false,
    isActive: true,
    isRecommended: false,
    displayOrder: Math.min(500, maxOrder + 1),
    features: source.features.map((f, idx) => ({
      ...f,
      id: `${newId}-f${idx + 1}`,
    })),
    additionalBenefits: [...source.additionalBenefits],
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * Validates package editor inputs synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export function validatePackageInput(draft: {
  name: string;
  slug: string;
  subtitle: string;
  shortDescription: string;
  fullDescription: string;
  pricingType: AdvisoryPackage['pricingType'];
  price: number | null;
  previousPrice: number | null;
  currency: string;
  discountLabel: string;
  duration: string;
  features: PackageFeatureItem[];
  additionalBenefits: string[];
  ctaText: string;
  ctaType: AdvisoryPackage['ctaType'];
  ctaCustomUrl: string;
  image: string;
  displayOrder: number;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const name = draft.name.trim();
  const slug = draft.slug.trim();

  if (name.length < 3 || name.length > 120) {
    errors.name = 'Package name must be between 3 and 120 characters.';
  }
  if (!/^[a-z0-9-]{3,140}$/.test(slug)) {
    errors.slug = 'Slug must use lowercase letters, numbers, and hyphens (3–140 chars).';
  }
  if (draft.subtitle.trim().length > 160) {
    errors.subtitle = 'Subtitle cannot exceed 160 characters.';
  }
  if (draft.shortDescription.trim().length < 15 || draft.shortDescription.trim().length > 400) {
    errors.shortDescription = 'Short description must be between 15 and 400 characters.';
  }
  if (draft.fullDescription.trim().length > 3000) {
    errors.fullDescription = 'Full description cannot exceed 3,000 characters.';
  }

  if (draft.pricingType !== 'contact') {
    if (draft.price === null || !Number.isFinite(draft.price) || draft.price <= 0) {
      errors.price = 'Enter a valid numeric price greater than 0, or choose "Contact for Price".';
    }
  }
  if (
    draft.previousPrice !== null &&
    draft.price !== null &&
    Number.isFinite(draft.previousPrice) &&
    draft.previousPrice > 0 &&
    draft.previousPrice <= draft.price
  ) {
    errors.previousPrice = 'Previous / crossed-out price must be higher than the current price.';
  }

  if (draft.features.length < 1) {
    errors.features = 'Add at least 1 included service/feature.';
  } else if (draft.features.length > 100) {
    errors.features = 'A package can have at most 100 features.';
  } else if (draft.features.some((f) => f.text.trim().length < 2 || f.text.trim().length > 220)) {
    errors.features = 'Every feature title must be between 2 and 220 characters.';
  }

  if (draft.additionalBenefits.length > 30) {
    errors.additionalBenefits = 'At most 30 additional benefits are allowed.';
  }

  if (draft.ctaText.trim().length < 2 || draft.ctaText.trim().length > 60) {
    errors.ctaText = 'CTA button text must be between 2 and 60 characters.';
  }
  if (draft.ctaType === 'custom_link') {
    if (!draft.ctaCustomUrl.trim() || !validateSafeUrl(draft.ctaCustomUrl)) {
      errors.ctaCustomUrl = 'Enter a valid https:// or relative custom CTA URL.';
    }
  }
  if (draft.image.trim() && !validateSafeUrl(draft.image)) {
    errors.image = 'Package image must be a valid https:// URL or local asset path.';
  }
  if (!Number.isFinite(draft.displayOrder) || draft.displayOrder < 1 || draft.displayOrder > 500) {
    errors.displayOrder = 'Display order must be between 1 and 500.';
  }

  return errors;
}

/**
 * Validates category editor inputs synchronized with firebase-blueprint.json & firestore.rules.
 */
export function validateCategoryInput(draft: {
  name: string;
  displayTitle: string;
  subtitle: string;
  description: string;
  image: string;
  displayOrder: number;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (draft.name.trim().length < 2 || draft.name.trim().length > 80) {
    errors.name = 'Category tab name must be between 2 and 80 characters.';
  }
  if (draft.displayTitle.trim().length < 3 || draft.displayTitle.trim().length > 120) {
    errors.displayTitle = 'Display heading must be between 3 and 120 characters.';
  }
  if (draft.subtitle.trim().length > 180) {
    errors.subtitle = 'Subtitle cannot exceed 180 characters.';
  }
  if (draft.description.trim().length < 15 || draft.description.trim().length > 800) {
    errors.description = 'Description must be between 15 and 800 characters.';
  }
  if (draft.image.trim() && !validateSafeUrl(draft.image)) {
    errors.image = 'Category image must be a valid https:// URL or local asset path.';
  }
  if (!Number.isFinite(draft.displayOrder) || draft.displayOrder < 1 || draft.displayOrder > 50) {
    errors.displayOrder = 'Display order must be between 1 and 50.';
  }
  return errors;
}

export interface PackageEnquiryDraft {
  fullName: string;
  phone: string;
  email: string;
  city: string;
  message: string;
}

/**
 * Validates public package enquiry modal inputs with Zod synchronized with firestore.rules.
 */
export function validatePackageEnquiryInput(
  draft: PackageEnquiryDraft
): Record<string, string> {
  return validatePackageEnquiryWithZod(draft).errors;
}

/**
 * Returns default package categories whose IDs are not yet present in Firestore.
 */
export function getMissingDefaultCategories(
  existingIds: Iterable<string>,
  defaults: PackageCategory[]
): PackageCategory[] {
  const existing = new Set(existingIds);
  return defaults.filter((cat) => !existing.has(cat.id));
}

/**
 * Returns default packages whose IDs are not yet present in Firestore.
 */
export function getMissingDefaultPackages(
  existingIds: Iterable<string>,
  defaults: AdvisoryPackage[]
): AdvisoryPackage[] {
  const existing = new Set(existingIds);
  return defaults.filter((pkg) => !existing.has(pkg.id));
}

export const MAX_COMPARE_PACKAGES = 3;

export interface CompareToggleResult {
  nextIds: string[];
  limitReached: boolean;
}

/**
 * Toggles a package ID in the side-by-side comparison selection list,
 * strictly enforcing a maximum of MAX_COMPARE_PACKAGES (3).
 */
export function toggleComparePackageSelection(
  currentIds: string[],
  packageId: string,
  maxCount: number = MAX_COMPARE_PACKAGES
): CompareToggleResult {
  if (currentIds.includes(packageId)) {
    return {
      nextIds: currentIds.filter((id) => id !== packageId),
      limitReached: false,
    };
  }
  if (currentIds.length >= maxCount) {
    return {
      nextIds: currentIds.slice(),
      limitReached: true,
    };
  }
  return {
    nextIds: [...currentIds, packageId],
    limitReached: false,
  };
}

export interface ComparisonFeatureCell {
  packageId: string;
  included: boolean;
  highlighted: boolean;
  description: string;
}

export interface ComparisonFeatureRow {
  key: string;
  label: string;
  cells: ComparisonFeatureCell[];
  isSharedByAll: boolean;
}

/**
 * Builds a deduplicated, ordered feature matrix across selected packages
 * for side-by-side comparison. Optionally filters to differing rows only.
 */
export function buildComparisonFeatureRows(
  selectedPackages: AdvisoryPackage[],
  options?: { differencesOnly?: boolean }
): ComparisonFeatureRow[] {
  if (selectedPackages.length === 0) return [];

  const featureOrder: { key: string; label: string }[] = [];
  const seenKeys = new Set<string>();

  for (const pkg of selectedPackages) {
    for (const feat of pkg.features) {
      const normalized = feat.text.trim().toLowerCase().replace(/\s+/g, ' ');
      if (!normalized || seenKeys.has(normalized)) continue;
      seenKeys.add(normalized);
      featureOrder.push({ key: normalized, label: feat.text.trim() });
    }
  }

  const rows: ComparisonFeatureRow[] = featureOrder.map(({ key, label }) => {
    const cells: ComparisonFeatureCell[] = selectedPackages.map((pkg) => {
      const matched = pkg.features.find(
        (f) => f.text.trim().toLowerCase().replace(/\s+/g, ' ') === key
      );
      return {
        packageId: pkg.id,
        included: Boolean(matched),
        highlighted: Boolean(matched?.highlighted),
        description: matched?.description?.trim() || '',
      };
    });

    const isSharedByAll = cells.every((c) => c.included);
    return { key, label, cells, isSharedByAll };
  });

  if (options?.differencesOnly) {
    return rows.filter((row) => !row.isSharedByAll);
  }
  return rows;
}

const LEGACY_ID_SET = new Set<string>(LEGACY_SAMPLE_PACKAGE_IDS);

/**
 * Returns true when a remote or cached package list consists strictly of the
 * untouched legacy 2026-11-26 auto-seeded template sample packages (`isDraftSample: true`).
 * Used to replace old samples with the updated catalog immediately and auto-migrate
 * Cloud Firestore on the next verified admin sign-in.
 */
export function isLegacySamplePackageCatalog(
  remotePackages: readonly AdvisoryPackage[]
): boolean {
  if (!Array.isArray(remotePackages) || remotePackages.length === 0) {
    return false;
  }
  return remotePackages.every(
    (pkg) =>
      pkg.isDraftSample === true &&
      LEGACY_ID_SET.has(pkg.id) &&
      pkg.updatedAt === LEGACY_SAMPLE_SEED_TS
  );
}

/**
 * Returns true when remote or cached package categories are strictly untouched
 * legacy 2026-11-26 template seed categories.
 */
export function isLegacySampleCategoryCatalog(
  remoteCategories: readonly PackageCategory[]
): boolean {
  if (!Array.isArray(remoteCategories) || remoteCategories.length === 0) {
    return false;
  }
  return remoteCategories.every((cat) => cat.updatedAt === LEGACY_SAMPLE_SEED_TS);
}

/**
 * Ensures newly published default Play School and Digital India packages & active categories
 * appear when an existing Firestore/cached catalog was previously seeded BEFORE those
 * categories existed.
 *
 * Once a category document already exists in remoteCategories (and for Play School is no
 * longer the untouched legacy disabled placeholder), Firestore is treated as the single
 * source of truth so admin edits or deletions — even deleting all packages in that category —
 * are never overwritten or resurrected.
 */
export function mergeMissingPlaySchoolCatalog(
  remoteCategories: readonly PackageCategory[],
  remotePackages: readonly AdvisoryPackage[],
  defaultCategories: readonly PackageCategory[],
  defaultPackages: readonly AdvisoryPackage[],
  options?: {
    deletedPackageIds?: ReadonlySet<string> | readonly string[];
  }
): {
  categories: PackageCategory[];
  packages: AdvisoryPackage[];
  needsPlaySchoolSeed: boolean;
  needsDigitalIndiaSeed: boolean;
} {
  let nextCategories = [...remoteCategories];
  let nextPackages = [...remotePackages];
  let needsPlaySchoolSeed = false;
  let needsDigitalIndiaSeed = false;

  const deletedSet = options?.deletedPackageIds
    ? options.deletedPackageIds instanceof Set
      ? options.deletedPackageIds
      : new Set(options.deletedPackageIds)
    : null;

  const filterNotDeleted = (items: readonly AdvisoryPackage[]) =>
    deletedSet && deletedSet.size > 0
      ? items.filter((p) => !deletedSet.has(p.id))
      : [...items];

  const existingPlaySchoolCat = nextCategories.find((c) => c.id === 'play-school');
  const isLegacyDisabledPlaySchoolPlaceholder =
    Boolean(existingPlaySchoolCat) &&
    !existingPlaySchoolCat!.isActive &&
    existingPlaySchoolCat!.subtitle ===
      'Custom Preschool Launch & Consulting on Request';
  const shouldConsiderPlaySchoolSeed =
    !existingPlaySchoolCat || isLegacyDisabledPlaySchoolPlaceholder;

  const hasAnyPlaySchoolPkg = remotePackages.some(
    (pkg) => pkg.categoryId === 'play-school'
  );
  const defaultPlaySchoolCat = defaultCategories.find(
    (c) => c.id === 'play-school'
  );
  const defaultPlaySchoolPkgs = filterNotDeleted(
    defaultPackages.filter((p) => p.categoryId === 'play-school')
  );

  if (
    shouldConsiderPlaySchoolSeed &&
    !hasAnyPlaySchoolPkg &&
    defaultPlaySchoolCat &&
    defaultPlaySchoolPkgs.length > 0
  ) {
    const nextPlaySchoolCat: PackageCategory =
      !existingPlaySchoolCat || isLegacyDisabledPlaySchoolPlaceholder
        ? defaultPlaySchoolCat
        : { ...existingPlaySchoolCat, isActive: true };

    nextCategories = [
      ...nextCategories.filter((c) => c.id !== 'play-school'),
      nextPlaySchoolCat,
    ];
    nextPackages = [...nextPackages, ...defaultPlaySchoolPkgs];
    needsPlaySchoolSeed = true;
  }

  const existingDigitalIndiaCat = nextCategories.find(
    (c) => c.id === 'digital-india'
  );
  const shouldConsiderDigitalIndiaSeed = !existingDigitalIndiaCat;

  const hasAnyDigitalIndiaPkg = nextPackages.some(
    (pkg) => pkg.categoryId === 'digital-india'
  );
  const defaultDigitalIndiaCat = defaultCategories.find(
    (c) => c.id === 'digital-india'
  );
  const defaultDigitalIndiaPkgs = filterNotDeleted(
    defaultPackages.filter((p) => p.categoryId === 'digital-india')
  );

  if (
    shouldConsiderDigitalIndiaSeed &&
    !hasAnyDigitalIndiaPkg &&
    defaultDigitalIndiaCat &&
    defaultDigitalIndiaPkgs.length > 0
  ) {
    nextCategories = [...nextCategories, defaultDigitalIndiaCat];
    nextPackages = [...nextPackages, ...defaultDigitalIndiaPkgs];
    needsDigitalIndiaSeed = true;
  }

  return {
    categories: nextCategories.sort((a, b) => a.displayOrder - b.displayOrder),
    packages: nextPackages.sort((a, b) => a.displayOrder - b.displayOrder),
    needsPlaySchoolSeed,
    needsDigitalIndiaSeed,
  };
}




