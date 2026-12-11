import { useState } from 'react';
import { BookOpen, Cpu, FileSpreadsheet, FileText } from 'lucide-react';
import type { DigitalProduct } from '../../types/advisory';
import { getDigitalCategoryLabel } from '../../utils/shop';

interface DigitalProductCoverProps {
  product: DigitalProduct;
  className?: string;
}

export function DigitalProductCover({
  product,
  className = '',
}: DigitalProductCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const hasValidCover = Boolean(product.coverImage?.trim()) && !imgFailed;

  const CategoryIcon =
    product.category === 'software'
      ? Cpu
      : product.category === 'templates'
        ? FileSpreadsheet
        : product.category === 'documents'
          ? FileText
          : BookOpen;

  if (hasValidCover) {
    return (
      <div
        className={`relative aspect-[4/3] w-full overflow-hidden bg-[#ECE6DC] dark:bg-[#0A162D] ${className}`}
      >
        <img
          src={product.coverImage}
          alt={product.title}
          loading="eager"
          decoding="sync"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  // Intentional luxury editorial monograph cover when no custom photograph is attached
  return (
    <div
      className={`relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-[#EFEAE0] via-[#E5DDD0] to-[#DBD1C0] dark:from-[#0C1B36] dark:via-[#081326] dark:to-[#0D1E3A] flex items-center justify-center p-2.5 sm:p-5 lg:p-6 ${className}`}
    >
      <div className="relative w-[78%] sm:w-[74%] max-w-[220px] aspect-[3/4] rounded-r-md rounded-l-[2px] bg-[#0B2559] text-white shadow-[0_14px_28px_-10px_rgba(6,18,41,0.45)] border border-[#1B3A75] flex flex-col justify-between p-2.5 sm:p-4 lg:p-5 transition-transform duration-300 ease-out group-hover:-translate-y-1">
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-2 sm:w-2.5 bg-gradient-to-r from-[#061229]/70 to-transparent"
        />
        <div className="pl-1 sm:pl-1.5 flex items-center justify-between gap-1.5 text-[8px] sm:text-[10px] tracking-[0.12em] uppercase text-[#E0A82E] font-medium">
          <span className="truncate">{getDigitalCategoryLabel(product.category)}</span>
          <CategoryIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
        </div>
        <div className="pl-1 sm:pl-1.5 space-y-1 sm:space-y-2">
          <div className="w-5 sm:w-8 h-[1px] bg-[#C8921F]" />
          <p className="font-serif text-[11px] sm:text-sm lg:text-[15px] leading-snug text-white line-clamp-3 sm:line-clamp-4">
            {product.title}
          </p>
        </div>
        <div className="pl-1 sm:pl-1.5 pt-1.5 sm:pt-2 border-t border-white/15 flex items-center justify-between gap-1 text-[8px] sm:text-[10px] text-slate-300">
          <span className="truncate">{product.version || '2026 Edition'}</span>
          <span className="text-[#E0A82E] font-medium shrink-0">TiyaSo</span>
        </div>
      </div>
    </div>
  );
}
