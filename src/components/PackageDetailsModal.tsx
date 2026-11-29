import { useEffect } from 'react';
import {
  ArrowRight,
  Check,
  Clock,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';
import type { AdvisoryPackage } from '../types/advisory';
import { formatPackagePrice } from '../utils/packages';
import { buildWhatsAppUrl } from '../utils/seo';
import { PackageIcon } from './PackageIcon';

interface PackageDetailsModalProps {
  pkg: AdvisoryPackage | null;
  categoryName: string;
  onClose: () => void;
  onEnquire: (pkg: AdvisoryPackage) => void;
}

export function PackageDetailsModal({
  pkg,
  categoryName,
  onClose,
  onEnquire,
}: PackageDetailsModalProps) {
  const { siteConfig } = useAdvisory();

  useEffect(() => {
    if (!pkg) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pkg, onClose]);

  if (!pkg) return null;

  const priceDisplay = formatPackagePrice(pkg);
  const waUrl = buildWhatsAppUrl(
    siteConfig.whatsappNumber || siteConfig.contactPhone,
    `Hello TiyaSo Advisory Consultation, I would like full details and scope quotation for the ${pkg.name} (${categoryName}).`
  );
  const telHref = `tel:${siteConfig.contactPhone.replace(/[^+\d]/g, '')}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="package-details-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90dvh] bg-white dark:bg-[#0F1B33] rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#061229] text-white px-5 sm:px-6 py-5 flex items-start justify-between gap-4 border-b border-slate-800">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#C8921F]/20 border border-[#C8921F]/40 text-[#E8BA4C] flex items-center justify-center shrink-0 mt-0.5">
              <PackageIcon icon={pkg.icon} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#E8BA4C]">
                {categoryName}
                {pkg.badgeText ? ` · ${pkg.badgeText}` : ''}
              </div>
              <h2
                id="package-details-title"
                className="text-lg sm:text-xl font-semibold text-white mt-0.5 leading-snug"
              >
                {pkg.name}
              </h2>
              {pkg.subtitle && (
                <p className="text-xs text-slate-300 mt-1">{pkg.subtitle}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close package details"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white inline-flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="overflow-y-auto px-5 sm:px-6 py-5 space-y-6">
          {/* Pricing & Duration Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                Fee Structure
              </div>
              <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
                <span className="text-xl font-semibold text-[#0B2559] dark:text-white tabular-nums">
                  {priceDisplay.primaryLabel}
                </span>
                {priceDisplay.previousLabel && (
                  <span className="text-sm line-through text-slate-400 tabular-nums">
                    {priceDisplay.previousLabel}
                  </span>
                )}
                {priceDisplay.discountBadge && (
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {priceDisplay.discountBadge}
                  </span>
                )}
              </div>
            </div>
            {pkg.duration && (
              <div className="text-right">
                <div className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400 font-semibold">
                  Typical Timeline
                </div>
                <div className="text-sm font-medium text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5 mt-0.5">
                  <Clock className="w-3.5 h-3.5 text-[#C8921F]" aria-hidden="true" />
                  <span>{pkg.duration}</span>
                </div>
              </div>
            )}
          </div>

          {/* Overview */}
          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Engagement Overview
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {pkg.fullDescription || pkg.shortDescription}
            </p>
          </div>

          {/* Complete Included Services List */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Complete Included Deliverables ({pkg.features.length})
            </h3>
            <ul className="space-y-3">
              {pkg.features.map((feature) => (
                <li
                  key={feature.id}
                  className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/70 dark:bg-slate-900/40 border border-slate-200/70 dark:border-slate-800"
                >
                  <span
                    className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      feature.highlighted
                        ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]'
                        : 'bg-slate-200 dark:bg-slate-800 text-[#0B2559] dark:text-[#E0A82E]'
                    }`}
                  >
                    <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {feature.text}
                    </div>
                    {feature.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {feature.description}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Additional Benefits */}
          {pkg.additionalBenefits.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9A6A0C] dark:text-[#E0A82E] inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Additional Advisory Benefits</span>
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                {pkg.additionalBenefits.map((benefit, idx) => (
                  <li key={`${pkg.id}-modal-ben-${idx}`} className="flex items-start gap-2">
                    <span className="text-[#C8921F] font-bold">·</span>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Terms & Compliance Note */}
          {pkg.termsAndConditions && (
            <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/40 space-y-1">
              <div className="text-xs font-semibold text-amber-900 dark:text-amber-300 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Terms, Scope &amp; Compliance Note</span>
              </div>
              <p className="text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                {pkg.termsAndConditions}
              </p>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="px-5 sm:px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B1528] flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              onClose();
              onEnquire(pkg);
            }}
            className="flex-1 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <span>{pkg.ctaText || 'Get This Package'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>

          {waUrl && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-emerald-600/30 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          )}

          <a
            href={telHref}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span>Call Now</span>
          </a>
        </div>
      </div>
    </div>
  );
}
