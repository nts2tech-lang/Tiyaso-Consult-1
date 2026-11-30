import React, { useMemo } from 'react';
import { ChevronRight, Home } from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';
import type { RoutePath } from '../types/advisory';
import { resolveRouteBreadcrumbs } from '../utils/breadcrumbs';
import type { BreadcrumbItem } from '../utils/seo';

export interface BreadcrumbNavigationProps {
  /**
   * Optional explicit breadcrumb items override.
   * When omitted, BreadcrumbNavigation dynamically reads the active route from AdvisoryContext.
   */
  items?: BreadcrumbItem[];
  /**
   * Visual surface variant:
   * - 'bar': Full-width subtle orientation strip beneath the main navbar (default).
   * - 'dark': Inline breadcrumb trail designed for deep-navy hero banners.
   * - 'light': Inline breadcrumb trail designed for light/slate page surfaces.
   */
  variant?: 'bar' | 'dark' | 'light';
  /** Optional additional className applied to the outer container/nav element. */
  className?: string;
}

export function BreadcrumbNavigation({
  items,
  variant = 'bar',
  className = '',
}: BreadcrumbNavigationProps) {
  const { pathname, blogPosts, isNotFound, navigate } = useAdvisory();

  const resolvedItems = useMemo(() => {
    if (items && items.length > 0) return items;
    return resolveRouteBreadcrumbs(pathname, {
      blogPosts,
      isNotFound,
      hideOnAdmin: true,
    });
  }, [items, pathname, blogPosts, isNotFound]);

  if (resolvedItems.length <= 1) {
    return null;
  }

  const isDark = variant === 'dark';

  const handleNavigate = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }
    event.preventDefault();
    navigate(href as RoutePath);
  };

  const navContent = (
    <nav
      aria-label="Breadcrumb"
      data-testid="breadcrumb-navigation"
      className={`w-full overflow-x-auto no-scrollbar ${
        variant === 'bar' ? '' : className
      }`}
    >
      <ol
        itemScope
        itemType="https://schema.org/BreadcrumbList"
        className={`inline-flex items-center gap-1.5 text-xs whitespace-nowrap ${
          isDark
            ? 'text-slate-300'
            : 'text-slate-500 dark:text-slate-400'
        }`}
      >
        {resolvedItems.map((item, idx) => {
          const isFirst = idx === 0;
          const isLast = idx === resolvedItems.length - 1;

          return (
            <li
              key={`${item.href}-${idx}`}
              itemProp="itemListElement"
              itemScope
              itemType="https://schema.org/ListItem"
              className="inline-flex items-center gap-1.5"
            >
              {idx > 0 && (
                <ChevronRight
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isDark
                      ? 'text-slate-500'
                      : 'text-slate-400 dark:text-slate-600'
                  }`}
                  aria-hidden="true"
                />
              )}

              {isLast ? (
                <span
                  itemProp="name"
                  aria-current="page"
                  className={`font-semibold truncate max-w-[210px] sm:max-w-[420px] ${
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
                  itemProp="item"
                  onClick={(e) => handleNavigate(e, item.href)}
                  className={`inline-flex items-center gap-1 rounded-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8921F] ${
                    isDark
                      ? 'hover:text-white'
                      : 'hover:text-[#0B2559] dark:hover:text-white'
                  }`}
                >
                  {isFirst && (
                    <Home
                      className="w-3.5 h-3.5 shrink-0 opacity-80"
                      aria-hidden="true"
                    />
                  )}
                  <span itemProp="name">{item.label}</span>
                </a>
              )}

              <meta itemProp="position" content={String(idx + 1)} />
            </li>
          );
        })}
      </ol>
    </nav>
  );

  if (variant === 'bar') {
    return (
      <div
        className={`bg-slate-50/95 dark:bg-[#0B1528] border-b border-slate-200 dark:border-slate-800 ${className}`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center">
          {navContent}
        </div>
      </div>
    );
  }

  return navContent;
}
