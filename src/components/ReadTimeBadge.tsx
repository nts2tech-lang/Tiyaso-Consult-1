import { Clock } from 'lucide-react';
import type { ReadTimeEstimate } from '../utils/readTime';

export interface ReadTimeBadgeProps {
  estimate: ReadTimeEstimate;
  /** Visual surface variant: 'hero' for dark navy hero banners, 'surface' for light/dark article headers */
  tone?: 'hero' | 'surface';
  /** Show exact word count beside the read-time estimate on sm+ viewports */
  showWordCount?: boolean;
  className?: string;
}

export function ReadTimeBadge({
  estimate,
  tone = 'hero',
  showWordCount = true,
  className = '',
}: ReadTimeBadgeProps) {
  const toneClasses =
    tone === 'hero'
      ? 'bg-white/10 border-white/15 text-slate-100'
      : 'bg-white dark:bg-[#0F1B33] border-slate-200 dark:border-slate-700/80 text-[#0B2559] dark:text-slate-100';

  const iconClasses =
    tone === 'hero'
      ? 'text-[#F0C466]'
      : 'text-[#A37010] dark:text-[#E0A82E]';

  const mutedClasses =
    tone === 'hero'
      ? 'text-slate-300/85'
      : 'text-slate-500 dark:text-slate-400';

  const formattedWords = estimate.wordCount.toLocaleString('en-IN');

  return (
    <span
      title={`Estimated at ${estimate.wpm} words per minute (${formattedWords} words)`}
      aria-label={`Estimated reading time: ${estimate.label} (${formattedWords} words)`}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] sm:text-xs font-medium whitespace-nowrap tabular-nums ${toneClasses} ${className}`}
    >
      <Clock className={`w-3.5 h-3.5 shrink-0 ${iconClasses}`} aria-hidden="true" />
      <span className="font-semibold">{estimate.label}</span>
      {showWordCount && estimate.wordCount > 0 && (
        <span className={`hidden sm:inline ${mutedClasses}`}>
          · {formattedWords} words
        </span>
      )}
    </span>
  );
}
