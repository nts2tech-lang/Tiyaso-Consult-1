import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Code2,
  Copy,
  Link2,
  Rss,
  Search,
  Share2,
} from 'lucide-react';
import { FadeInUp, getStaggerDelay } from '../components/MotionPrimitives';
import { HeroImageLoader } from '../components/HeroImageLoader';
import { ReadTimeBadge } from '../components/ReadTimeBadge';
import { ResponsiveImage } from '../components/ResponsiveImage';
import { TableOfContents } from '../components/TableOfContents';
import { useAdvisory } from '../context/AdvisoryContext';
import { useLanguage } from '../context/LanguageContext';
import { VERTICALS } from '../data/catalog';
import type { BlogPost, RoutePath } from '../types/advisory';
import { buildCitationSnippets } from '../utils/backlinkSeo';
import { estimateBlogPostReadTime, estimateReadTime } from '../utils/readTime';

interface BlogPageProps {
  activeSlug?: string;
}

function renderStructuredContent(content: string) {
  const rawBlocks = content.split('\n\n').map((b) => b.trim()).filter(Boolean);
  const blocks: string[] = [];
  for (const raw of rawBlocks) {
    const nlIdx = raw.indexOf('\n');
    if (nlIdx !== -1 && (raw.startsWith('## ') || raw.startsWith('### '))) {
      blocks.push(raw.slice(0, nlIdx).trim());
      const rest = raw.slice(nlIdx + 1).trim();
      if (rest) blocks.push(rest);
    } else {
      blocks.push(raw);
    }
  }
  return blocks.map((block, idx) => {
    if (block.startsWith('## ')) {
      return (
        <h2
          key={idx}
          className="text-lg sm:text-xl font-semibold text-[#0B2559] dark:text-white pt-2 leading-snug"
        >
          {block.slice(3).trim()}
        </h2>
      );
    }
    if (block.startsWith('### ')) {
      return (
        <h3
          key={idx}
          className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 pt-1 leading-snug font-sans"
        >
          {block.slice(4).trim()}
        </h3>
      );
    }
    const lines = block.split('\n');
    const isBulletList = lines.length > 0 && lines.every((l) => l.trim().startsWith('- '));
    if (isBulletList) {
      return (
        <ul
          key={idx}
          className="space-y-1.5 pl-4 list-disc text-[14px] sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed"
        >
          {lines.map((line, li) => (
            <li key={li}>{line.trim().slice(2)}</li>
          ))}
        </ul>
      );
    }
    return (
      <p
        key={idx}
        className="text-[14px] sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line"
      >
        {block}
      </p>
    );
  });
}

