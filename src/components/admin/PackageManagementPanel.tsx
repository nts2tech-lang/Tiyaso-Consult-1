import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Cloud,
  CloudOff,
  Copy,
  Edit3,
  Eye,
  FolderKanban,
  Globe,
  Inbox,
  Layers,
  MessageCircle,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useAdvisory } from '../../context/AdvisoryContext';
import type {
  AdvisoryPackage,
  PackageCategory,
  PackageCategorySlug,
  PackageEnquiryStatus,
  PackageIconKey,
} from '../../types/advisory';
import {
  PACKAGE_ENQUIRY_STATUSES,
  formatPackagePrice,
  getCategoryPackageCountWarnings,
  validateCategoryInput,
  validatePackageInput,
} from '../../utils/packages';
import { hasPermission } from '../../utils/rbac';
import { buildWhatsAppUrl } from '../../utils/seo';
import { slugify } from '../../utils/validators';
import { PackageCard } from '../PackageCard';
import { PACKAGE_ICON_OPTIONS, PackageIcon } from '../PackageIcon';
import { PACKAGE_IMAGE_PRESETS, PackageFormModal } from './PackageFormModal';

function createEmptyPackage(
  categoryId: PackageCategorySlug,
  nextOrder: number
): AdvisoryPackage {
  const now = new Date().toISOString();
  return {
    id: `pkg-${categoryId}-${Date.now()}`,
    categoryId,
    name: '',
    slug: '',
    subtitle: '',
    shortDescription: '',
    fullDescription: '',
    pricingType: 'contact',
    price: null,
    previousPrice: null,
    currency: 'INR',
    discountLabel: '',
    duration: '4–6 Weeks Advisory',
    features: [
      {
        id: `feat-${Date.now()}-1`,
        text: 'Initial Discovery & Assessment Session',
        description:
          'Structured review of goals, timelines, and compliance requirements.',
        highlighted: true,
      },
    ],
    additionalBenefits: [],
    icon: 'briefcase',
    image: PACKAGE_IMAGE_PRESETS[0].url,
    cardTheme: 'classic',
    badgeText: '',
    isPopular: false,
    isRecommended: false,
    isFeatured: false,
    isDraftSample: false,
    ctaText: 'Get This Package',
    ctaType: 'enquiry',
    ctaCustomUrl: '',
    termsAndConditions: '',
    isPublished: true,
    isActive: true,
    displayOrder: nextOrder,
    seoTitle: '',
    seoDescription: '',
    canonicalUrl: '/packages',
    ogTitle: '',
    ogDescription: '',
    createdAt: now,
    updatedAt: now,
  };
}

