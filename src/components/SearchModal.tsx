import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';
import type { RoutePath } from '../types/advisory';
import {
  buildFocusedExcerpt,
  splitHighlightedSegments,
} from '../utils/searchHighlight';
import { searchSiteContent } from '../utils/validators';

function HighlightedText({ text, query }: { text: string; query: string }) {
  const segments = splitHighlightedSegments(text, query);
  return (
    <>
      {segments.map((segment, index) =>
        segment.highlighted ? (
          <mark
            key={index}
            className="bg-yellow-200/80 dark:bg-yellow-400/25 text-slate-900 dark:text-yellow-100 rounded-[3px] px-0.5 font-medium"
          >
            {segment.text}
          </mark>
        ) : (
          <span key={index}>{segment.text}</span>
        )
      )}
    </>
  );
}

export function SearchModal() {
  const { searchOpen, setSearchOpen, services, blogPosts, navigate, openBookingModal } =
    useAdvisory();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, setSearchOpen]);

  const results = useMemo(
    () => searchSiteContent(query, services, blogPosts),
    [query, services, blogPosts]
  );

  if (!searchOpen) return null;

  const quickQueries = [
    'CSR Funding',
    'Montessori',
    'Startup India',
    'War Room',
    '12A Registration',
    'Franchise',
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search TiyaSo Advisory Consultation"
      className="fixed inset-0 z-50 flex items-end sm:items-start justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:px-4 sm:pt-24"
      onClick={() => setSearchOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#0F1B33] border-t sm:border border-slate-200 dark:border-slate-700 rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden max-h-[85dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto" />
        </div>
        <div className="flex items-center gap-2.5 sm:gap-3 px-4 py-3 sm:py-3.5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <Search className="w-5 h-5 text-slate-400 shrink-0" aria-hidden="true" />
          <label htmlFor="global-site-search" className="sr-only">
            Search services, verticals, and blog posts
          </label>
          <input
            ref={inputRef}
            id="global-site-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search 189+ consulting services, articles..."
            className="flex-1 min-w-0 h-10 bg-transparent text-base text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search dialog"
            className="w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-xl sm:rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-4 sm:max-h-[60vh]">
          {!query.trim() ? (
            <div className="space-y-3.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Suggested searches across all four advisory verticals
              </p>
              <div className="flex flex-wrap gap-2">
                {quickQueries.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="px-3.5 py-2 min-h-[40px] sm:min-h-0 sm:py-1.5 text-xs font-medium rounded-xl sm:rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 transition-all"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                No exact match for &ldquo;{query}&rdquo;
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Try searching for GST, Montessori, Booth Planning, 80G, or CSR.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {results.map((item) => (
                <div
                  key={`${item.type}-${item.id}`}
                  className="py-3 flex items-start justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      navigate(item.route as RoutePath);
                    }}
                    className="flex-1 min-w-0 text-left group py-0.5"
                  >
                    <div className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-[#0B2559] dark:group-hover:text-[#E0A82E] transition-colors truncate">
                      <HighlightedText text={item.title} query={query} />
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 capitalize truncate">
                      {item.type} · <HighlightedText text={item.subtitle} query={query} />
                    </div>
                    {item.excerpt && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed line-clamp-2">
                        <HighlightedText
                          text={buildFocusedExcerpt(item.excerpt, query, 155)}
                          query={query}
                        />
                      </p>
                    )}
                  </button>
                  <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 pt-0.5">
                    {item.type === 'service' && item.vertical && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchOpen(false);
                          openBookingModal({
                            vertical: item.vertical,
                            serviceTitle: item.title,
                          });
                        }}
                        className="px-3 min-h-[38px] sm:min-h-0 sm:px-2.5 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#C8921F]"
                      >
                        Book
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        navigate(item.route as RoutePath);
                      }}
                      aria-label={`Open ${item.title}`}
                      className="w-9 h-9 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-lg sm:rounded-md text-slate-400 hover:text-[#0B2559] dark:hover:text-[#E0A82E]"
                    >
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