export function BlogPage({ activeSlug }: BlogPageProps) {
  const { blogPosts, navigate, openBookingModal } = useAdvisory();
  const { t } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [query, setQuery] = useState('');
  const [copiedCitationKey, setCopiedCitationKey] = useState<string | null>(null);
  const articleBodyRef = useRef<HTMLElement>(null);

  const handleCopySnippet = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedCitationKey(key);
      window.setTimeout(() => {
        setCopiedCitationKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
      // Fallback no-op in restricted clipboard environments
    }
  };

  const publishedPosts = useMemo(
    () => blogPosts.filter((p) => p.published),
    [blogPosts]
  );

  const activePost: BlogPost | null = useMemo(() => {
    if (!activeSlug) return null;
    return publishedPosts.find((p) => p.slug === activeSlug) ?? null;
  }, [activeSlug, publishedPosts]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    publishedPosts.forEach((p) => set.add(p.category));
    return Array.from(set);
  }, [publishedPosts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publishedPosts.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.excerpt.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [publishedPosts, selectedCategory, query]);

  const activePostReadTime = useMemo(
    () => (activePost ? estimateBlogPostReadTime(activePost) : null),
    [activePost]
  );

  const blogIndexReadTime = useMemo(() => {
    const segments: string[] = [
      t('blog.eyebrow'),
      t('blog.heading'),
      t('blog.description'),
    ];
    for (const post of publishedPosts) {
      segments.push(post.category, post.title, post.excerpt);
    }
    return estimateReadTime(segments);
  }, [publishedPosts, t]);

  if (activePost) {
    const relatedVerticalMeta = activePost.relatedVertical
      ? VERTICALS[activePost.relatedVertical]
      : null;
    const relatedArticles = publishedPosts
      .filter((p) => p.id !== activePost.id)
      .slice(0, 3);

    return (
      <div className="bg-slate-50 dark:bg-[#081021] min-h-screen py-6 sm:py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
          <div className="max-w-3xl lg:max-w-[calc(100%-19.5rem)] space-y-5 sm:space-y-6">
            <a
              href="/blog"
              onClick={(e) => {
                e.preventDefault();
                navigate('/blog');
              }}
              className="inline-flex items-center gap-1.5 py-1 text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline"
            >
              <ArrowLeft className="w-4 h-4 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
              <span>{t('blog.backToBlog')}</span>
            </a>

            <header className="space-y-3 sm:space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                  <span>{activePost.category}</span>
                  <span aria-hidden="true"> · </span>
                  <span>
                    {activePost.author}
                    {activePost.authorRole ? `, ${activePost.authorRole}` : ''}
                  </span>
                  <span aria-hidden="true"> · </span>
                  <time dateTime={activePost.publishedAt} className="tabular-nums">
                    Published{' '}
                    {new Date(activePost.publishedAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                    })}
                  </time>
                  {activePost.updatedAt && activePost.updatedAt !== activePost.publishedAt && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <time dateTime={activePost.updatedAt} className="tabular-nums">
                        Updated{' '}
                        {new Date(activePost.updatedAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </time>
                    </>
                  )}
                </div>

                {activePostReadTime && (
                  <ReadTimeBadge estimate={activePostReadTime} tone="surface" />
                )}
              </div>

              <h1 className="text-2xl sm:text-4xl font-semibold text-[#0B2559] dark:text-white leading-snug sm:leading-tight">
                {activePost.title}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                {activePost.excerpt}
              </p>
            </header>

            <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
              <HeroImageLoader
                src={activePost.coverImage}
                alt={activePost.coverAlt || activePost.title}
                fallbackTitle={activePost.category}
                preset="article-hero"
                width={1376}
                height={768}
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_272px] gap-5 lg:gap-10 items-start">
            <aside className="order-first lg:order-last lg:sticky lg:top-28">
              <TableOfContents
                containerRef={articleBodyRef}
                contentKey={activePost.slug}
                title="On This Page"
              />
            </aside>

            <article
              ref={articleBodyRef}
              className="min-w-0 space-y-5 sm:space-y-6"
            >
              <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-8 space-y-4">
                {renderStructuredContent(activePost.content)}
              </div>

          {/* Article-Level Key Questions (AEO/GEO) */}
          {activePost.faqs && activePost.faqs.length > 0 && (
            <section
              aria-label="Key Questions Answered in This Guide"
              className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-8 space-y-4"
            >
              <h2 className="text-lg sm:text-xl font-semibold text-[#0B2559] dark:text-white">
                Frequently Asked Questions
              </h2>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {activePost.faqs.map((faq, idx) => (
                  <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                    <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white font-sans">
                      {faq.question}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* References */}
          {activePost.references && activePost.references.length > 0 && (
            <section className="bg-slate-100/70 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-2">
              <h2 className="text-sm font-semibold text-[#0B2559] dark:text-white font-sans">
                Regulatory &amp; Policy References
              </h2>
              <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
                {activePost.references.map((ref, idx) => (
                  <li key={idx}>· {ref}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Share & Cite This Guide — Editorial Backlink & Syndication Attribution */}
          {(() => {
            const canonicalArticleUrl = `https://tiyaso.com/blog/${activePost.slug}`;
            const citation = buildCitationSnippets({
              title: activePost.title,
              url: canonicalArticleUrl,
              author: activePost.author,
              publishedYear: new Date(activePost.publishedAt).getFullYear(),
            });
            return (
              <section
                data-toc-ignore="true"
                aria-label="Share and Cite This Advisory Guide"
                className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="space-y-0.5">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A37010] dark:text-[#E0A82E]">
                      <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Share &amp; Cite This Guide</span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Reference this TiyaSo advisory playbook on your blog, NGO portal, newsletter, or research deck with clean attribution.
                    </p>
                  </div>
                  <a
                    href="/rss.xml"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#C8921F] transition-colors shrink-0"
                  >
                    <Rss className="w-3.5 h-3.5 text-[#C8921F]" aria-hidden="true" />
                    <span>RSS Feed</span>
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                  {[
                    {
                      id: 'html',
                      label: 'Copy HTML Backlink',
                      value: citation.htmlLink,
                      icon: Code2,
                    },
                    {
                      id: 'markdown',
                      label: 'Copy Markdown Link',
                      value: citation.markdownLink,
                      icon: Copy,
                    },
                    {
                      id: 'plain',
                      label: 'Copy Press Citation',
                      value: citation.plainReference,
                      icon: Copy,
                    },
                    {
                      id: 'url',
                      label: 'Copy Canonical URL',
                      value: citation.canonicalUrl,
                      icon: Link2,
                    },
                  ].map((item) => {
                    const Icon = item.icon;
                    const isCopied = copiedCitationKey === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => void handleCopySnippet(item.id, item.value)}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                          isCopied
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-700 text-[#0B2559] dark:text-slate-100 hover:border-[#C8921F]'
                        }`}
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span className="truncate">
                          {isCopied ? 'Copied!' : item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-3">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    Embeddable HTML Attribution Snippet
                  </div>
                  <code className="block text-[11px] font-mono text-slate-700 dark:text-slate-300 break-all select-all">
                    {citation.htmlLink}
                  </code>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">
                    Share guide:
                  </span>
                  <a
                    href={citation.linkedinShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium hover:text-[#0B2559] dark:hover:text-[#E0A82E] transition-colors"
                  >
                    LinkedIn
                  </a>
                  <a
                    href={citation.twitterShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium hover:text-[#0B2559] dark:hover:text-[#E0A82E] transition-colors"
                  >
                    X / Twitter
                  </a>
                  <a
                    href={citation.whatsappShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium hover:text-[#0B2559] dark:hover:text-[#E0A82E] transition-colors"
                  >
                    WhatsApp
                  </a>
                </div>
              </section>
            );
          })()}

          {/* Contextual Related Service CTA */}
          <div
            data-toc-ignore="true"
            className="p-5 sm:p-6 rounded-2xl bg-[#0B2559] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-semibold font-sans">
                {relatedVerticalMeta
                  ? `Need ${relatedVerticalMeta.shortTitle} Advisory Support?`
                  : 'Need Advisory Support on This Topic?'}
              </h2>
              <p className="text-xs text-slate-300">
                {relatedVerticalMeta
                  ? `Explore all ${relatedVerticalMeta.keyMetricValue} services in our ${relatedVerticalMeta.title} practice or schedule a consultation.`
                  : 'Book a consultation directly with our specialist desk.'}
              </p>
              {relatedVerticalMeta && (
                <a
                  href={`/services/${relatedVerticalMeta.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/services/${relatedVerticalMeta.slug}` as RoutePath);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#F0C466] hover:underline pt-1"
                >
                  <span>Explore {relatedVerticalMeta.title} Services</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                openBookingModal(
                  activePost.relatedVertical
                    ? { vertical: activePost.relatedVertical }
                    : undefined
                )
              }
              className="w-full sm:w-auto h-11 sm:h-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl sm:rounded-lg bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] text-xs font-semibold shrink-0 active:scale-[0.98] transition-transform"
            >
              <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t('nav.bookConsultation')}</span>
            </button>
          </div>

          {/* Related Articles */}
          {relatedArticles.length > 0 && (
            <section data-toc-ignore="true" className="pt-4 space-y-4">
              <FadeInUp>
                <h2 className="text-lg font-semibold text-[#0B2559] dark:text-white">
                  Related Advisory Guides
                </h2>
              </FadeInUp>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {relatedArticles.map((rel, idx) => (
                  <FadeInUp
                    key={rel.id}
                    delay={getStaggerDelay(idx, 0.08)}
                    className="flex"
                  >
                    <a
                      href={`/blog/${rel.slug}`}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(`/blog/${rel.slug}` as RoutePath);
                      }}
                      className="w-full p-4 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 hover:border-[#C8921F] transition-colors flex flex-col justify-between gap-2"
                    >
                      <div className="space-y-1">
                        <div className="text-[11px] text-[#A37010] dark:text-[#E0A82E] font-medium tabular-nums">
                          {rel.category} · {estimateBlogPostReadTime(rel).label}
                        </div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white leading-snug font-sans">
                          {rel.title}
                        </h3>
                      </div>
                      <span className="text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E]">
                        Read Guide →
                      </span>
                    </a>
                  </FadeInUp>
                ))}
              </div>
            </section>
          )}
            </article>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 dark:bg-[#081021] min-h-screen">
      <section
        data-testid="blog-hero-section"
        className="bg-[#061229] text-white border-b border-slate-800"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-7">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-5 lg:gap-8">
            <div className="space-y-1 sm:space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <p className="text-[11px] sm:text-xs font-semibold tracking-wide text-[#E0A82E]">
                  {t('blog.eyebrow')}
                </p>
                <ReadTimeBadge estimate={blogIndexReadTime} tone="hero" />
              </div>
              <h1 className="font-serif text-xl sm:text-3xl lg:text-[32px] leading-tight text-white text-balance">
                {t('blog.heading')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl line-clamp-2">
                {t('blog.description')}
              </p>
            </div>

            <div
              data-testid="blog-hero-actions"
              className="grid grid-cols-2 sm:flex sm:flex-nowrap items-center gap-2 sm:gap-3 shrink-0"
            >
              <button
                type="button"
                onClick={() => openBookingModal()}
                className="h-10 sm:h-11 px-3.5 sm:px-5 rounded-xl bg-[#C8921F] hover:bg-[#E0A82E] text-[#061229] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
                <span>{t('about.scheduleCall')}</span>
              </button>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/contact');
                }}
                className="h-10 sm:h-11 px-3.5 sm:px-5 rounded-xl border border-white/25 hover:border-[#E0A82E] bg-white/10 hover:bg-white/15 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
              >
                <span>{t('nav.contact')}</span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-12 space-y-5 sm:space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
          <div className="flex overflow-x-auto no-scrollbar flex-nowrap sm:flex-wrap gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl sm:rounded-lg">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat
                    ? 'bg-white dark:bg-[#162747] text-[#0B2559] dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat === 'All' ? t('blog.allCategory') : cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <label htmlFor="blog-search" className="sr-only">
              {t('blog.searchPlaceholder')}
            </label>
            <input
              id="blog-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('blog.searchPlaceholder')}
              className="w-full h-11 sm:h-10 pl-9 pr-3 text-base sm:text-sm rounded-xl sm:rounded-lg bg-white dark:bg-[#0F1B33] border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 sm:py-16 text-center text-sm text-slate-500 dark:text-slate-400">
            No published articles matched your search.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {filtered.map((post, idx) => (
              <FadeInUp
                as="article"
                key={post.id}
                delay={getStaggerDelay(idx % 6, 0.06, 0.24)}
                className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] bg-slate-900 overflow-hidden">
                  <ResponsiveImage
                    src={post.coverImage}
                    alt={post.coverAlt || post.title}
                    fallbackTitle={post.category}
                    preset="card-third"
                    width={880}
                    height={491}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 sm:p-6 flex-1 flex flex-col justify-between space-y-3.5 sm:space-y-4">
                  <div className="space-y-2">
                    <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                      <span>{post.category}</span>
                      <span aria-hidden="true"> · </span>
                      <time dateTime={post.publishedAt} className="tabular-nums">
                        {new Date(post.publishedAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </time>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">
                        {t('home.minRead', {
                          minutes: estimateBlogPostReadTime(post).minutes,
                        })}
                      </span>
                    </div>
                    <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white font-sans leading-snug">
                      <a
                        href={`/blog/${post.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/blog/${post.slug}` as RoutePath);
                        }}
                        className="hover:text-[#0B2559] dark:hover:text-[#E0A82E] transition-colors"
                      >
                        {post.title}
                      </a>
                    </h2>
                    <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {post.excerpt}
                    </p>
                  </div>
                  <a
                    href={`/blog/${post.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/blog/${post.slug}` as RoutePath);
                    }}
                    className="self-start min-h-[38px] sm:min-h-0 px-3 sm:px-0 rounded-lg sm:rounded-none bg-slate-100 dark:bg-slate-800/80 sm:bg-transparent sm:dark:bg-transparent inline-flex items-center text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] sm:hover:underline active:scale-95 transition-transform"
                  >
                    Read Full Article →
                  </a>
                </div>
              </FadeInUp>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
