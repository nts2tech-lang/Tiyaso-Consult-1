import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BadgeIndianRupee,
  Eye,
  FileText,
  Globe,
  ListChecks,
  Palette,
  Plus,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AdvisoryPackage,
  PackageCardTheme,
  PackageCategory,
  PackageCategorySlug,
  PackageCtaType,
  PackageFeatureItem,
  PackageIconKey,
  PackagePricingType,
} from '../../types/advisory';
import { formatPackagePrice, reorderList } from '../../utils/packages';
import { slugify } from '../../utils/validators';
import { PACKAGE_ICON_OPTIONS, PackageIcon } from '../PackageIcon';

export const PACKAGE_IMAGE_PRESETS: Array<{ label: string; url: string }> = [
  {
    label: 'Business Growth Visual',
    url: '/src/assets/images/hero_business_growth_1795683093712.jpg',
  },
  {
    label: 'NGO Impact Visual',
    url: '/src/assets/images/hero_ngo_impact_1795683097418.jpg',
  },
  {
    label: 'Play School Campus Visual',
    url: '/src/assets/images/hero_playschool_setup_1795683095918.jpg',
  },
  {
    label: 'Election Strategy Visual',
    url: '/src/assets/images/hero_election_warroom_1795683097715.jpg',
  },
  {
    label: 'Digital Classroom Visual',
    url: '/assets/aistudio/1_-Tiyaso_638ae180.jpg',
  },
  {
    label: 'Studio Creator Visual',
    url: '/src/assets/images/online_teaching_studio_setup_1797947918086.jpg',
  },
  {
    label: 'Lab Bulk Setup Visual',
    url: '/src/assets/images/bulk_computer_lab_setup_1797948185844.jpg',
  },
];

type ModalSectionTab = 'general' | 'pricing' | 'features' | 'design' | 'seo';

const FIELD_TO_TAB: Record<string, ModalSectionTab> = {
  name: 'general',
  slug: 'general',
  shortDescription: 'general',
  ctaText: 'general',
  ctaCustomUrl: 'general',
  displayOrder: 'general',
  price: 'pricing',
  previousPrice: 'pricing',
  features: 'features',
  image: 'design',
};

interface PackageFormModalProps {
  pkg: AdvisoryPackage;
  isNew: boolean;
  categories: PackageCategory[];
  errors: Record<string, string>;
  saving: boolean;
  onChange: (next: AdvisoryPackage) => void;
  onSubmit: (e: React.FormEvent) => void;
  onPreview: (pkg: AdvisoryPackage) => void;
  onClose: () => void;
}