export function PackageManagementPanel() {
  const {
    activeRole,
    adminSessionMode,
    signInWithGoogleAdmin,
    packageCategories,
    packages,
    packageEnquiries,
    siteConfig,
    updateSiteConfig,
    savePackage,
    deletePackage,
    duplicatePackage,
    togglePackagePublish,
    togglePackageActive,
    togglePackageFeatured,
    reorderPackage,
    savePackageCategory,
    syncPackagesCatalogToCloud,
    updatePackageEnquiryStatus,
    deletePackageEnquiry,
  } = useAdvisory();

  const canManagePackages = hasPermission(activeRole, 'manage_packages');
  const canManageEnquiries = hasPermission(activeRole, 'manage_package_enquiries');

  const [subTab, setSubTab] = useState<
    'packages' | 'categories' | 'enquiries' | 'page_settings'
  >(canManagePackages ? 'packages' : 'enquiries');

  // List filter & pagination state
  const [categoryFilter, setCategoryFilter] = useState<'all' | PackageCategorySlug>('all');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'published' | 'draft' | 'inactive' | 'featured'
  >('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  // CRUD Modal & dialogs state
  const [editingPkg, setEditingPkg] = useState<AdvisoryPackage | null>(null);
  const [isNewPkg, setIsNewPkg] = useState(false);
  const [pkgErrors, setPkgErrors] = useState<Record<string, string>>({});
  const [previewPkg, setPreviewPkg] = useState<AdvisoryPackage | null>(null);
  const [confirmDeletePkg, setConfirmDeletePkg] = useState<AdvisoryPackage | null>(
    null
  );
  const [confirmDeleteEnqId, setConfirmDeleteEnqId] = useState<string | null>(null);

  // Category editor state
  const [editingCategory, setEditingCategory] = useState<PackageCategory | null>(
    null
  );
  const [catErrors, setCatErrors] = useState<Record<string, string>>({});

  // Packages page heading, 99% online delivery note & SEO editor state
  const [pageEyebrow, setPageEyebrow] = useState(
    siteConfig.packagesPageEyebrow || 'OUR PACKAGES'
  );
  const [pageHeading, setPageHeading] = useState(
    siteConfig.packagesPageHeading || 'Choose the Right Solution for Your Growth'
  );
  const [pageDescription, setPageDescription] = useState(
    siteConfig.packagesPageDescription ||
      'Structured advisory packages crafted for Indian businesses, NGOs, play school founders, and election campaign teams — tailored to your stage of growth and delivered with executive rigor.'
  );
  const [deliveryNote, setDeliveryNote] = useState(
    siteConfig.packagesDeliveryNote ||
      '99% Online Advisory Delivery · Pan-India Remote Consultation & Documentation Support'
  );
  const [pageSeoTitle, setPageSeoTitle] = useState(
    siteConfig.packagesPageSeoTitle ||
      'Premium Business, NGO, Preschool & Election Campaign Packages | TiyaSo'
  );
  const [pageSeoDescription, setPageSeoDescription] = useState(
    siteConfig.packagesPageSeoDescription ||
      'Explore structured Business Growth, NGO Growth, Play School Setup, and Election Campaign advisory packages by TiyaSo Advisory Consultation (Tiyaso Pvt Ltd), delivered 99% online across India.'
  );

  useEffect(() => {
    setPageEyebrow(siteConfig.packagesPageEyebrow || 'OUR PACKAGES');
    setPageHeading(
      siteConfig.packagesPageHeading || 'Choose the Right Solution for Your Growth'
    );
    setPageDescription(
      siteConfig.packagesPageDescription ||
        'Structured advisory packages crafted for Indian businesses, NGOs, play school founders, and election campaign teams — tailored to your stage of growth and delivered with executive rigor.'
    );
    setDeliveryNote(
      siteConfig.packagesDeliveryNote ||
        '99% Online Advisory Delivery · Pan-India Remote Consultation & Documentation Support'
    );
    setPageSeoTitle(
      siteConfig.packagesPageSeoTitle ||
        'Premium Business, NGO, Preschool & Election Campaign Packages | TiyaSo'
    );
    setPageSeoDescription(
      siteConfig.packagesPageSeoDescription ||
        'Explore structured Business Growth, NGO Growth, Play School Setup, and Election Campaign advisory packages by TiyaSo Advisory Consultation (Tiyaso Pvt Ltd), delivered 99% online across India.'
    );
  }, [
    siteConfig.updatedAt,
    siteConfig.packagesPageEyebrow,
    siteConfig.packagesPageHeading,
    siteConfig.packagesPageDescription,
    siteConfig.packagesDeliveryNote,
    siteConfig.packagesPageSeoTitle,
    siteConfig.packagesPageSeoDescription,
  ]);

  // Enquiry filter state
  const [enqStatusFilter, setEnqStatusFilter] = useState<
    'all' | PackageEnquiryStatus
  >('all');
  const [enqCategoryFilter, setEnqCategoryFilter] = useState<'all' | PackageCategorySlug>(
    'all'
  );

  // Feedback banner & saving indicators
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [syncingCloud, setSyncingCloud] = useState(false);

  useEffect(() => {
    setPageEyebrow(siteConfig.packagesPageEyebrow || 'OUR PACKAGES');
    setPageHeading(
      siteConfig.packagesPageHeading || 'Choose the Right Solution for Your Growth'
    );
    setPageDescription(
      siteConfig.packagesPageDescription ||
        'Structured advisory packages crafted for Indian businesses, NGOs, play school founders, and election campaign teams — tailored to your stage of growth and delivered with executive rigor.'
    );
    setDeliveryNote(
      siteConfig.packagesDeliveryNote ||
        '99% Online Advisory Delivery · Pan-India Remote Consultation & Documentation Support'
    );
    setPageSeoTitle(
      siteConfig.packagesPageSeoTitle ||
        'Premium Business, NGO, Preschool & Election Campaign Packages | TiyaSo'
    );
    setPageSeoDescription(
      siteConfig.packagesPageSeoDescription ||
        'Explore structured Business Growth, NGO Growth, Play School Setup, and Election Campaign advisory packages by TiyaSo Advisory Consultation (Tiyaso Pvt Ltd), delivered 99% online across India.'
    );
  }, [
    siteConfig.packagesPageEyebrow,
    siteConfig.packagesPageHeading,
    siteConfig.packagesPageDescription,
    siteConfig.packagesDeliveryNote,
    siteConfig.packagesPageSeoTitle,
    siteConfig.packagesPageSeoDescription,
  ]);

  // Close preview/confirm dialogs cleanly on Escape
  useEffect(() => {
    if (!previewPkg && !confirmDeletePkg && !confirmDeleteEnqId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewPkg) setPreviewPkg(null);
        else if (confirmDeletePkg) setConfirmDeletePkg(null);
        else if (confirmDeleteEnqId) setConfirmDeleteEnqId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewPkg, confirmDeletePkg, confirmDeleteEnqId]);

  const categoryNameMap = useMemo(() => {
    const map = new Map<PackageCategorySlug, string>();
    packageCategories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [packageCategories]);

  const countSummaries = useMemo(
    () => getCategoryPackageCountWarnings(packageCategories, packages),
    [packageCategories, packages]
  );

  const countWarnings = useMemo(
    () => countSummaries.filter((s) => s.warningMessage !== null),
    [countSummaries]
  );

  const totalStats = useMemo(() => {
    const publishedActive = packages.filter(
      (p) => p.isPublished && p.isActive
    ).length;
    const draftsOrInactive = packages.length - publishedActive;
    const featuredCount = packages.filter((p) => p.isFeatured).length;
    return {
      total: packages.length,
      publishedActive,
      draftsOrInactive,
      featuredCount,
    };
  }, [packages]);

  const filteredPackages = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return packages
      .filter((p) =>
        categoryFilter === 'all' ? true : p.categoryId === categoryFilter
      )
      .filter((p) => {
        if (statusFilter === 'published') return p.isPublished && p.isActive;
        if (statusFilter === 'draft') return !p.isPublished;
        if (statusFilter === 'inactive') return !p.isActive;
        if (statusFilter === 'featured') return p.isFeatured;
        return true;
      })
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.shortDescription.toLowerCase().includes(q) ||
          p.features.some((f) => f.text.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (a.categoryId !== b.categoryId) {
          const orderA =
            packageCategories.find((c) => c.id === a.categoryId)?.displayOrder ??
            99;
          const orderB =
            packageCategories.find((c) => c.id === b.categoryId)?.displayOrder ??
            99;
          return orderA - orderB;
        }
        return a.displayOrder - b.displayOrder;
      });
  }, [packages, packageCategories, categoryFilter, statusFilter, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredPackages.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedPackages = filteredPackages.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const filteredEnquiries = useMemo(() => {
    return packageEnquiries.filter((e) => {
      if (enqStatusFilter !== 'all' && e.status !== enqStatusFilter) return false;
      if (enqCategoryFilter !== 'all' && e.categoryId !== enqCategoryFilter)
        return false;
      return true;
    });
  }, [packageEnquiries, enqStatusFilter, enqCategoryFilter]);

  const showToast = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
  };

  const handleStartCreatePackage = () => {
    const defaultCat: PackageCategorySlug =
      categoryFilter === 'all' ? 'business-growth' : categoryFilter;
    const sameCat = packages.filter((p) => p.categoryId === defaultCat);
    const nextOrder =
      sameCat.reduce((m, p) => Math.max(m, p.displayOrder), 0) + 1;
    setEditingPkg(createEmptyPackage(defaultCat, nextOrder));
    setIsNewPkg(true);
    setPkgErrors({});
    setFeedback(null);
  };

  const handleStartEditPackage = (pkg: AdvisoryPackage) => {
    setEditingPkg({
      ...pkg,
      features: pkg.features.map((f) => ({ ...f })),
      additionalBenefits: [...pkg.additionalBenefits],
    });
    setIsNewPkg(false);
    setPkgErrors({});
    setFeedback(null);
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPkg) return;
    const computedSlug =
      editingPkg.slug.trim() || slugify(editingPkg.name) || editingPkg.id;
    const candidate = { ...editingPkg, slug: computedSlug };
    const errors = validatePackageInput(candidate);
    if (Object.keys(errors).length > 0) {
      setPkgErrors(errors);
      showToast(
        'error',
        'Please resolve the highlighted validation errors before saving.'
      );
      return;
    }

    setPkgErrors({});
    setSaving(true);
    try {
      const saved = await savePackage(candidate);
      setEditingPkg(null);
      setIsNewPkg(false);
      showToast(
        'success',
        `${isNewPkg ? 'Created' : 'Updated'} "${saved.name}" successfully.`
      );
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to save package.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCategory) return;
    const errors = validateCategoryInput(editingCategory);
    if (Object.keys(errors).length > 0) {
      setCatErrors(errors);
      return;
    }
    setCatErrors({});
    setSaving(true);
    try {
      const saved = await savePackageCategory(editingCategory);
      setEditingCategory(null);
      showToast('success', `Updated category "${saved.displayTitle}".`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'Failed to update category.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (!canManagePackages && !canManageEnquiries) {
    return (
      <div className="p-6 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 text-sm text-slate-600 dark:text-slate-300">
        Your current role ({activeRole}) does not have permission to manage
        packages or package enquiries. Switch to Super Admin, Content Editor, or
        Operations Manager to access this module.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-[#0B2559] dark:text-white">
            Package Management
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Create, edit, price, design, reorder, and publish packages in
            Firestore across all 5 divisions (including Digital India).
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center p-1 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 self-start gap-0.5">
          {canManagePackages && (
            <>
              <button
                type="button"
                onClick={() => {
                  setSubTab('packages');
                  setEditingCategory(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  subTab === 'packages'
                    ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Packages ({packages.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubTab('categories');
                  setEditingPkg(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  subTab === 'categories'
                    ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <FolderKanban className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Categories ({packageCategories.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubTab('page_settings');
                  setEditingPkg(null);
                  setEditingCategory(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  subTab === 'page_settings'
                    ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Page &amp; SEO</span>
              </button>
            </>
          )}
          {canManageEnquiries && (
            <button
              type="button"
              onClick={() => {
                setSubTab('enquiries');
                setEditingPkg(null);
                setEditingCategory(null);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                subTab === 'enquiries'
                  ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Enquiries ({packageEnquiries.length})</span>
            </button>
          )}
        </div>
      </div>

      {/* Cloud Firestore Persistence Status Banner */}
      {adminSessionMode === 'firebase' ? (
        <div className="p-3.5 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
            <Cloud
              className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5 sm:mt-0"
              aria-hidden="true"
            />
            <span>
              <strong>Live Cloud Firestore Sync Active</strong> — CRUD changes to
              the <code className="font-mono">packages</code> collection publish
              directly to Firestore.
            </span>
          </div>
          {canManagePackages && (
            <button
              type="button"
              disabled={syncingCloud}
              onClick={async () => {
                setSyncingCloud(true);
                try {
                  const res = await syncPackagesCatalogToCloud();
                  showToast(
                    'success',
                    `Synced ${res.categories} categories and ${res.packages} packages to Cloud Firestore.`
                  );
                } catch (err) {
                  showToast(
                    'error',
                    err instanceof Error ? err.message : 'Cloud sync failed.'
                  );
                } finally {
                  setSyncingCloud(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold shrink-0 disabled:opacity-60 self-start sm:self-auto"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${syncingCloud ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{syncingCloud ? 'Syncing...' : 'Sync Catalog to Cloud'}</span>
            </button>
          )}
        </div>
      ) : (
        <div className="p-3.5 rounded-xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <CloudOff
              className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5 sm:mt-0"
              aria-hidden="true"
            />
            <span>
              <strong>Admin Credentials Session</strong> — Connect Google Admin
              to sync package edits directly to Cloud Firestore.
            </span>
          </div>
          <button
            type="button"
            onClick={async () => {
              try {
                await signInWithGoogleAdmin();
                showToast(
                  'success',
                  'Signed in with Google Admin. Live Cloud Firestore sync is now active.'
                );
              } catch (err) {
                showToast(
                  'error',
                  err instanceof Error
                    ? err.message
                    : 'Google Admin sign-in could not be completed.'
                );
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-xs font-semibold shrink-0 self-start sm:self-auto"
          >
            <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign in with Google Admin</span>
          </button>
        </div>
      )}

      {/* Feedback Toast */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 ${
            feedback.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
          }`}
        >
          <span className="inline-flex items-center gap-2 font-medium">
            {feedback.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.message}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="opacity-70 hover:opacity-100"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Category Balance Warning Banner */}
      {subTab === 'packages' && countWarnings.length > 0 && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-1.5"
        >
          <div className="text-xs font-semibold text-amber-900 dark:text-amber-200 inline-flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Category Package Balance Notice</span>
          </div>
          <ul className="text-xs text-amber-800 dark:text-amber-300 space-y-0.5 list-disc list-inside">
            {countWarnings.map((w) => (
              <li key={w.categoryId}>{w.warningMessage}</li>
            ))}
          </ul>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 1: PACKAGES COUNTS, CATEGORY FILTERS & DATA TABLE           */}
      {/* =================================================================== */}
      {subTab === 'packages' && canManagePackages && (
        <>
          {/* Overall Total Counts Strip */}
          <div
            data-testid="package-total-counts"
            className="grid grid-cols-2 lg:grid-cols-4 gap-3"
          >
            <div className="p-3.5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Total Packages
              </div>
              <div className="mt-1 text-xl font-mono font-semibold text-[#0B2559] dark:text-white tabular-nums">
                {totalStats.total}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Published &amp; Active
              </div>
              <div className="mt-1 text-xl font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {totalStats.publishedActive}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Draft / Inactive
              </div>
              <div className="mt-1 text-xl font-mono font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                {totalStats.draftsOrInactive}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Featured Packages
              </div>
              <div className="mt-1 text-xl font-mono font-semibold text-[#A37010] dark:text-[#E8BA4C] tabular-nums">
                {totalStats.featuredCount}
              </div>
            </div>
          </div>

          {/* Clickable Category Filter & Count Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {countSummaries.map((summary) => (
              <button
                key={summary.categoryId}
                type="button"
                aria-pressed={categoryFilter === summary.categoryId}
                onClick={() => {
                  setCategoryFilter((prev) =>
                    prev === summary.categoryId ? 'all' : summary.categoryId
                  );
                  setCurrentPage(1);
                }}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  categoryFilter === summary.categoryId
                    ? 'bg-[#0B2559] text-white border-[#0B2559] dark:bg-[#C8921F] dark:text-[#061229] dark:border-[#C8921F]'
                    : 'bg-white dark:bg-[#0F1B33] border-slate-200 dark:border-slate-800 hover:border-[#C8921F]/60'
                }`}
              >
                <div className="text-[11px] font-medium opacity-80 truncate">
                  {summary.categoryName}
                </div>
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <span className="text-lg font-mono font-semibold tabular-nums">
                    {summary.publishedActiveCount} / 3
                  </span>
                  <span className="text-[11px] opacity-75">
                    {summary.totalCount} total
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* PACKAGES DATA TABLE & CONTROLS */}
          <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            {/* Filter Bar */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                <div className="relative flex-1 min-w-[180px] max-w-xs">
                  <Search
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search packages or features..."
                    aria-label="Search packages"
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <select
                  aria-label="Filter packages by category"
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value as 'all' | PackageCategorySlug);
                    setCurrentPage(1);
                  }}
                  className="h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
                >
                  <option value="all">
                    All {packageCategories.length} Categories ({packages.length})
                  </option>
                  {packageCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter packages by status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(
                      e.target.value as
                        | 'all'
                        | 'published'
                        | 'draft'
                        | 'inactive'
                        | 'featured'
                    );
                    setCurrentPage(1);
                  }}
                  className="h-10 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
                >
                  <option value="all">All Statuses</option>
                  <option value="published">Published &amp; Active</option>
                  <option value="draft">Draft</option>
                  <option value="inactive">Inactive</option>
                  <option value="featured">Featured</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleStartCreatePackage}
                className="h-10 px-4 rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add New Package</span>
              </button>
            </div>

            {/* Data Table */}
            <div
              className="overflow-x-auto"
              data-testid="admin-packages-table-wrapper"
            >
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-[#0B1528] border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-2.5 font-semibold">Package Name</th>
                    <th className="py-3 px-2 font-semibold">Category</th>
                    <th className="py-3 px-2 font-semibold">Price</th>
                    <th className="py-3 px-2 font-semibold">Status</th>
                    <th className="py-3 px-1.5 font-semibold text-center">
                      Featured
                    </th>
                    <th className="py-3 px-1.5 font-semibold">Order</th>
                    <th className="hidden xl:table-cell py-3 px-2 font-semibold">
                      Updated
                    </th>
                    <th className="py-3 px-2.5 font-semibold text-right">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800 text-xs">
                  {paginatedPackages.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 px-4 text-center text-slate-500 dark:text-slate-400"
                      >
                        No packages match your current search or filters.
                      </td>
                    </tr>
                  ) : (
                    paginatedPackages.map((pkg) => {
                      const formatted = formatPackagePrice(pkg);
                      const catName =
                        categoryNameMap.get(pkg.categoryId) ?? pkg.categoryId;
                      return (
                        <tr
                          key={pkg.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                        >
                          <td className="py-3 px-2.5">
                            <div className="flex items-start gap-2">
                              <span className="w-7 h-7 rounded-lg bg-[#0B2559]/8 dark:bg-slate-800 text-[#0B2559] dark:text-[#E8BA4C] inline-flex items-center justify-center shrink-0 mt-0.5">
                                <PackageIcon
                                  icon={pkg.icon}
                                  className="w-3.5 h-3.5"
                                />
                              </span>
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-900 dark:text-white leading-snug">
                                  {pkg.name}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[165px]">
                                  {pkg.badgeText ? `${pkg.badgeText} · ` : ''}
                                  {pkg.features.length} items
                                </div>
                              </div>
                            </div>
                          </td>

                          <td
                            className="py-3 px-2 text-slate-700 dark:text-slate-300 max-w-[115px] truncate"
                            title={catName}
                          >
                            {catName}
                          </td>

                          <td className="py-3 px-2 font-mono text-[11px] font-medium text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                            {formatted.primaryLabel}
                          </td>

                          <td className="py-3 px-2 whitespace-nowrap">
                            <div className="flex flex-col gap-0.5">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await togglePackagePublish(pkg.id);
                                    showToast(
                                      'success',
                                      `Set "${pkg.name}" to ${
                                        pkg.isPublished ? 'Draft' : 'Published'
                                      }.`
                                    );
                                  } catch (err) {
                                    showToast(
                                      'error',
                                      err instanceof Error
                                        ? err.message
                                        : 'Update failed.'
                                    );
                                  }
                                }}
                                className={`inline-flex items-center justify-center px-2 py-0.5 rounded text-[11px] font-semibold w-fit ${
                                  pkg.isPublished
                                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                    : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                }`}
                              >
                                {pkg.isPublished ? 'Published' : 'Draft'}
                              </button>
                              <button
                                type="button"
                                title={
                                  pkg.isActive
                                    ? 'Click to deactivate'
                                    : 'Click to activate'
                                }
                                onClick={async () => {
                                  try {
                                    await togglePackageActive(pkg.id);
                                    showToast(
                                      'success',
                                      `Marked "${pkg.name}" as ${
                                        pkg.isActive ? 'Inactive' : 'Active'
                                      }.`
                                    );
                                  } catch (err) {
                                    showToast(
                                      'error',
                                      err instanceof Error
                                        ? err.message
                                        : 'Update failed.'
                                    );
                                  }
                                }}
                                className={`text-[10px] text-left underline underline-offset-2 ${
                                  pkg.isActive
                                    ? 'text-slate-500 dark:text-slate-400'
                                    : 'text-rose-600 dark:text-rose-400 font-semibold'
                                }`}
                              >
                                {pkg.isActive ? 'Active' : 'Inactive'}
                              </button>
                            </div>
                          </td>

                          <td className="py-3 px-1.5 text-center whitespace-nowrap">
                            <div className="inline-flex flex-col items-center gap-0.5">
                              <button
                                type="button"
                                aria-pressed={pkg.isFeatured}
                                aria-label={
                                  pkg.isFeatured
                                    ? `Remove ${pkg.name} from featured`
                                    : `Mark ${pkg.name} as featured`
                                }
                                title={
                                  pkg.isFeatured
                                    ? 'Featured — click to unfeature'
                                    : 'Mark as Featured'
                                }
                                onClick={async () => {
                                  try {
                                    await togglePackageFeatured(pkg.id);
                                    showToast(
                                      'success',
                                      `${
                                        pkg.isFeatured ? 'Removed' : 'Marked'
                                      } "${pkg.name}" ${
                                        pkg.isFeatured
                                          ? 'from Featured'
                                          : 'as Featured'
                                      }.`
                                    );
                                  } catch (err) {
                                    showToast(
                                      'error',
                                      err instanceof Error
                                        ? err.message
                                        : 'Update failed.'
                                    );
                                  }
                                }}
                                className={`p-1 rounded-md border transition-colors ${
                                  pkg.isFeatured
                                    ? 'bg-amber-50 dark:bg-amber-950/50 border-[#C8921F]/60 text-[#C8921F]'
                                    : 'border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                                }`}
                              >
                                <Star
                                  className={`w-3.5 h-3.5 ${
                                    pkg.isFeatured ? 'fill-current' : ''
                                  }`}
                                  aria-hidden="true"
                                />
                              </button>
                              {pkg.isRecommended && (
                                <span className="text-[9px] font-semibold uppercase tracking-wider text-[#9A6E11] dark:text-[#E8BA4C]">
                                  Rec.
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-3 px-1.5 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <span className="font-mono text-slate-700 dark:text-slate-300 w-3.5 text-center tabular-nums">
                                {pkg.displayOrder}
                              </span>
                              <button
                                type="button"
                                onClick={() => void reorderPackage(pkg.id, 'up')}
                                aria-label={`Move ${pkg.name} up`}
                                className="p-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <ArrowUp className="w-3 h-3" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void reorderPackage(pkg.id, 'down')
                                }
                                aria-label={`Move ${pkg.name} down`}
                                className="p-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <ArrowDown
                                  className="w-3 h-3"
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          </td>

                          <td className="hidden xl:table-cell py-3 px-2 text-[10px] font-mono text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                            {pkg.updatedAt.slice(0, 10)}
                          </td>

                          <td className="py-3 px-2.5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setPreviewPkg(pkg)}
                                aria-label={`Preview ${pkg.name}`}
                                title="Preview"
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStartEditPackage(pkg)}
                                aria-label={`Edit ${pkg.name}`}
                                title="Edit"
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[#0B2559] dark:text-[#E8BA4C] hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Edit3
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    const dup = await duplicatePackage(pkg.id);
                                    if (dup) {
                                      showToast(
                                        'success',
                                        `Duplicated "${pkg.name}" as Draft ("${dup.name}").`
                                      );
                                    }
                                  } catch (err) {
                                    showToast(
                                      'error',
                                      err instanceof Error
                                        ? err.message
                                        : 'Duplicate failed.'
                                    );
                                  }
                                }}
                                aria-label={`Duplicate ${pkg.name}`}
                                title="Duplicate as Draft"
                                className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePkg(pkg)}
                                aria-label={`Delete ${pkg.name}`}
                                title="Delete"
                                className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                              >
                                <Trash2
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>
                Showing {paginatedPackages.length} of {filteredPackages.length}{' '}
                packages
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="px-2 font-mono tabular-nums">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 2: CATEGORY MANAGEMENT (5 CATEGORIES)                       */}
      {/* =================================================================== */}
      {subTab === 'categories' && canManagePackages && (
        <div className="space-y-4">
          {editingCategory ? (
            <form
              onSubmit={handleSaveCategory}
              noValidate
              className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-semibold text-[#0B2559] dark:text-white">
                  Edit Category: {editingCategory.displayTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="text-xs text-slate-500 hover:text-slate-800"
                >
                  Cancel
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="cat-name"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Tab Name *
                  </label>
                  <input
                    id="cat-name"
                    type="text"
                    maxLength={80}
                    value={editingCategory.name}
                    onChange={(e) =>
                      setEditingCategory({
                        ...editingCategory,
                        name: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                  />
                  {catErrors.name && (
                    <p className="mt-1 text-xs text-rose-600">{catErrors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="cat-title"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Display Section Heading *
                  </label>
                  <input
                    id="cat-title"
                    type="text"
                    maxLength={120}
                    value={editingCategory.displayTitle}
                    onChange={(e) =>
                      setEditingCategory({
                        ...editingCategory,
                        displayTitle: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                  />
                  {catErrors.displayTitle && (
                    <p className="mt-1 text-xs text-rose-600">
                      {catErrors.displayTitle}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="cat-subtitle"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Category Subtitle
                  </label>
                  <input
                    id="cat-subtitle"
                    type="text"
                    maxLength={180}
                    value={editingCategory.subtitle}
                    onChange={(e) =>
                      setEditingCategory({
                        ...editingCategory,
                        subtitle: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="cat-icon"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Icon
                    </label>
                    <select
                      id="cat-icon"
                      value={editingCategory.icon}
                      onChange={(e) =>
                        setEditingCategory({
                          ...editingCategory,
                          icon: e.target.value as PackageIconKey,
                        })
                      }
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                    >
                      {PACKAGE_ICON_OPTIONS.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="cat-order"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Display Order
                    </label>
                    <input
                      id="cat-order"
                      type="number"
                      min={1}
                      max={50}
                      value={editingCategory.displayOrder}
                      onChange={(e) =>
                        setEditingCategory({
                          ...editingCategory,
                          displayOrder: Number(e.target.value) || 1,
                        })
                      }
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="cat-desc"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Category Description *
                </label>
                <textarea
                  id="cat-desc"
                  rows={3}
                  maxLength={800}
                  value={editingCategory.description}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      description: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                />
                {catErrors.description && (
                  <p className="mt-1 text-xs text-rose-600">
                    {catErrors.description}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="cat-image"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Category Banner Image Path / URL
                </label>
                <input
                  id="cat-image"
                  type="text"
                  maxLength={500}
                  value={editingCategory.image}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      image: e.target.value,
                    })
                  }
                  className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingCategory.isActive}
                  onChange={(e) =>
                    setEditingCategory({
                      ...editingCategory,
                      isActive: e.target.checked,
                    })
                  }
                />
                <span>Category Active on Public /packages Page</span>
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingCategory(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold"
                >
                  {saving ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {packageCategories
                .slice()
                .sort((a, b) => a.displayOrder - b.displayOrder)
                .map((cat) => {
                  const catPkgCount = packages.filter(
                    (p) => p.categoryId === cat.id && p.isPublished && p.isActive
                  ).length;
                  return (
                    <div
                      key={cat.id}
                      className="p-5 rounded-2xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="w-10 h-10 rounded-xl bg-[#0B2559]/10 dark:bg-slate-800 text-[#0B2559] dark:text-[#E8BA4C] inline-flex items-center justify-center shrink-0">
                            <PackageIcon icon={cat.icon} className="w-5 h-5" />
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-[#0B2559] dark:text-white">
                              {cat.displayTitle}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Order #{cat.displayOrder} · Tab: {cat.name} ·{' '}
                              {catPkgCount} published
                            </div>
                          </div>
                        </div>

                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                            cat.isActive
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {cat.isActive ? 'Active' : 'Hidden'}
                        </span>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {cat.description}
                      </p>

                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCategory({ ...cat });
                            setCatErrors({});
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-[#0B2559] dark:text-[#E8BA4C] hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Edit Category</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 3: PACKAGE ENQUIRIES MANAGER                                */}
      {/* =================================================================== */}
      {subTab === 'enquiries' && canManageEnquiries && (
        <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Package Consultation Leads ({filteredEnquiries.length})
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter enquiries by status"
                value={enqStatusFilter}
                onChange={(e) =>
                  setEnqStatusFilter(
                    e.target.value as 'all' | PackageEnquiryStatus
                  )
                }
                className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Statuses</option>
                {PACKAGE_ENQUIRY_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter enquiries by category"
                value={enqCategoryFilter}
                onChange={(e) =>
                  setEnqCategoryFilter(e.target.value as 'all' | PackageCategorySlug)
                }
                className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="all">All Categories</option>
                {packageCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredEnquiries.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                No package enquiries match the selected filters yet.
              </div>
            ) : (
              filteredEnquiries.map((enq) => {
                const waReply = buildWhatsAppUrl(
                  enq.phone || siteConfig.whatsappNumber,
                  `Hello ${enq.fullName}, thank you for enquiring about ${enq.packageName} (${enq.referenceCode}) with TiyaSo Advisory Consultation.`
                );
                return (
                  <div
                    key={enq.id}
                    className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#0B2559] dark:text-[#E8BA4C]">
                          {enq.referenceCode}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {enq.packageName}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          ({enq.categoryName} · {enq.packagePriceLabel})
                        </span>
                      </div>

                      <div className="text-xs text-slate-700 dark:text-slate-300 flex flex-wrap gap-x-4 gap-y-1">
                        <span className="font-medium">{enq.fullName}</span>
                        <span>{enq.city}</span>
                        <a
                          href={`tel:${enq.phone.replace(/[^+\d]/g, '')}`}
                          className="inline-flex items-center gap-1 hover:text-[#C8921F] tabular-nums"
                        >
                          <Phone className="w-3 h-3" aria-hidden="true" />
                          <span>{enq.phone}</span>
                        </a>
                        <a
                          href={`mailto:${enq.email}`}
                          className="hover:text-[#C8921F]"
                        >
                          {enq.email}
                        </a>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed bg-slate-50 dark:bg-slate-900/50 p-3 rounded-lg border border-slate-200/70 dark:border-slate-800">
                        {enq.message}
                      </p>

                      <div className="text-[11px] font-mono text-slate-400">
                        Received: {new Date(enq.createdAt).toLocaleString('en-IN')}
                      </div>
                    </div>

                    <div className="flex flex-wrap lg:flex-col items-center lg:items-end gap-2 shrink-0">
                      <select
                        aria-label={`Update status for ${enq.referenceCode}`}
                        value={enq.status}
                        onChange={async (e) => {
                          try {
                            const nextStatus = e.target
                              .value as PackageEnquiryStatus;
                            await updatePackageEnquiryStatus(enq.id, nextStatus);
                            showToast(
                              'success',
                              `Updated ${enq.referenceCode} status to ${nextStatus}.`
                            );
                          } catch (err) {
                            showToast(
                              'error',
                              err instanceof Error
                                ? err.message
                                : 'Status update failed.'
                            );
                          }
                        }}
                        className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-800 dark:text-slate-100"
                      >
                        {PACKAGE_ENQUIRY_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-1.5">
                        {waReply && (
                          <a
                            href={waReply}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-8 px-2.5 rounded-lg border border-emerald-600/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <MessageCircle
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            <span>WhatsApp</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteEnqId(enq.id)}
                          aria-label={`Delete enquiry ${enq.referenceCode}`}
                          className="h-8 px-2.5 rounded-lg border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SUB-TAB 4: PACKAGES PAGE HEADING, 99% ONLINE NOTE & SEO SETTINGS    */}
      {/* =================================================================== */}
      {subTab === 'page_settings' && canManagePackages && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (pageHeading.trim().length < 4 || pageSeoTitle.trim().length < 10) {
              showToast(
                'error',
                'Please provide a clear Packages Page Heading and SEO Title.'
              );
              return;
            }
            setSaving(true);
            try {
              await updateSiteConfig({
                packagesPageEyebrow: pageEyebrow.trim().slice(0, 80),
                packagesPageHeading: pageHeading.trim().slice(0, 140),
                packagesPageDescription: pageDescription.trim().slice(0, 420),
                packagesDeliveryNote: deliveryNote.trim().slice(0, 180),
                packagesPageSeoTitle: pageSeoTitle.trim().slice(0, 120),
                packagesPageSeoDescription: pageSeoDescription
                  .trim()
                  .slice(0, 320),
              });
              showToast(
                'success',
                'Updated /packages page headings, delivery note, and SEO metadata.'
              );
            } catch (err) {
              showToast(
                'error',
                err instanceof Error
                  ? err.message
                  : 'Failed to update page settings.'
              );
            } finally {
              setSaving(false);
            }
          }}
          className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div className="border-b border-slate-200 dark:border-slate-800 pb-3.5">
            <h3 className="text-sm font-semibold text-[#0B2559] dark:text-white">
              Packages Page Headings, Delivery Positioning &amp; SEO Metadata
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Customize the public <code className="font-mono">/packages</code>{' '}
              hero copy, 99% online delivery note, and Google Search
              title/description without editing code.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="pkg-page-eyebrow"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Hero Top Label / Eyebrow
              </label>
              <input
                id="pkg-page-eyebrow"
                type="text"
                maxLength={80}
                value={pageEyebrow}
                onChange={(e) => setPageEyebrow(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="pkg-page-heading"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                Primary H1 Subheading *
              </label>
              <input
                id="pkg-page-heading"
                type="text"
                maxLength={140}
                value={pageHeading}
                onChange={(e) => setPageHeading(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="pkg-page-desc"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Hero Introductory Description
            </label>
            <textarea
              id="pkg-page-desc"
              rows={2}
              maxLength={420}
              value={pageDescription}
              onChange={(e) => setPageDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label
              htmlFor="pkg-page-delivery"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              Online Delivery &amp; Pan-India Positioning Note
            </label>
            <input
              id="pkg-page-delivery"
              type="text"
              maxLength={180}
              value={deliveryNote}
              onChange={(e) => setDeliveryNote(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Search Engine Metadata (/packages)
            </h4>
            <div>
              <label
                htmlFor="pkg-page-seo-title"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                SEO Page Title (&lt;title&gt; &amp; Open Graph) *
              </label>
              <input
                id="pkg-page-seo-title"
                type="text"
                maxLength={120}
                value={pageSeoTitle}
                onChange={(e) => setPageSeoTitle(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="pkg-page-seo-desc"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
              >
                SEO Meta Description
              </label>
              <textarea
                id="pkg-page-seo-desc"
                rows={2}
                maxLength={320}
                value={pageSeoDescription}
                onChange={(e) => setPageSeoDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-xs font-semibold disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Page & SEO Settings'}
            </button>
          </div>
        </form>
      )}

      {/* PACKAGE CREATE / EDIT MODAL FORM */}
      {editingPkg && (
        <PackageFormModal
          pkg={editingPkg}
          isNew={isNewPkg}
          categories={packageCategories}
          errors={pkgErrors}
          saving={saving}
          onChange={setEditingPkg}
          onSubmit={handleSavePackage}
          onPreview={setPreviewPkg}
          onClose={() => {
            setEditingPkg(null);
            setIsNewPkg(false);
            setPkgErrors({});
          }}
        />
      )}

      {/* LIVE PREVIEW MODAL */}
      {previewPkg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Package card live preview"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4"
          onClick={() => setPreviewPkg(null)}
        >
          <div
            className="w-full max-w-md max-h-[86dvh] overflow-y-auto space-y-3 rounded-2xl pb-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-white px-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#E8BA4C]">
                Live Public Card Preview
              </span>
              <button
                type="button"
                onClick={() => setPreviewPkg(null)}
                aria-label="Close live preview"
                className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 inline-flex items-center justify-center"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <PackageCard
              pkg={previewPkg}
              categoryName={
                categoryNameMap.get(previewPkg.categoryId) ??
                previewPkg.categoryId
              }
              previewMode
              onSelectCta={() => {}}
              onViewDetails={() => {}}
            />
          </div>
        </div>
      )}

      {/* CONFIRM DELETE PACKAGE MODAL */}
      {confirmDeletePkg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm package deletion"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
          onClick={() => setConfirmDeletePkg(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-700 p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Delete &ldquo;{confirmDeletePkg.name}&rdquo;?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              This will permanently remove the package from the Firestore{' '}
              <code className="font-mono">packages</code> collection. You can
              alternatively unpublish or deactivate it to preserve historical
              scope.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeletePkg(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = confirmDeletePkg;
                  setConfirmDeletePkg(null);
                  try {
                    await deletePackage(target.id);
                    showToast('success', `Deleted "${target.name}".`);
                  } catch (err) {
                    showToast(
                      'error',
                      err instanceof Error ? err.message : 'Delete failed.'
                    );
                  }
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE ENQUIRY MODAL */}
      {confirmDeleteEnqId && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Confirm enquiry deletion"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
          onClick={() => setConfirmDeleteEnqId(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-700 p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Delete Package Enquiry?
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              This lead record will be removed from the package enquiries list.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteEnqId(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const id = confirmDeleteEnqId;
                  setConfirmDeleteEnqId(null);
                  try {
                    await deletePackageEnquiry(id);
                    showToast('success', 'Package enquiry deleted.');
                  } catch (err) {
                    showToast(
                      'error',
                      err instanceof Error ? err.message : 'Delete failed.'
                    );
                  }
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
