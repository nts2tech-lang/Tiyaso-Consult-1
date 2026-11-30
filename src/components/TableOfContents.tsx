import {
  type MouseEvent,
  type RefObject,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ChevronDown, List } from 'lucide-react';
import {
  type TocHeadingItem,
  areTocHeadingsEqual,
  computeActiveHeadingId,
  extractHeadingsFromContainer,
} from '../utils/tableOfContents';

export interface TableOfContentsProps {
  /** Ref to the content container whose `h2` and `h3` tags should be scanned */
  containerRef: RefObject<HTMLElement | null>;
  /** Reactive key (route slug, filter state, etc.) that triggers an immediate rescan */
  contentKey?: string | number;
  /** Section title displayed at the top of the navigation block */
  title?: string;
  /** Minimum number of discovered headings required before rendering (default: 2) */
  minHeadings?: number;
  /** Extra classes applied to the outer wrapper */
  className?: string;
}

function getStickyHeaderClearance(): number {
  if (typeof document === 'undefined') return 96;
  const header = document.querySelector('header');
  if (!header) return 96;
  const rect = header.getBoundingClientRect();
  return Math.max(64, Math.round(rect.height)) + 20;
}

export function TableOfContents({
  containerRef,
  contentKey,
  title = 'On This Page',
  minHeadings = 2,
  className = '',
}: TableOfContentsProps) {
  const [headings, setHeadings] = useState<TocHeadingItem[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const desktopListRef = useRef<HTMLUListElement | null>(null);
  const mobileListId = useId();

  const scanHeadings = useCallback(() => {
    const container = containerRef.current;
    if (!container) {
      setHeadings((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const discovered = extractHeadingsFromContainer(container);
    setHeadings((prev) =>
      areTocHeadingsEqual(prev, discovered) ? prev : discovered
    );
  }, [containerRef]);

  // Scan on mount, contentKey change, and observe dynamic subtree updates
  // (such as lazy-loaded sections or filtered service groups).
  useEffect(() => {
    const container = containerRef.current;
    scanHeadings();

    if (!container || typeof MutationObserver === 'undefined') {
      return;
    }

    let rafId: number | null = null;
    const scheduleScan = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        scanHeadings();
      });
    };

    const observer = new MutationObserver(scheduleScan);
    observer.observe(container, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [containerRef, contentKey, scanHeadings]);

  // Close mobile drawer when route/content changes
  useEffect(() => {
    setMobileOpen(false);
  }, [contentKey]);

  // Track active heading via rAF-throttled scroll & resize listeners
  useEffect(() => {
    if (headings.length === 0) {
      setActiveId(null);
      return;
    }

    let rafId: number | null = null;

    const updateActiveHeading = () => {
      rafId = null;
      const clearance = getStickyHeaderClearance() + 18;
      const positions: Array<{ id: string; top: number }> = [];

      for (const item of headings) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        positions.push({
          id: item.id,
          top: el.getBoundingClientRect().top,
        });
      }

      const isAtBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 24;

      const nextActive = computeActiveHeadingId(positions, clearance, isAtBottom);
      setActiveId((prev) => (prev === nextActive ? prev : nextActive));
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateActiveHeading);
    };

    updateActiveHeading();
    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [headings]);

  // Gently keep active item visible inside a long scrollable desktop TOC rail
  // without scrolling the outer document viewport.
  useEffect(() => {
    if (!activeId || !desktopListRef.current) return;
    const listEl = desktopListRef.current;
    if (listEl.scrollHeight <= listEl.clientHeight) return;

    const escapedId =
      typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? CSS.escape(activeId)
        : activeId.replace(/["\\]/g, '\\$&');
    const activeLink = listEl.querySelector<HTMLElement>(
      `a[data-toc-id="${escapedId}"]`
    );
    if (!activeLink) return;

    const listRect = listEl.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    if (linkRect.top < listRect.top + 16) {
      listEl.scrollTop -= listRect.top - linkRect.top + 24;
    } else if (linkRect.bottom > listRect.bottom - 16) {
      listEl.scrollTop += linkRect.bottom - listRect.bottom + 24;
    }
  }, [activeId]);

  const activeHeading = useMemo(
    () => headings.find((h) => h.id === activeId) ?? headings[0] ?? null,
    [headings, activeId]
  );

  const handleHeadingClick = (
    event: MouseEvent<HTMLAnchorElement>,
    id: string
  ) => {
    if (
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      event.button !== 0
    ) {
      return;
    }

    const target = document.getElementById(id);
    if (!target) return;

    event.preventDefault();
    setActiveId(id);
    setMobileOpen(false);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const clearance = getStickyHeaderClearance();
    const targetTop = target.getBoundingClientRect().top + window.scrollY - clearance;

    window.scrollTo({
      top: Math.max(0, targetTop),
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });

    if (typeof window.history?.replaceState === 'function') {
      const nextUrl = `${window.location.pathname}${window.location.search}#${encodeURIComponent(id)}`;
      window.history.replaceState(window.history.state, '', nextUrl);
    }
  };

  if (headings.length < minHeadings) {
    return null;
  }

  return (
    <nav
      aria-label={title}
      className={className}
    >
      {/* Mobile & Tablet: Compact non-sticky collapsible disclosure */}
      <div className="lg:hidden bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls={mobileListId}
          className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-left"
        >
          <span className="flex items-center gap-2 min-w-0">
            <List
              className="w-4 h-4 text-[#A37010] dark:text-[#E0A82E] shrink-0"
              aria-hidden="true"
            />
            <span className="min-w-0">
              <span className="block text-xs font-semibold text-[#0B2559] dark:text-white leading-tight">
                {title}
                <span className="ml-1.5 font-mono font-normal text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
                  ({headings.length})
                </span>
              </span>
              {!mobileOpen && activeHeading && (
                <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {activeHeading.text}
                </span>
              )}
            </span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-200 ${
              mobileOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {mobileOpen && (
          <div
            id={mobileListId}
            className="px-4 pb-3.5 pt-1 border-t border-slate-100 dark:border-slate-800/80"
          >
            <ul className="border-l border-slate-200 dark:border-slate-800 space-y-0.5 max-h-72 overflow-y-auto">
              {headings.map((item) => {
                const isActive = item.id === activeId;
                return (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      aria-current={isActive ? 'location' : undefined}
                      onClick={(e) => handleHeadingClick(e, item.id)}
                      className={`block -ml-px border-l py-1.5 pr-2 transition-colors leading-snug ${
                        item.level === 3 ? 'pl-5 text-xs' : 'pl-3 text-[13px]'
                      } ${
                        isActive
                          ? 'border-[#C8921F] dark:border-[#E0A82E] text-[#0B2559] dark:text-[#F0C466] font-semibold'
                          : 'border-transparent text-slate-600 dark:text-slate-300 hover:text-[#0B2559] dark:hover:text-white'
                      }`}
                    >
                      {item.text}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Desktop: Sticky sidebar navigation rail */}
      <div className="hidden lg:block bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <List
              className="w-3.5 h-3.5 text-[#A37010] dark:text-[#E0A82E] shrink-0"
              aria-hidden="true"
            />
            <span className="text-xs font-semibold uppercase tracking-wider text-[#0B2559] dark:text-slate-200 truncate">
              {title}
            </span>
          </div>
          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
            {headings.length}
          </span>
        </div>

        <ul
          ref={desktopListRef}
          className="border-l border-slate-200 dark:border-slate-800 space-y-0.5 max-h-[calc(100vh-14rem)] overflow-y-auto pr-1"
        >
          {headings.map((item) => {
            const isActive = item.id === activeId;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  data-toc-id={item.id}
                  aria-current={isActive ? 'location' : undefined}
                  onClick={(e) => handleHeadingClick(e, item.id)}
                  className={`block -ml-px border-l transition-colors leading-snug ${
                    item.level === 3
                      ? 'pl-5 py-1 text-xs'
                      : 'pl-3 py-1.5 text-[13px]'
                  } ${
                    isActive
                      ? 'border-[#C8921F] dark:border-[#E0A82E] text-[#0B2559] dark:text-[#F0C466] font-semibold'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-[#0B2559] dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {item.text}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
