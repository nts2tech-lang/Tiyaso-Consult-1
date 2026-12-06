import { useEffect, useMemo, useRef, useState } from 'react';
import { Calendar, ChevronDown, RotateCcw, Search } from 'lucide-react';
import { FadeInUp } from './MotionPrimitives';
import { useAdvisory } from '../context/AdvisoryContext';
import { VERTICALS } from '../data/catalog';
import type { VerticalSlug } from '../types/advisory';
import { focusChildBySelector, resolveRovingIndex } from '../utils/a11y';
import { filterFaqs } from '../utils/seo';

export function VerticalFaqSection({ slug }: { slug: VerticalSlug }) {
  const { faqs, openBookingModal } = useAdvisory();
  const meta = VERTICALS[slug];

  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [faqQuery, setFaqQuery] = useState<string>('');
  const [openIds, setOpenIds] = useState<string[]>([]);
  const accordionRef = useRef<HTMLDivElement | null>(null);

  const verticalFaqs = useMemo(
    () => filterFaqs(faqs, slug, 'all', ''),
    [faqs, slug]
  );

  const topics = useMemo(() => {
    const set = new Set<string>();
    verticalFaqs.forEach((item) => {
      if (item.topic) set.add(item.topic);
    });
    return Array.from(set);
  }, [verticalFaqs]);

  const visibleFaqs = useMemo(
    () => filterFaqs(faqs, slug, selectedTopic, faqQuery),
    [faqs, slug, selectedTopic, faqQuery]
  );

  // Reset filters and open the first FAQ whenever switching verticals
  useEffect(() => {
    setSelectedTopic('all');
    setFaqQuery('');
    const first = verticalFaqs[0];
    setOpenIds(first ? [first.id] : []);
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ensure initial open item if FAQs hydrate asynchronously
  useEffect(() => {
    if (
      openIds.length === 0 &&
      verticalFaqs.length > 0 &&
      !faqQuery &&
      selectedTopic === 'all'
    ) {
      setOpenIds([verticalFaqs[0].id]);
    }
  }, [verticalFaqs, openIds.length, faqQuery, selectedTopic]);

  const toggleItem = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allVisibleExpanded =
    visibleFaqs.length > 0 && visibleFaqs.every((f) => openIds.includes(f.id));

  const handleToggleAll = () => {
    if (allVisibleExpanded) {
      setOpenIds([]);
    } else {
      setOpenIds(visibleFaqs.map((f) => f.id));
    }
  };

  const resetFilters = () => {
    setSelectedTopic('all');
    setFaqQuery('');
    setOpenIds(verticalFaqs[0] ? [verticalFaqs[0].id] : []);
  };

  return (
    <section
      id="vertical-faqs"
      aria-labelledby="vertical-faq-heading"
      data-testid="vertical-faq-section"
      className="bg-slate-100/70 dark:bg-[#0A1429] border-t border-slate-200 dark:border-slate-800 py-10 sm:py-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 items-start">
        {/* Left Editorial Summary & Controls */}
        <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-4 sm:space-y-6">
          <FadeInUp className="space-y-2">
            <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E] tabular-nums">
              Client Guidance · {verticalFaqs.length} Answered Questions
            </p>
            <h2
              id="vertical-faq-heading"
              className="text-xl sm:text-3xl font-semibold text-[#0B2559] dark:text-white leading-snug sm:leading-tight [text-wrap:balance]"
            >
              Frequently Asked Questions on {meta.shortTitle}
            </h2>
            <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Clear answers on eligibility, statutory compliance, project timelines,
              and advisory engagement structure for {meta.title}.
            </p>
          </FadeInUp>

          {/* Search FAQs */}
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="vertical-faq-search" className="sr-only">
              Search {meta.shortTitle} FAQs
            </label>
            <input
              id="vertical-faq-search"
              type="text"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder={`Search ${meta.shortTitle} questions...`}
              className="w-full h-11 sm:h-10 pl-9 pr-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-[#0F1B33] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#0B2559] dark:focus:border-[#E0A82E]"
            />
          </div>

          {/* Topic Filter Segmented Buttons */}
          {topics.length > 1 && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Filter by Topic
              </div>
              <div
                className="flex overflow-x-auto no-scrollbar flex-nowrap sm:flex-wrap gap-1.5 -mx-4 px-4 sm:mx-0 sm:px-0"
                role="group"
                aria-label="Filter FAQs by topic"
              >
                <button
                  type="button"
                  onClick={() => setSelectedTopic('all')}
                  aria-pressed={selectedTopic === 'all'}
                  className={`px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-[36px] text-xs font-medium rounded-xl sm:rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    selectedTopic === 'all'
                      ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]'
                      : 'bg-white dark:bg-[#0F1B33] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  All Topics ({verticalFaqs.length})
                </button>
                {topics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => setSelectedTopic(topic)}
                    aria-pressed={selectedTopic === topic}
                    className={`px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-[36px] text-xs font-medium rounded-xl sm:rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      selectedTopic === topic
                        ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229]'
                        : 'bg-white dark:bg-[#0F1B33] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Secondary Action Prompt */}
          <div className="hidden lg:block pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Need a tailored feasibility check or compliance roadmap not listed here?
            </p>
            <button
              type="button"
              onClick={() =>
                openBookingModal({
                  vertical: slug,
                  serviceTitle: `${meta.shortTitle} Discovery Consultation`,
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Schedule Discovery Call</span>
            </button>
          </div>
        </div>

        {/* Right Accordion Stack */}
        <div className="lg:col-span-8 space-y-3.5 sm:space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
            <div
              role="status"
              aria-live="polite"
              className="text-xs text-slate-600 dark:text-slate-400 tabular-nums"
            >
              Showing {visibleFaqs.length} of {verticalFaqs.length} questions
              {selectedTopic !== 'all' ? ` · ${selectedTopic}` : ''}
            </div>
            {visibleFaqs.length > 0 && (
              <button
                type="button"
                onClick={handleToggleAll}
                className="text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8921F] rounded px-1 py-1 whitespace-nowrap"
              >
                {allVisibleExpanded ? 'Collapse All' : 'Expand All'}
              </button>
            )}
          </div>

          {visibleFaqs.length === 0 ? (
            <div className="p-6 sm:p-8 rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 text-center space-y-3">
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                No FAQs matched &ldquo;{faqQuery || selectedTopic}&rdquo;.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Try another keyword or reset the topic filter to browse all {meta.shortTitle} answers.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-xl sm:rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset FAQ Filters</span>
              </button>
            </div>
          ) : (
            <div
              ref={accordionRef}
              className="rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden"
            >
              {visibleFaqs.map((faq, idx) => {
                const isOpen = openIds.includes(faq.id);
                const buttonId = `faq-trigger-${faq.id}`;
                const panelId = `faq-panel-${faq.id}`;
                return (
                  <div key={faq.id} data-testid={`faq-item-${faq.id}`}>
                    <h3>
                      <button
                        id={buttonId}
                        type="button"
                        data-faq-trigger="true"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => toggleItem(faq.id)}
                        onKeyDown={(e) => {
                          const result = resolveRovingIndex({
                            key: e.key,
                            currentIndex: idx,
                            count: visibleFaqs.length,
                            orientation: 'vertical',
                          });
                          if (!result.handled) return;
                          e.preventDefault();
                          focusChildBySelector(
                            accordionRef.current,
                            '[data-faq-trigger="true"]',
                            result.nextIndex
                          );
                        }}
                        className="w-full px-4 sm:px-6 py-4 sm:py-5 min-h-[56px] text-left flex items-start justify-between gap-3 sm:gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#C8921F] transition-colors"
                      >
                        <div className="space-y-1 pr-1 sm:pr-2">
                          <div className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-mono font-semibold text-[#A37010] dark:text-[#E0A82E] tabular-nums">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{faq.topic}</span>
                          </div>
                          <span className="block text-[13.5px] sm:text-base font-semibold text-[#0B2559] dark:text-white leading-snug">
                            {faq.question}
                          </span>
                        </div>
                        <ChevronDown
                          className={`w-5 h-5 text-slate-500 dark:text-slate-400 shrink-0 mt-1 transition-transform duration-200 motion-reduce:transition-none ${
                            isOpen ? 'rotate-180 text-[#0B2559] dark:text-[#E0A82E]' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </h3>

                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={buttonId}
                      hidden={!isOpen}
                      className="px-4 sm:px-6 pb-4 sm:pb-5 pt-1"
                    >
                      <div className="pl-0 sm:pl-7 space-y-3">
                        <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-[68ch]">
                          {faq.answer}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            openBookingModal({
                              vertical: slug,
                              serviceTitle: `${faq.topic} — ${meta.shortTitle}`,
                            })
                          }
                          className="inline-flex items-center py-1 text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8921F] rounded"
                        >
                          Discuss {faq.topic} with a Specialist →
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Compact mobile discovery CTA below accordion */}
          <div className="lg:hidden pt-2">
            <button
              type="button"
              onClick={() =>
                openBookingModal({
                  vertical: slug,
                  serviceTitle: `${meta.shortTitle} Discovery Consultation`,
                })
              }
              className="w-full h-11 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold active:scale-[0.98] transition-transform"
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Schedule {meta.shortTitle} Discovery Call</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
