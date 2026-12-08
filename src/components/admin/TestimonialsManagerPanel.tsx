import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CloudUpload,
  Eye,
  EyeOff,
  ImagePlus,
  MessageSquareQuote,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useAdvisory } from '../../context/AdvisoryContext';
import { VERTICALS, VERTICAL_LIST } from '../../data/catalog';
import type { Testimonial, VerticalSlug } from '../../types/advisory';
import { getInitials } from '../../utils/carousel';
import {
  isValidTestimonialLogoUrl,
  validateTestimonialWithZod,
} from '../../utils/enquirySchemas';
import { hasPermission } from '../../utils/rbac';
import { Image } from '../Image';

interface TestimonialDraft {
  id?: string;
  name: string;
  role: string;
  organization: string;
  city: string;
  vertical: VerticalSlug;
  quote: string;
  outcome: string;
  metricValue: string;
  metricLabel: string;
  engagementScope: string;
  timeframe: string;
  logoUrl: string;
  active: boolean;
  order: number;
  createdAt?: string;
}

const EMPTY_DRAFT: TestimonialDraft = {
  name: '',
  role: '',
  organization: '',
  city: '',
  vertical: 'business-growth',
  quote: '',
  outcome: '',
  metricValue: '',
  metricLabel: '',
  engagementScope: '',
  timeframe: '',
  logoUrl: '',
  active: true,
  order: 1,
};

const MAX_LOGO_DATA_URL_LENGTH = 420000;

async function compressLogoFileToDataUrl(file: File): Promise<string> {
  const allowedTypes = [
    'image/png',
    'image/jpeg',
    'image/jpg',
    'image/webp',
    'image/svg+xml',
  ];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Please upload a PNG, JPG, WebP, or SVG logo file.');
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error('Selected file is too large (max 4 MB before compression).');
  }

  const readAsDataUrl = (): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read the selected file.'));
      reader.readAsDataURL(file);
    });

  const rawDataUrl = await readAsDataUrl();

  // Keep clean SVGs directly if within Firestore limit
  if (file.type === 'image/svg+xml') {
    if (rawDataUrl.length > MAX_LOGO_DATA_URL_LENGTH) {
      throw new Error(
        'SVG file is too large for Firestore storage. Please optimize or use PNG/WebP.'
      );
    }
    return rawDataUrl;
  }

  // Resize/compress raster logos onto an offscreen canvas (max 320x320)
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const maxDim = 320;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        if (rawDataUrl.length <= MAX_LOGO_DATA_URL_LENGTH) {
          resolve(rawDataUrl);
        } else {
          reject(new Error('Logo file is too large. Please resize under 300 KB.'));
        }
        return;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      // Prefer PNG to preserve transparent backgrounds, fall back to WebP/JPEG if needed
      let output = canvas.toDataURL('image/png');
      if (output.length > MAX_LOGO_DATA_URL_LENGTH) {
        output = canvas.toDataURL('image/webp', 0.86);
      }
      if (output.length > MAX_LOGO_DATA_URL_LENGTH) {
        output = canvas.toDataURL('image/jpeg', 0.82);
      }
      if (output.length > MAX_LOGO_DATA_URL_LENGTH) {
        reject(
          new Error(
            'Compressed logo still exceeds size limit. Please upload a smaller image.'
          )
        );
        return;
      }
      resolve(output);
    };
    img.onerror = () =>
      reject(new Error('Unable to process the selected image file.'));
    img.src = rawDataUrl;
  });
}

