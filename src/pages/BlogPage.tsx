import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Calendar, Search } from 'lucide-react';
import { FadeInUp, getStaggerDelay } from '../components/MotionPrimitives';
import { HeroImageLoader } from '../components/HeroImageLoader';
import { ReadTimeBadge } from '../components/ReadTimeBadge';
import { ResponsiveImage } from '../components/ResponsiveImage';
import { TableOfContents } from '../components/TableOfContents';
import { useAdvisory } from '../context/AdvisoryContext';
import { useLanguage } from '../context/LanguageContext';
import { VERTICALS } from '../data/catalog';
import type { BlogPost, RoutePath } from '../types/advisory';
import { estimateBlogPostReadTime, estimateReadTime } from '../utils/readTime';

interface BlogPageProps {
  activeSlug?: string;
}

function renderStructuredContent(content: string) {
  const blocks = content.split('\n\n').map((b) => b.trim()).filter(Boolean);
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
  const articleBodyRef = useRef<HTMLElement>(null);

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
      <section className="bg-[#061229] text-white py-8 sm:py-14 border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3 sm:space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs font-semibold text-[#E0A82E]">
              {t('blog.eyebrow')}
            </p>
            <ReadTimeBadge estimate={blogIndexReadTime} tone="hero" />
          </div>
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-semibold tracking-tight leading-snug sm:leading-tight">
            {t('blog.heading')}
          </h1>
          <p className="text-[13px] sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            {t('blog.description')}
          </p>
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
