import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';
import { useGtm } from '../context/GtmProvider';
import type { RoutePath } from '../types/advisory';
import {
  type SearchResultBreakdown,
  type SearchTriggerSource,
  normalizeSearchTermForAnalytics,
} from '../utils/analytics';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { resolveListboxActiveIndex } from '../utils/a11y';
import {
  buildFocusedExcerpt,
  splitHighlightedSegments,
} from '../utils/searchHighlight';
import { searchSiteContent } from '../utils/validators';

type SearchResultItem = ReturnType<typeof searchSiteContent>[number];

const SEARCH_LOG_DEBOUNCE_MS = 700;

function summarizeResultBreakdown(
  items: ReadonlyArray<SearchResultItem>
): SearchResultBreakdown {
  let services = 0;
  let pages = 0;
  let articles = 0;
  for (const item of items) {
    if (item.type === 'service') services += 1;
    else if (item.type === 'page') pages += 1;
    else if (item.type === 'blog') articles += 1;
  }
  return { services, pages, articles };
}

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
  const {
    route,
    searchOpen,
    setSearchOpen,
    services,
    blogPosts,
    navigate,
    openBookingModal,
  } = useAdvisory();
  const { trackSearch, trackSearchResultSelect } = useGtm();
  const [query, setQuery] = useState('');
  const [activeResultIdx, setActiveResultIdx] = useState(-1);
  const dialogContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastLoggedTermRef = useRef<string>('');

  useDialogA11y({
    isOpen: searchOpen,
    onClose: () => setSearchOpen(false),
    containerRef: dialogContainerRef,
    initialFocusRef: inputRef,
  });

  useEffect(() => {
    if (!searchOpen) {
      setQuery('');
      setActiveResultIdx(-1);
      lastLoggedTermRef.current = '';
    }
  }, [searchOpen]);

  useEffect(() => {
    setActiveResultIdx(-1);
  }, [query]);

  const results = useMemo(
    () => searchSiteContent(query, services, blogPosts),
    [query, services, blogPosts]
  );

  const logSearchTerm = useCallback(
    (
      rawTerm: string,
      matchedResults: ReadonlyArray<SearchResultItem>,
      source: SearchTriggerSource
    ) => {
      const normalized = normalizeSearchTermForAnalytics(rawTerm);
      if (!normalized) return;

      const dedupeKey = normalized.toLowerCase();
      if (lastLoggedTermRef.current === dedupeKey) {
        return;
      }

      lastLoggedTermRef.current = dedupeKey;
      trackSearch({
        searchTerm: normalized,
        resultsCount: matchedResults.length,
        source,
        pagePath: route,
        resultBreakdown: summarizeResultBreakdown(matchedResults),
      });
    },
    [route, trackSearch]
  );

  // Debounce typed search queries so we push meaningful completed terms to GTM dataLayer
  // without flooding on every keystroke.
  useEffect(() => {
    if (!searchOpen) return;
    const normalized = normalizeSearchTermForAnalytics(query);
    if (!normalized) {
      lastLoggedTermRef.current = '';
      return;
    }

    if (lastLoggedTermRef.current === normalized.toLowerCase()) {
      return;
    }

    const timer = window.setTimeout(() => {
      logSearchTerm(query, results, 'typed');
    }, SEARCH_LOG_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [searchOpen, query, results, logSearchTerm]);

  if (!searchOpen) return null;

  const quickQueries = [
    'CSR Funding',
    'Montessori',
    'Startup India',
    'War Room',
    '12A Registration',
    'Franchise',
  ];

  const handleQuickQueryClick = (term: string) => {
    setQuery(term);
    const matched = searchSiteContent(term, services, blogPosts);
    logSearchTerm(term, matched, 'quick_query');
  };

  const handleResultNavigate = (item: SearchResultItem, index: number) => {
    logSearchTerm(query, results, 'result_click');
    trackSearchResultSelect({
      searchTerm: query,
      resultType: item.type,
      resultTitle: item.title,
      resultRoute: item.route,
      resultVertical: item.vertical,
      action: 'navigate',
      position: index + 1,
      pagePath: route,
    });
    setSearchOpen(false);
    navigate(item.route as RoutePath);
  };

  const handleResultBook = (item: SearchResultItem, index: number) => {
    logSearchTerm(query, results, 'book_click');
    trackSearchResultSelect({
      searchTerm: query,
      resultType: item.type,
      resultTitle: item.title,
      resultRoute: item.route,
      resultVertical: item.vertical,
      action: 'book',
      position: index + 1,
      pagePath: route,
    });
    setSearchOpen(false);
    openBookingModal({
      vertical: item.vertical,
      serviceTitle: item.title,
    });
  };

  const activeOptionId =
    activeResultIdx >= 0 && activeResultIdx < results.length
      ? `search-result-option-${activeResultIdx}`
      : undefined;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search TiyaSo Advisory Consultation"
      className="fixed inset-0 z-50 flex items-end sm:items-start justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:px-4 sm:pt-24"
      onClick={() => setSearchOpen(false)}
    >
      <div
        ref={dialogContainerRef}
        tabIndex={-1}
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
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={Boolean(query.trim()) && results.length > 0}
            aria-controls="search-results-listbox"
            aria-activedescendant={activeOptionId}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (query.trim() && results.length > 0) {
                const nav = resolveListboxActiveIndex({
                  key: e.key,
                  activeIndex: activeResultIdx,
                  count: results.length,
                });
                if (nav.handled) {
                  e.preventDefault();
                  setActiveResultIdx(nav.nextIndex);
                  const optionEl = document.getElementById(
                    `search-result-option-${nav.nextIndex}`
                  );
                  optionEl?.scrollIntoView({ block: 'nearest' });
                  return;
                }
                if (e.key === 'Enter' && activeResultIdx >= 0 && results[activeResultIdx]) {
                  e.preventDefault();
                  handleResultNavigate(results[activeResultIdx], activeResultIdx);
                  return;
                }
              }
              if (e.key === 'Enter') {
                logSearchTerm(query, results, 'submit');
              }
            }}
            placeholder="Search 270+ consulting services, articles..."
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

        <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {query.trim()
            ? results.length === 0
              ? `No results found for ${query}`
              : `${results.length} matching results found. Use Up and Down arrow keys to browse and Enter to open.`
            : ''}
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
                    onClick={() => handleQuickQueryClick(term)}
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
            <div
              id="search-results-listbox"
              role="listbox"
              aria-label="Search results"
              className="divide-y divide-slate-100 dark:divide-slate-800"
            >
              {results.map((item, idx) => {
                const isHighlighted = idx === activeResultIdx;
                return (
                <div
                  key={`${item.type}-${item.id}`}
                  id={`search-result-option-${idx}`}
                  role="option"
                  aria-selected={isHighlighted}
                  className={`py-3 px-2 -mx-2 rounded-lg flex items-start justify-between gap-3 transition-colors ${
                    isHighlighted
                      ? 'bg-slate-100/90 dark:bg-slate-800/80 ring-1 ring-[#C8921F]/60'
                      : ''
                  }`}
                >
                  <button
                    type="button"
                    onMouseEnter={() => setActiveResultIdx(idx)}
                    onClick={() => handleResultNavigate(item, idx)}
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
                        onClick={() => handleResultBook(item, idx)}
                        aria-label={`Book consultation for ${item.title}`}
                        className="px-3 min-h-[38px] sm:min-h-0 sm:px-2.5 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#C8921F]"
                      >
                        Book
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleResultNavigate(item, idx)}
                      aria-label={`Open ${item.title}`}
                      className="w-9 h-9 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-lg sm:rounded-md text-slate-400 hover:text-[#0B2559] dark:hover:text-[#E0A82E]"
                    >
                      <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
