import { useRef } from 'react';
import {
  Check,
  CheckCircle2,
  Download,
  FileCode2,
  HardDrive,
  MessageCircle,
  ShieldCheck,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useDialogA11y } from '../../hooks/useDialogA11y';
import type { DigitalProduct, SiteConfig } from '../../types/advisory';
import { buildWhatsAppUrl } from '../../utils/seo';
import {
  computeDiscountPercent,
  formatInrPrice,
  getDigitalCategoryLabel,
} from '../../utils/shop';
import { DigitalProductCover } from './DigitalProductCover';

interface ShopProductModalProps {
  product: DigitalProduct | null;
  siteConfig: SiteConfig;
  inCartQty: number;
  onClose: () => void;
  onAddToCart: (productId: string) => void;
  onBuyNow: (productId: string) => void;
}

export function ShopProductModal({
  product,
  siteConfig,
  inCartQty,
  onClose,
  onAddToCart,
  onBuyNow,
}: ShopProductModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useDialogA11y({
    isOpen: Boolean(product),
    onClose,
    containerRef,
  });

  if (!product) return null;

  const discountPct = computeDiscountPercent(product.price, product.originalPrice);
  const waUrl = buildWhatsAppUrl(
    siteConfig.whatsappNumber || siteConfig.contactPhone,
    `Hello TiyaSo Advisory Digital Shop, I have a question about "${product.title}" (${formatInrPrice(product.price)}).`
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-product-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={containerRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[92vh] bg-white dark:bg-[#0D172B] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between gap-4 px-5 sm:px-7 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#081021]">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 min-w-0">
            <span className="font-medium text-[#0B2559] dark:text-[#E0A82E]">
              {getDigitalCategoryLabel(product.category)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{product.fileFormat}</span>
            {product.fileSize && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums shrink-0">{product.fileSize}</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product details"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto p-5 sm:p-7 space-y-8">
          {/* 2-Column Split: Gallery + Contiguous Purchase Module */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div className="lg:col-span-6 space-y-4">
              <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800">
                <DigitalProductCover product={product} />
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 pt-2 text-xs border-t border-slate-200 dark:border-slate-800">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">File Format</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {product.fileFormat}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Download Size</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                    {product.fileSize || 'Digital Pack'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Edition / Version</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {product.version || '2026 Edition'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">License Scope</dt>
                  <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                    {product.licenseType}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Contiguous Purchase Module */}
            <div className="lg:col-span-6 space-y-5">
              <div className="space-y-2">
                {product.badgeText && (
                  <p className="text-xs font-semibold text-[#9A6E12] dark:text-[#E0A82E]">
                    {product.badgeText}
                  </p>
                )}
                <h2
                  id="shop-product-modal-title"
                  className="font-serif text-2xl sm:text-[28px] leading-tight text-[#0B2559] dark:text-white text-balance"
                >
                  {product.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {product.shortDescription}
                </p>
              </div>

              {/* Price block */}
              <div className="py-4 border-y border-slate-200 dark:border-slate-800 space-y-1.5">
                <div className="flex items-baseline gap-3">
                  <span className="text-3xl font-semibold text-[#0B2559] dark:text-white tabular-nums">
                    {formatInrPrice(product.price)}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <span className="text-base text-slate-400 line-through tabular-nums">
                      {formatInrPrice(product.originalPrice)}
                    </span>
                  )}
                  {discountPct !== null && (
                    <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      Save {discountPct}%
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {product.price === 0
                    ? 'Free digital download · Instant access after quick checkout'
                    : 'One-time purchase · No recurring subscription · Delivered via Email & WhatsApp'}
                </p>
              </div>

              {/* Primary CTAs */}
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onBuyNow(product.id)}
                    className="h-11 px-5 rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{product.price === 0 ? 'Get Free Download' : 'Buy Now'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddToCart(product.id)}
                    className="h-11 px-5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0F1B33] hover:border-[#0B2559] dark:hover:border-[#E0A82E] text-[#0B2559] dark:text-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                  >
                    {inCartQty > 0 ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                        <span>In Cart ({inCartQty}) · Add +1</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Add to Cart</span>
                      </>
                    )}
                  </button>
                </div>

                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full h-10 px-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>Ask a question on WhatsApp before buying</span>
                  </a>
                )}
              </div>

              {/* Delivery assurance */}
              <div className="space-y-2 pt-1 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#C8921F] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Professionally prepared by TiyaSo Advisory Consultation (Tiyaso Pvt Ltd) with Indian regulatory accuracy.
                  </span>
                </div>
                {product.systemRequirements && (
                  <div className="flex items-start gap-2">
                    <HardDrive className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Compatibility: {product.systemRequirements}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Full Overview & What's Included */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 pt-6 border-t border-slate-200 dark:border-slate-800">
            <div className="lg:col-span-5 space-y-2.5">
              <h3 className="text-sm font-semibold text-[#0B2559] dark:text-white">
                About This Digital Product
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {product.fullDescription}
              </p>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <h3 className="text-sm font-semibold text-[#0B2559] dark:text-white flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-[#C8921F]" aria-hidden="true" />
                <span>What&apos;s Included Inside ({product.previewHighlights.length})</span>
              </h3>
              <ul className="space-y-2.5">
                {product.previewHighlights.map((item, idx) => (
                  <li
                    key={`${product.id}-hl-${idx}`}
                    className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200"
                  >
                    <CheckCircle2
                      className="w-4 h-4 text-[#0B2559] dark:text-[#E0A82E] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