export function TestimonialsManagerPanel() {
  const {
    activeRole,
    adminSessionMode,
    testimonials,
    siteConfig,
    updateSiteConfig,
    saveTestimonial,
    deleteTestimonial,
    toggleTestimonialActive,
    reorderTestimonial,
    syncTestimonialsToCloud,
  } = useAdvisory();

  const canManage = hasPermission(activeRole, 'manage_testimonials');

  // Section header copy editor
  const [eyebrow, setEyebrow] = useState(
    siteConfig.testimonialsEyebrow ?? 'Verified Client Outcomes'
  );
  const [heading, setHeading] = useState(
    siteConfig.testimonialsHeading ??
      'Trusted by Founders, Educators, Trustees & Campaign Teams'
  );
  const [sectionSaving, setSectionSaving] = useState(false);
  const [sectionNotice, setSectionNotice] = useState('');
  const [sectionError, setSectionError] = useState('');

  useEffect(() => {
    setEyebrow(siteConfig.testimonialsEyebrow ?? 'Verified Client Outcomes');
    setHeading(
      siteConfig.testimonialsHeading ??
        'Trusted by Founders, Educators, Trustees & Campaign Teams'
    );
  }, [siteConfig.testimonialsEyebrow, siteConfig.testimonialsHeading]);

  // Add / Edit testimonial form state
  const [draft, setDraft] = useState<TestimonialDraft>(() => ({
    ...EMPTY_DRAFT,
    order: testimonials.length + 1,
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formNotice, setFormNotice] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  // Directory filters, delete confirmation, cloud sync
  const [filterVertical, setFilterVertical] = useState<VerticalSlug | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  const editorRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isEditing = Boolean(draft.id);

  const sortedTestimonials = useMemo(
    () =>
      [...testimonials].sort((a, b) => (a.order ?? 999) - (b.order ?? 999)),
    [testimonials]
  );

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedTestimonials.filter((item) => {
      if (filterVertical !== 'all' && item.vertical !== filterVertical) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.organization.toLowerCase().includes(q) ||
        item.role.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.outcome.toLowerCase().includes(q) ||
        item.quote.toLowerCase().includes(q)
      );
    });
  }, [sortedTestimonials, filterVertical, searchQuery]);

  const activeCount = testimonials.filter((t) => t.active !== false).length;
  const withLogoCount = testimonials.filter((t) => Boolean(t.logoUrl?.trim())).length;

  const resetForm = () => {
    setDraft({
      ...EMPTY_DRAFT,
      order: testimonials.length + 1,
    });
    setErrors({});
    setFormError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const startEdit = (item: Testimonial) => {
    setDraft({
      id: item.id,
      name: item.name,
      role: item.role,
      organization: item.organization,
      city: item.city,
      vertical: item.vertical,
      quote: item.quote,
      outcome: item.outcome,
      metricValue: item.metricValue ?? '',
      metricLabel: item.metricLabel ?? '',
      engagementScope: item.engagementScope ?? '',
      timeframe: item.timeframe ?? '',
      logoUrl: item.logoUrl ?? '',
      active: item.active !== false,
      order: item.order ?? 1,
      createdAt: item.createdAt,
    });
    setErrors({});
    setFormError('');
    setFormNotice('');
    editorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSaveSectionCopy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setSectionSaving(true);
    setSectionNotice('');
    setSectionError('');
    try {
      await updateSiteConfig({
        testimonialsEyebrow: eyebrow.trim().slice(0, 120) || 'Verified Client Outcomes',
        testimonialsHeading:
          heading.trim().slice(0, 180) ||
          'Trusted by Founders, Educators, Trustees & Campaign Teams',
      });
      setSectionNotice('Carousel heading updated and synced to Cloud Firestore.');
    } catch (err) {
      setSectionError(
        err instanceof Error ? err.message : 'Unable to update carousel heading.'
      );
    } finally {
      setSectionSaving(false);
    }
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.logoUrl;
      return next;
    });
    try {
      const dataUrl = await compressLogoFileToDataUrl(file);
      setDraft((prev) => ({ ...prev, logoUrl: dataUrl }));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        logoUrl: err instanceof Error ? err.message : 'Failed to upload logo.',
      }));
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmitTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setFormNotice('');
    setFormError('');

    const validation = validateTestimonialWithZod({
      name: draft.name,
      role: draft.role,
      organization: draft.organization,
      city: draft.city,
      vertical: draft.vertical,
      quote: draft.quote,
      outcome: draft.outcome,
      metricValue: draft.metricValue,
      metricLabel: draft.metricLabel,
      engagementScope: draft.engagementScope,
      timeframe: draft.timeframe,
      logoUrl: draft.logoUrl,
      active: draft.active,
      order: Number(draft.order) || testimonials.length + 1,
    });

    if (!validation.success || !validation.data) {
      setErrors(validation.errors);
      setFormError('Please review the highlighted fields before saving.');
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      const saved = await saveTestimonial({
        id: draft.id,
        createdAt: draft.createdAt,
        ...validation.data,
      });
      setFormNotice(
        isEditing
          ? `Updated testimonial for "${saved.name}" (${saved.organization}).`
          : `Added new testimonial for "${saved.name}" (${saved.organization}).`
      );
      resetForm();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to save testimonial right now.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!canManage) return;
    setFormError('');
    try {
      await deleteTestimonial(id);
      if (draft.id === id) {
        resetForm();
      }
      setConfirmDeleteId(null);
      setFormNotice('Testimonial deleted successfully.');
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to delete testimonial.'
      );
    }
  };

  const handleSyncToCloud = async () => {
    setSyncingCloud(true);
    setSyncMessage('');
    try {
      const count = await syncTestimonialsToCloud();
      setSyncMessage(`Synced ${count} testimonials to Cloud Firestore.`);
    } catch (err) {
      setSyncMessage(
        err instanceof Error ? err.message : 'Failed to sync testimonials.'
      );
    } finally {
      setSyncingCloud(false);
    }
  };

  const previewLogoValid =
    Boolean(draft.logoUrl.trim()) && isValidTestimonialLogoUrl(draft.logoUrl);

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[#0B2559] dark:text-white font-sans flex items-center gap-2">
            <MessageSquareQuote className="w-5 h-5 text-[#C8921F]" aria-hidden="true" />
            <span>Client Testimonials &amp; Logos CMS</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Edit all testimonial text, client quotes, measurable outcomes, client
            organization logos, visibility, and carousel order across HomePage and
            vertical landing pages.
          </p>
        </div>

        {canManage && adminSessionMode === 'firebase' && (
          <button
            type="button"
            onClick={() => void handleSyncToCloud()}
            disabled={syncingCloud}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1B33] text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:border-[#C8921F] disabled:opacity-50 shrink-0"
          >
            <CloudUpload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{syncingCloud ? 'Syncing...' : 'Sync All to Firestore'}</span>
          </button>
        )}
      </div>

      {syncMessage && (
        <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200">
          {syncMessage}
        </div>
      )}

      {!canManage && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
          Your active role does not include <strong>manage_testimonials</strong>{' '}
          permission. You are viewing client testimonials in read-only mode.
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-4 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Total Stories
          </div>
          <div className="text-xl font-mono font-semibold text-[#0B2559] dark:text-[#E0A82E] tabular-nums mt-0.5">
            {testimonials.length}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Published on Site
          </div>
          <div className="text-xl font-mono font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
            {activeCount}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            Custom Client Logos
          </div>
          <div className="text-xl font-mono font-semibold text-[#0B2559] dark:text-white tabular-nums mt-0.5">
            {withLogoCount}
          </div>
        </div>
      </div>

      {/* Carousel Section Heading Copy Editor */}
      {canManage && (
        <form
          onSubmit={handleSaveSectionCopy}
          className="p-5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Homepage Carousel Section Text
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Customize the eyebrow label and main heading shown above the client
                testimonials carousel.
              </p>
            </div>
            <button
              type="submit"
              disabled={sectionSaving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold hover:opacity-95 disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{sectionSaving ? 'Saving...' : 'Save Section Copy'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Section Eyebrow Label
              </label>
              <input
                type="text"
                maxLength={120}
                value={eyebrow}
                onChange={(e) => setEyebrow(e.target.value)}
                placeholder="Verified Client Outcomes"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Section Main Heading
              </label>
              <input
                type="text"
                maxLength={180}
                value={heading}
                onChange={(e) => setHeading(e.target.value)}
                placeholder="Trusted by Founders, Educators, Trustees & Campaign Teams"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {sectionError && (
            <p
              role="alert"
              className="text-xs text-rose-700 dark:text-rose-400 flex items-center gap-1.5"
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{sectionError}</span>
            </p>
          )}
          {sectionNotice && (
            <p
              role="status"
              className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{sectionNotice}</span>
            </p>
          )}
        </form>
      )}

      {/* Add / Edit Testimonial Editor */}
      {canManage && (
        <div
          ref={editorRef}
          className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                {isEditing ? (
                  <>
                    <Pencil className="w-4 h-4 text-[#C8921F]" aria-hidden="true" />
                    <span>Edit Client Testimonial</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 text-[#C8921F]" aria-hidden="true" />
                    <span>Add New Client Testimonial</span>
                  </>
                )}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isEditing
                  ? `Editing story for ${draft.name || 'selected client'} (${draft.id}).`
                  : 'Create a new verified client success story with custom text, metrics, and organization logo.'}
              </p>
            </div>

            {isEditing && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cancel Edit</span>
              </button>
            )}
          </div>

          {formNotice && (
            <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{formNotice}</span>
            </div>
          )}

          {formError && (
            <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmitTestimonial} className="space-y-4">
            {/* Client Logo Upload & URL Manager */}
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 dark:border-slate-700 p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                  {previewLogoValid ? (
                    <Image
                      src={draft.logoUrl}
                      alt="Client organization logo preview"
                      width={64}
                      height={64}
                      className="max-w-full max-h-full object-contain"
                    />
                  ) : (
                    <div className="w-full h-full rounded-lg bg-[#0B2559] text-[#F0C466] flex items-center justify-center text-sm font-mono font-semibold">
                      {draft.name ? getInitials(draft.name) : <ImagePlus className="w-5 h-5" />}
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={handleLogoFileChange}
                      className="hidden"
                      id="testimonial-logo-upload"
                    />
                    <label
                      htmlFor="testimonial-logo-upload"
                      className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold hover:opacity-95"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {uploadingLogo ? 'Processing...' : 'Upload Client Logo'}
                      </span>
                    </label>

                    {draft.logoUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setDraft((prev) => ({ ...prev, logoUrl: '' }));
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-medium hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove Logo</span>
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    value={draft.logoUrl}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, logoUrl: e.target.value }))
                    }
                    placeholder="Or paste HTTPS logo URL (leave blank to show client monogram initials)"
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1B33] text-xs text-slate-900 dark:text-white"
                  />
                  {errors.logoUrl && (
                    <p className="text-[11px] text-rose-600 dark:text-rose-400">
                      {errors.logoUrl}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Client Identity Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Client Name *
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={draft.name}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Devendra Pratap Singh"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
                {errors.name && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400">
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Role / Designation *
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={draft.role}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, role: e.target.value }))
                  }
                  placeholder="e.g. Managing Director"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
                {errors.role && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400">
                    {errors.role}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Organization / Institution *
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={draft.organization}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, organization: e.target.value }))
                  }
                  placeholder="e.g. Aravalli Agro Foods Pvt Ltd"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
                {errors.organization && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400">
                    {errors.organization}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  City *
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={draft.city}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, city: e.target.value }))
                  }
                  placeholder="e.g. Jaipur"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
                {errors.city && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400">
                    {errors.city}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Advisory Vertical *
                </label>
                <select
                  value={draft.vertical}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      vertical: e.target.value as VerticalSlug,
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                >
                  {VERTICAL_LIST.map((v) => (
                    <option key={v.slug} value={v.slug}>
                      {v.indexLabel}. {v.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Timeframe
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={draft.timeframe}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, timeframe: e.target.value }))
                  }
                  placeholder="e.g. 6 Months"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Quantitative Proof & Outcome Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Outcome Headline *
                </label>
                <input
                  type="text"
                  maxLength={160}
                  value={draft.outcome}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, outcome: e.target.value }))
                  }
                  placeholder="e.g. 6 Franchise Outlets Launched in 7 Months"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
                {errors.outcome && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400">
                    {errors.outcome}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Key Metric Value
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={draft.metricValue}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, metricValue: e.target.value }))
                  }
                  placeholder="e.g. Rs. 3.2 Cr / +185%"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Display Order (1–500)
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={draft.order}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      order: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Metric Supporting Label
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={draft.metricLabel}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, metricLabel: e.target.value }))
                  }
                  placeholder="e.g. Regional franchise partners signed after restructuring"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Engagement Scope
                </label>
                <input
                  type="text"
                  maxLength={180}
                  value={draft.engagementScope}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      engagementScope: e.target.value,
                    }))
                  }
                  placeholder="e.g. Franchise Model Development & Startup India"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
              </div>
            </div>

            {/* Client Quote */}
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Client Testimonial Quote *
                </label>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                  {draft.quote.length} / 1200
                </span>
              </div>
              <textarea
                rows={4}
                maxLength={1200}
                value={draft.quote}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, quote: e.target.value }))
                }
                placeholder="Write the verified client success story describing the challenge, advisory solution, and measurable results..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white leading-relaxed"
              />
              {errors.quote && (
                <p className="text-[11px] text-rose-600 dark:text-rose-400">
                  {errors.quote}
                </p>
              )}
            </div>

            {/* Active Toggle & Save Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.active}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, active: e.target.checked }))
                  }
                  className="rounded border-slate-300 text-[#0B2559] focus:ring-[#C8921F]"
                />
                <span>Visible in Homepage &amp; Vertical Carousels</span>
              </label>

              <button
                type="submit"
                disabled={saving || uploadingLogo}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold hover:opacity-95 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {saving
                    ? 'Saving...'
                    : isEditing
                      ? 'Save Changes'
                      : 'Add Testimonial'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Existing Testimonials Directory */}
      <div className="p-5 sm:p-6 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterVertical('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filterVertical === 'all'
                  ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              All ({testimonials.length})
            </button>
            {VERTICAL_LIST.map((v) => {
              const count = testimonials.filter((t) => t.vertical === v.slug).length;
              return (
                <button
                  key={v.slug}
                  type="button"
                  onClick={() => setFilterVertical(v.slug)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    filterVertical === v.slug
                      ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {v.shortTitle} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-64">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search client, org, or quote..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {filteredList.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">
              No client testimonials match your current filter.
            </div>
          ) : (
            filteredList.map((item, idx) => {
              const vMeta = VERTICALS[item.vertical];
              const isVisible = item.active !== false;
              const isConfirmingDelete = confirmDeleteId === item.id;
              const hasLogo =
                Boolean(item.logoUrl?.trim()) &&
                isValidTestimonialLogoUrl(item.logoUrl ?? '');

              return (
                <div
                  key={item.id}
                  className="py-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    {hasLogo && item.logoUrl ? (
                      <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 dark:border-slate-700 p-1 flex items-center justify-center shrink-0 overflow-hidden">
                        <Image
                          src={item.logoUrl}
                          alt={`${item.organization} logo`}
                          width={48}
                          height={48}
                          className="max-w-full max-h-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#0B2559] dark:bg-[#162747] text-[#F0C466] flex items-center justify-center text-xs font-mono font-semibold shrink-0">
                        {getInitials(item.name)}
                      </div>
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {item.name}
                        </span>
                        <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          #{item.order ?? idx + 1}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-[#0B2559]/10 dark:bg-[#E0A82E]/15 text-[#0B2559] dark:text-[#E0A82E] font-medium">
                          {vMeta.shortTitle}
                        </span>
                        <span
                          className={`text-[11px] px-2 py-0.5 rounded font-medium ${
                            isVisible
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {isVisible ? 'Visible' : 'Hidden'}
                        </span>
                      </div>

                      <div className="text-xs text-slate-600 dark:text-slate-400">
                        {item.role} · <strong>{item.organization}</strong> · {item.city}
                      </div>

                      <div className="text-xs font-medium text-[#A37010] dark:text-[#E0A82E]">
                        {item.metricValue ? `${item.metricValue} — ` : ''}
                        {item.outcome}
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                        &ldquo;{item.quote}&rdquo;
                      </p>
                    </div>
                  </div>

                  {canManage && (
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void reorderTestimonial(item.id, 'up')}
                        disabled={filterVertical !== 'all' || Boolean(searchQuery) || idx === 0}
                        title="Move up"
                        aria-label={`Move ${item.name} up`}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => void reorderTestimonial(item.id, 'down')}
                        disabled={
                          filterVertical !== 'all' ||
                          Boolean(searchQuery) ||
                          idx === filteredList.length - 1
                        }
                        title="Move down"
                        aria-label={`Move ${item.name} down`}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => void toggleTestimonialActive(item.id)}
                        title={isVisible ? 'Hide from carousel' : 'Show in carousel'}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        {isVisible ? (
                          <>
                            <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Hide</span>
                          </>
                        ) : (
                          <>
                            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Show</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0B2559]/10 dark:bg-[#C8921F]/20 text-[#0B2559] dark:text-[#E0A82E] text-xs font-semibold hover:opacity-90"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      {isConfirmingDelete ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleDelete(item.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={`Delete testimonial by ${item.name}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 text-xs font-medium hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
