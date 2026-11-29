import { ChevronRight } from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';
import type { RoutePath } from '../types/advisory';
import type { BreadcrumbItem } from '../utils/seo';

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  variant?: 'dark' | 'light';
}

export function Breadcrumbs({ items, variant = 'dark' }: BreadcrumbsProps) {
  const { navigate } = useAdvisory();

  if (items.length <= 1) return null;

  const isDark = variant === 'dark';

  return (
    <nav aria-label="Breadcrumb" className="w-full overflow-x-auto no-scrollbar">
      <ol
        className={`inline-flex items-center gap-1.5 text-xs whitespace-nowrap ${
          isDark
            ? 'text-slate-300'
            : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.href}-${idx}`} className="inline-flex items-center gap-1.5">
              {idx > 0 && (
                <ChevronRight
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isDark ? 'text-slate-500' : 'text-slate-400 dark:text-slate-600'
                  }`}
                  aria-hidden="true"
                />
              )}
              {isLast ? (
                <span
                  aria-current="page"
                  className={`font-medium truncate max-w-[220px] sm:max-w-[380px] ${
                    isDark
                      ? 'text-[#F0C466]'
                      : 'text-[#0B2559] dark:text-[#E0A82E]'
                  }`}
                >
                  {item.label}
                </span>
              ) : (
                <a
                  href={item.href}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(item.href as RoutePath);
                  }}
                  className={`transition-colors ${
                    isDark
                      ? 'hover:text-white'
                      : 'hover:text-[#0B2559] dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