export function PackageFormModal({
  pkg,
  isNew,
  categories,
  errors,
  saving,
  onChange,
  onSubmit,
  onPreview,
  onClose,
}: PackageFormModalProps) {
  const [activeSection, setActiveSection] = useState<ModalSectionTab>('general');
  const [newFeatureText, setNewFeatureText] = useState('');
  const [newFeatureDesc, setNewFeatureDesc] = useState('');
  const [newFeatureHighlight, setNewFeatureHighlight] = useState(false);
  const [newBenefitText, setNewBenefitText] = useState('');

  // Close modal cleanly on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // If validation errors appear on submit, switch to the first tab containing an error
  useEffect(() => {
    const errorKeys = Object.keys(errors);
    if (errorKeys.length === 0) return;
    const targetTab = FIELD_TO_TAB[errorKeys[0]];
    if (targetTab) {
      setActiveSection(targetTab);
    }
  }, [errors]);

  const tabErrorCounts = useMemo(() => {
    const counts: Record<ModalSectionTab, number> = {
      general: 0,
      pricing: 0,
      features: 0,
      design: 0,
      seo: 0,
    };
    Object.keys(errors).forEach((k) => {
      const tab = FIELD_TO_TAB[k] ?? 'general';
      counts[tab] += 1;
    });
    return counts;
  }, [errors]);

  const formattedPrice = useMemo(() => formatPackagePrice(pkg), [pkg]);

  const handleAddFeature = () => {
    if (newFeatureText.trim().length < 2) return;
    const item: PackageFeatureItem = {
      id: `feat-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      text: newFeatureText.trim().slice(0, 140),
      description: newFeatureDesc.trim().slice(0, 220),
      highlighted: newFeatureHighlight,
    };
    onChange({
      ...pkg,
      features: [...pkg.features, item],
    });
    setNewFeatureText('');
    setNewFeatureDesc('');
    setNewFeatureHighlight(false);
  };

  const handleMoveFeature = (idx: number, dir: 'up' | 'down') => {
    const target = dir === 'up' ? idx - 1 : idx + 1;
    onChange({
      ...pkg,
      features: reorderList(pkg.features, idx, target),
    });
  };

  const handleRemoveFeature = (id: string) => {
    onChange({
      ...pkg,
      features: pkg.features.filter((f) => f.id !== id),
    });
  };

  const handleAddBenefit = () => {
    if (!newBenefitText.trim()) return;
    onChange({
      ...pkg,
      additionalBenefits: [
        ...pkg.additionalBenefits,
        newBenefitText.trim().slice(0, 140),
      ],
    });
    setNewBenefitText('');
  };

  const sectionTabs: Array<{
    id: ModalSectionTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'general', label: 'General & CTA', icon: FileText },
    { id: 'pricing', label: 'Pricing', icon: BadgeIndianRupee },
    { id: 'features', label: `Features (${pkg.features.length})`, icon: ListChecks },
    { id: 'design', label: 'Design', icon: Palette },
    { id: 'seo', label: 'SEO', icon: Globe },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="package-form-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <form
        onSubmit={onSubmit}
        noValidate
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-4xl max-h-[92dvh] bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-700 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Sticky Modal Header */}
        <div className="bg-[#061229] text-white px-5 sm:px-6 py-4 flex items-center justify-between gap-4 border-b border-slate-800 shrink-0">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#E8BA4C]">
              Firestore Packages Collection · CRUD Editor
            </div>
            <h3
              id="package-form-modal-title"
              className="text-base sm:text-lg font-semibold text-white truncate mt-0.5"
            >
              {isNew ? 'Create New Consulting Package' : `Edit Package: ${pkg.name}`}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onPreview(pkg)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Live Preview</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close package editor modal"
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Section Tabs Bar */}
        <div
          role="tablist"
          aria-label="Package editor sections"
          className="px-5 sm:px-6 py-2.5 bg-slate-50 dark:bg-[#0B1528] border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0"
        >
          {sectionTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id;
            const errCount = tabErrorCounts[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveSection(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
                {errCount > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                    {errCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* TAB 1: GENERAL & CTA */}
          {activeSection === 'general' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="pkg-category"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Category *
                  </label>
                  <select
                    id="pkg-category"
                    value={pkg.categoryId}
                    onChange={(e) =>
                      onChange({
                        ...pkg,
                        categoryId: e.target.value as PackageCategorySlug,
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.displayTitle}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pkg-name"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Package Name *
                  </label>
                  <input
                    id="pkg-name"
                    type="text"
                    maxLength={120}
                    value={pkg.name}
                    onChange={(e) => {
                      const nextName = e.target.value;
                      onChange({
                        ...pkg,
                        name: nextName,
                        slug: isNew ? slugify(nextName) : pkg.slug,
                      });
                    }}
                    placeholder="e.g. Business Growth Package"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                  />
                  {errors.name && (
                    <p className="mt-1 text-xs text-rose-600">{errors.name}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="pkg-slug"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    URL Slug *
                  </label>
                  <input
                    id="pkg-slug"
                    type="text"
                    maxLength={120}
                    value={pkg.slug}
                    onChange={(e) =>
                      onChange({
                        ...pkg,
                        slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''),
                      })
                    }
                    placeholder="business-growth-package"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono text-slate-900 dark:text-white"
                  />
                  {errors.slug && (
                    <p className="mt-1 text-xs text-rose-600">{errors.slug}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="pkg-subtitle"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Package Subtitle
                  </label>
                  <input
                    id="pkg-subtitle"
                    type="text"
                    maxLength={180}
                    value={pkg.subtitle}
                    onChange={(e) => onChange({ ...pkg, subtitle: e.target.value })}
                    placeholder="Short executive positioning tagline"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="pkg-short-desc"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Short Description (Shown on Card) *
                </label>
                <textarea
                  id="pkg-short-desc"
                  rows={2}
                  maxLength={400}
                  value={pkg.shortDescription}
                  onChange={(e) =>
                    onChange({ ...pkg, shortDescription: e.target.value })
                  }
                  placeholder="Concise consulting value proposition shown directly on the package card..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                />
                {errors.shortDescription && (
                  <p className="mt-1 text-xs text-rose-600">
                    {errors.shortDescription}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="pkg-full-desc"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Full Description (Shown in Inline Read More &amp; Details Modal)
                </label>
                <textarea
                  id="pkg-full-desc"
                  rows={3}
                  maxLength={2000}
                  value={pkg.fullDescription}
                  onChange={(e) =>
                    onChange({ ...pkg, fullDescription: e.target.value })
                  }
                  placeholder="Detailed scope overview, ideal client profile, and delivery milestones..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  CTA Button, Order &amp; Publication Status
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="pkg-cta-text"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      CTA Button Text *
                    </label>
                    <input
                      id="pkg-cta-text"
                      type="text"
                      maxLength={60}
                      value={pkg.ctaText}
                      onChange={(e) => onChange({ ...pkg, ctaText: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                    />
                    {errors.ctaText && (
                      <p className="mt-1 text-xs text-rose-600">{errors.ctaText}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="pkg-cta-type"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      CTA Action Type
                    </label>
                    <select
                      id="pkg-cta-type"
                      value={pkg.ctaType}
                      onChange={(e) =>
                        onChange({
                          ...pkg,
                          ctaType: e.target.value as PackageCtaType,
                        })
                      }
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                    >
                      <option value="enquiry">Open Package Enquiry Modal</option>
                      <option value="contact">Navigate to Contact Us</option>
                      <option value="whatsapp">Direct WhatsApp Enquiry</option>
                      <option value="custom_link">Custom URL Link</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="pkg-order"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Display Order (1–500)
                    </label>
                    <input
                      id="pkg-order"
                      type="number"
                      min={1}
                      max={500}
                      value={pkg.displayOrder}
                      onChange={(e) =>
                        onChange({
                          ...pkg,
                          displayOrder: Number(e.target.value) || 1,
                        })
                      }
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono text-slate-900 dark:text-white"
                    />
                    {errors.displayOrder && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.displayOrder}
                      </p>
                    )}
                  </div>
                </div>

                {pkg.ctaType === 'custom_link' && (
                  <div>
                    <label
                      htmlFor="pkg-cta-url"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Custom CTA URL *
                    </label>
                    <input
                      id="pkg-cta-url"
                      type="url"
                      maxLength={300}
                      value={pkg.ctaCustomUrl}
                      onChange={(e) =>
                        onChange({ ...pkg, ctaCustomUrl: e.target.value })
                      }
                      placeholder="https://... or /contact"
                      className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                    />
                    {errors.ctaCustomUrl && (
                      <p className="mt-1 text-xs text-rose-600">
                        {errors.ctaCustomUrl}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="pkg-terms"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Terms, Conditions &amp; Compliance Note (Optional)
                  </label>
                  <textarea
                    id="pkg-terms"
                    rows={2}
                    maxLength={1000}
                    value={pkg.termsAndConditions}
                    onChange={(e) =>
                      onChange({ ...pkg, termsAndConditions: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-6 text-xs text-slate-700 dark:text-slate-300">
                  <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pkg.isPublished}
                      onChange={(e) =>
                        onChange({ ...pkg, isPublished: e.target.checked })
                      }
                    />
                    <span>Published (Visible on /packages when Active)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pkg.isActive}
                      onChange={(e) =>
                        onChange({ ...pkg, isActive: e.target.checked })
                      }
                    />
                    <span>Active</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PRICING */}
          {activeSection === 'pricing' && (
            <div className="space-y-5">
              {/* Live Price Display Preview */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Public Card Price Preview
                  </div>
                  <div className="mt-1 flex items-baseline gap-2.5 flex-wrap">
                    <span className="text-xl font-bold text-[#0B2559] dark:text-white tabular-nums">
                      {formattedPrice.primaryLabel}
                    </span>
                    {formattedPrice.previousLabel && (
                      <span className="text-sm line-through text-slate-400 tabular-nums">
                        {formattedPrice.previousLabel}
                      </span>
                    )}
                    {formattedPrice.discountBadge && (
                      <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
                        {formattedPrice.discountBadge}
                      </span>
                    )}
                  </div>
                </div>
                {pkg.duration && (
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Duration: <strong className="text-slate-800 dark:text-slate-200">{pkg.duration}</strong>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label
                    htmlFor="pkg-pricing-type"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Pricing Type
                  </label>
                  <select
                    id="pkg-pricing-type"
                    value={pkg.pricingType}
                    onChange={(e) => {
                      const pricingType = e.target.value as PackagePricingType;
                      onChange({
                        ...pkg,
                        pricingType,
                        price: pricingType === 'contact' ? null : pkg.price,
                        previousPrice:
                          pricingType === 'contact' ? null : pkg.previousPrice,
                      });
                    }}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="contact">Contact for Price</option>
                    <option value="fixed">Fixed Price</option>
                    <option value="starting_from">Starting From</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pkg-currency"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Currency
                  </label>
                  <select
                    id="pkg-currency"
                    value={pkg.currency}
                    onChange={(e) => onChange({ ...pkg, currency: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pkg-duration"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Package Duration
                  </label>
                  <input
                    id="pkg-duration"
                    type="text"
                    maxLength={80}
                    value={pkg.duration}
                    onChange={(e) => onChange({ ...pkg, duration: e.target.value })}
                    placeholder="e.g. 6–8 Weeks Engagement"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                {pkg.pricingType !== 'contact' && (
                  <>
                    <div>
                      <label
                        htmlFor="pkg-price"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Current Price ({pkg.currency}) *
                      </label>
                      <input
                        id="pkg-price"
                        type="number"
                        min={1}
                        value={pkg.price ?? ''}
                        onChange={(e) =>
                          onChange({
                            ...pkg,
                            price: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        placeholder="e.g. 49000"
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono text-slate-900 dark:text-white"
                      />
                      {errors.price && (
                        <p className="mt-1 text-xs text-rose-600">{errors.price}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="pkg-prev-price"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Previous / Crossed-out Price (Optional)
                      </label>
                      <input
                        id="pkg-prev-price"
                        type="number"
                        min={1}
                        value={pkg.previousPrice ?? ''}
                        onChange={(e) =>
                          onChange({
                            ...pkg,
                            previousPrice: e.target.value
                              ? Number(e.target.value)
                              : null,
                          })
                        }
                        placeholder="e.g. 60000"
                        className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono text-slate-900 dark:text-white"
                      />
                      {errors.previousPrice && (
                        <p className="mt-1 text-xs text-rose-600">
                          {errors.previousPrice}
                        </p>
                      )}
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="pkg-discount-label"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Discount Label (Optional — auto-calculated if blank)
                  </label>
                  <input
                    id="pkg-discount-label"
                    type="text"
                    maxLength={40}
                    value={pkg.discountLabel}
                    onChange={(e) =>
                      onChange({ ...pkg, discountLabel: e.target.value })
                    }
                    placeholder="e.g. Save 18%"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FEATURES & BENEFITS */}
          {activeSection === 'features' && (
            <div className="space-y-5">
              {errors.features && (
                <p className="text-xs text-rose-600">{errors.features}</p>
              )}

              <div className="space-y-2.5">
                {pkg.features.map((feat, idx) => (
                  <div
                    key={feat.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row gap-2.5 items-start sm:items-center"
                  >
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
                      <input
                        type="text"
                        maxLength={140}
                        aria-label={`Feature ${idx + 1} title`}
                        value={feat.text}
                        onChange={(e) => {
                          const next = pkg.features.map((f, i) =>
                            i === idx ? { ...f, text: e.target.value } : f
                          );
                          onChange({ ...pkg, features: next });
                        }}
                        className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white"
                      />
                      <input
                        type="text"
                        maxLength={220}
                        aria-label={`Feature ${idx + 1} description`}
                        value={feat.description ?? ''}
                        onChange={(e) => {
                          const next = pkg.features.map((f, i) =>
                            i === idx ? { ...f, description: e.target.value } : f
                          );
                          onChange({ ...pkg, features: next });
                        }}
                        placeholder="Optional short description"
                        className="h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300"
                      />
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const next = pkg.features.map((f, i) =>
                            i === idx ? { ...f, highlighted: !f.highlighted } : f
                          );
                          onChange({ ...pkg, features: next });
                        }}
                        title="Highlight important feature"
                        aria-label={`Toggle highlight for feature ${idx + 1}`}
                        className={`p-1.5 rounded-lg border text-xs ${
                          feat.highlighted
                            ? 'bg-[#C8921F]/20 border-[#C8921F] text-[#9A6A0C] dark:text-[#E8BA4C]'
                            : 'border-slate-300 dark:border-slate-700 text-slate-400'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveFeature(idx, 'up')}
                        aria-label={`Move feature ${idx + 1} up`}
                        className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === pkg.features.length - 1}
                        onClick={() => handleMoveFeature(idx, 'down')}
                        aria-label={`Move feature ${idx + 1} down`}
                        className="p-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveFeature(feat.id)}
                        aria-label={`Delete feature ${idx + 1}`}
                        className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add New Feature Row */}
              <div className="p-3.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                <input
                  type="text"
                  maxLength={140}
                  value={newFeatureText}
                  onChange={(e) => setNewFeatureText(e.target.value)}
                  placeholder="New included service / feature title"
                  aria-label="New feature title"
                  className="sm:col-span-5 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  maxLength={220}
                  value={newFeatureDesc}
                  onChange={(e) => setNewFeatureDesc(e.target.value)}
                  placeholder="Optional feature description"
                  aria-label="New feature description"
                  className="sm:col-span-4 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
                <label className="sm:col-span-1 inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newFeatureHighlight}
                    onChange={(e) => setNewFeatureHighlight(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Key</span>
                </label>
                <button
                  type="button"
                  onClick={handleAddFeature}
                  className="sm:col-span-2 h-9 px-3 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold inline-flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Feature</span>
                </button>
              </div>

              {/* Additional Benefits */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Additional Benefits ({pkg.additionalBenefits.length})
                </div>
                <div className="flex flex-wrap gap-2">
                  {pkg.additionalBenefits.map((ben, idx) => (
                    <div
                      key={`ben-${idx}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200"
                    >
                      <Sparkles className="w-3 h-3 text-[#C8921F]" aria-hidden="true" />
                      <span>{ben}</span>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...pkg,
                            additionalBenefits: pkg.additionalBenefits.filter(
                              (_, i) => i !== idx
                            ),
                          })
                        }
                        aria-label={`Remove benefit ${idx + 1}`}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <X className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={140}
                    value={newBenefitText}
                    onChange={(e) => setNewBenefitText(e.target.value)}
                    placeholder="Add an extra consulting benefit (e.g. Dedicated coordinator)"
                    aria-label="New additional benefit"
                    className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleAddBenefit}
                    className="h-9 px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Add Benefit
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DESIGN & VISUALS */}
          {activeSection === 'design' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="pkg-theme"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Card Theme
                  </label>
                  <select
                    id="pkg-theme"
                    value={pkg.cardTheme}
                    onChange={(e) =>
                      onChange({
                        ...pkg,
                        cardTheme: e.target.value as PackageCardTheme,
                      })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="classic">Classic White / Slate</option>
                    <option value="navy">Deep Navy Flagship</option>
                    <option value="gold">Refined Gold Accent</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pkg-icon"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Package Icon
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="w-10 h-10 rounded-lg bg-[#0B2559]/10 dark:bg-slate-800 text-[#0B2559] dark:text-[#E8BA4C] inline-flex items-center justify-center shrink-0">
                      <PackageIcon icon={pkg.icon} className="w-5 h-5" />
                    </span>
                    <select
                      id="pkg-icon"
                      value={pkg.icon}
                      onChange={(e) =>
                        onChange({
                          ...pkg,
                          icon: e.target.value as PackageIconKey,
                        })
                      }
                      className="flex-1 h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                    >
                      {PACKAGE_ICON_OPTIONS.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="pkg-badge"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Badge Text
                  </label>
                  <input
                    id="pkg-badge"
                    type="text"
                    maxLength={40}
                    value={pkg.badgeText}
                    onChange={(e) => onChange({ ...pkg, badgeText: e.target.value })}
                    placeholder="Recommended / Popular / Best Value"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pkg-image"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Package Cover Visual URL (Optional)
                  </label>
                  <input
                    id="pkg-image"
                    type="text"
                    maxLength={500}
                    value={pkg.image}
                    onChange={(e) => onChange({ ...pkg, image: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                  {errors.image && (
                    <p className="mt-1 text-xs text-rose-600">{errors.image}</p>
                  )}
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {PACKAGE_IMAGE_PRESETS.map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => onChange({ ...pkg, image: preset.url })}
                        className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-[#0B2559] dark:hover:text-[#E8BA4C]"
                      >
                        {preset.label.split(' ')[0]}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => onChange({ ...pkg, image: '' })}
                      className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-rose-600"
                    >
                      None
                    </button>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Highlight Flags &amp; Scope Indicator
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 dark:text-slate-300">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pkg.isRecommended}
                      onChange={(e) =>
                        onChange({ ...pkg, isRecommended: e.target.checked })
                      }
                    />
                    <span>Highlight as Recommended Package</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pkg.isPopular}
                      onChange={(e) =>
                        onChange({ ...pkg, isPopular: e.target.checked })
                      }
                    />
                    <span>Mark as Popular</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pkg.isFeatured}
                      onChange={(e) =>
                        onChange({ ...pkg, isFeatured: e.target.checked })
                      }
                    />
                    <span>Mark as Featured</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pkg.isDraftSample}
                      onChange={(e) =>
                        onChange({ ...pkg, isDraftSample: e.target.checked })
                      }
                    />
                    <span>Show Draft Sample Scope Notice</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: SEO METADATA */}
          {activeSection === 'seo' && (
            <div className="space-y-5">
              {/* Compact Search Snippet Preview */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-1">
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Search Snippet Preview
                </div>
                <div className="text-sm font-medium text-[#1a0dab] dark:text-blue-400 truncate">
                  {pkg.seoTitle || pkg.name || 'Package Title'} | TiyaSo Advisory Consultation
                </div>
                <div className="text-xs text-emerald-700 dark:text-emerald-400 font-mono truncate">
                  https://tiyaso.com{pkg.canonicalUrl || '/packages'}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                  {pkg.seoDescription ||
                    pkg.shortDescription ||
                    'Add an SEO meta description to summarize this advisory package for search engines.'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="pkg-seo-title"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    SEO Title
                  </label>
                  <input
                    id="pkg-seo-title"
                    type="text"
                    maxLength={160}
                    value={pkg.seoTitle}
                    onChange={(e) => onChange({ ...pkg, seoTitle: e.target.value })}
                    placeholder="e.g. Business Growth Consulting Package | TiyaSo"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pkg-canonical"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Canonical URL
                  </label>
                  <input
                    id="pkg-canonical"
                    type="text"
                    maxLength={300}
                    value={pkg.canonicalUrl}
                    onChange={(e) =>
                      onChange({ ...pkg, canonicalUrl: e.target.value })
                    }
                    placeholder="/packages"
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="pkg-seo-desc"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Meta Description
                </label>
                <textarea
                  id="pkg-seo-desc"
                  rows={2}
                  maxLength={320}
                  value={pkg.seoDescription}
                  onChange={(e) =>
                    onChange({ ...pkg, seoDescription: e.target.value })
                  }
                  placeholder="Clear, keyword-relevant summary for Google Search and AI search systems..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="pkg-og-title"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Open Graph Title
                  </label>
                  <input
                    id="pkg-og-title"
                    type="text"
                    maxLength={160}
                    value={pkg.ogTitle}
                    onChange={(e) => onChange({ ...pkg, ogTitle: e.target.value })}
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pkg-og-desc"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Open Graph Description
                  </label>
                  <input
                    id="pkg-og-desc"
                    type="text"
                    maxLength={320}
                    value={pkg.ogDescription}
                    onChange={(e) =>
                      onChange({ ...pkg, ogDescription: e.target.value })
                    }
                    className="w-full h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Modal Footer */}
        <div className="px-5 sm:px-6 py-4 bg-slate-50 dark:bg-[#0B1528] border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onPreview(pkg)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Preview Before Publishing</span>
          </button>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-xs font-semibold disabled:opacity-60"
            >
              {saving ? 'Saving...' : isNew ? 'Create Package' : 'Save Changes'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
