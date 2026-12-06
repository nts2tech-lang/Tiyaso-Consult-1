import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Globe2,
  Link2,
  Loader2,
  RefreshCw,
  Rss,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAdvisory } from '../../context/AdvisoryContext';
import {
  buildOfficialNapProfile,
  buildUtmBacklinkUrl,
  HIGH_AUTHORITY_BACKLINK_DIRECTORY,
  INDEXNOW_DEFAULT_KEY,
  TIYASO_CIN,
  TIYASO_DIRECTOR_NAME,
  type BacklinkOpportunity,
} from '../../utils/backlinkSeo';

const CHECKLIST_STORAGE_KEY = 'tiyaso_backlink_checklist_v1';

function readSavedChecklist(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function SeoBacklinkHubPanel() {
  const { siteConfig, blogPosts, services, submitIndexNowPing } = useAdvisory();

  const [completedMap, setCompletedMap] = useState<Record<string, boolean>>(() =>
    readSavedChecklist()
  );
  const [categoryFilter, setCategoryFilter] = useState<
    'All' | BacklinkOpportunity['category']
  >('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // IndexNow submission state
  const [pinging, setPinging] = useState(false);
  const [pingResult, setPingResult] = useState<{
    ok: boolean;
    message: string;
    submittedCount?: number;
    keyLocation?: string;
  } | null>(null);

  // UTM Backlink Builder state
  const [utmTargetPath, setUtmTargetPath] = useState('/services/ngo-growth');
  const [utmSource, setUtmSource] = useState('linkedin');
  const [utmMedium, setUtmMedium] = useState('directory');
  const [utmCampaign, setUtmCampaign] = useState('authority-backlinks-2026');
  const [utmAnchor, setUtmAnchor] = useState(
    'TiyaSo NGO 12A, 80G & CSR-1 Advisory'
  );

  const canonicalOrigin = 'https://tiyaso.com';

  const officialNapText = useMemo(
    () => buildOfficialNapProfile(siteConfig, canonicalOrigin),
    [siteConfig]
  );

  const generatedUtmUrl = useMemo(
    () =>
      buildUtmBacklinkUrl({
        targetUrl: `${canonicalOrigin}${utmTargetPath}`,
        source: utmSource,
        medium: utmMedium,
        campaign: utmCampaign,
      }),
    [utmTargetPath, utmSource, utmMedium, utmCampaign]
  );

  const generatedHtmlAnchor = useMemo(() => {
    const safeAnchor = (utmAnchor.trim() || 'TiyaSo Advisory Consultation')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const safeHref = generatedUtmUrl.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
    return `<a href="${safeHref}" target="_blank" rel="noopener">${safeAnchor}</a>`;
  }, [generatedUtmUrl, utmAnchor]);

  const toggleChecklistItem = (id: string) => {
    setCompletedMap((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        window.localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2200);
    } catch {
      // Ignore restricted clipboard environments
    }
  };

  const handlePingIndexNow = async () => {
    setPinging(true);
    setPingResult(null);
    try {
      const result = await submitIndexNowPing();
      setPingResult({
        ok: result.ok,
        message: result.message,
        submittedCount: result.submittedCount,
        keyLocation: result.keyLocation,
      });
    } catch (err) {
      setPingResult({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Unable to contact IndexNow API right now.',
      });
    } finally {
      setPinging(false);
    }
  };

  const filteredDirectory = useMemo(() => {
    if (categoryFilter === 'All') return HIGH_AUTHORITY_BACKLINK_DIRECTORY;
    return HIGH_AUTHORITY_BACKLINK_DIRECTORY.filter(
      (item) => item.category === categoryFilter
    );
  }, [categoryFilter]);

  const completedCount = useMemo(
    () =>
      HIGH_AUTHORITY_BACKLINK_DIRECTORY.filter((item) => Boolean(completedMap[item.id]))
        .length,
    [completedMap]
  );

  const progressPct = Math.round(
    (completedCount / HIGH_AUTHORITY_BACKLINK_DIRECTORY.length) * 100
  );

  const publishedBlogCount = blogPosts.filter((p) => p.published).length;
  const activeServiceCount = services.filter((s) => s.active).length;

  const crawlerEndpoints = [
    {
      label: 'XML Sitemap',
      path: '/sitemap.xml',
      desc: 'Google & Bing URL discovery',
    },
    {
      label: 'Robots.txt (AI + Search)',
      path: '/robots.txt',
      desc: 'Allows Googlebot, OAI-SearchBot, PerplexityBot, ClaudeBot',
    },
    {
      label: 'RSS 2.0 Syndication Feed',
      path: '/rss.xml',
      desc: 'Auto-syndicate blog playbooks to Medium, Substack & aggregators',
    },
    {
      label: 'AI Knowledge Index',
      path: '/llms.txt',
      desc: 'Structured entity summary for ChatGPT, Perplexity & Gemini',
    },
    {
      label: 'Full AI Service Reference',
      path: '/llms-full.txt',
      desc: `Complete catalog (${activeServiceCount} services & ${publishedBlogCount} guides)`,
    },
    {
      label: 'IndexNow Key File',
      path: `/${INDEXNOW_DEFAULT_KEY}.txt`,
      desc: 'Instant crawl verification key for Bing & ChatGPT Search',
    },
  ];

  const categories: Array<'All' | BacklinkOpportunity['category']> = [
    'All',
    'Search Engine & Local',
    'Business & Agency Directory',
    'Social & Authority',
    'Content Syndication',
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-[#0B2559] dark:text-white font-sans">
            SEO, AI Search &amp; Authority Backlink Hub
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Instant search engine indexing (IndexNow), AI crawler feeds, consistent CIN/NAP entity signals, and white-hat backlink outreach.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handlePingIndexNow()}
          disabled={pinging}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl sm:rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold hover:opacity-95 disabled:opacity-60 transition-opacity shrink-0"
        >
          {pinging ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          <span>{pinging ? 'Submitting URLs...' : 'Ping IndexNow (Bing & AI Search)'}</span>
        </button>
      </div>

      {/* IndexNow Result Banner */}
      {pingResult && (
        <div
          role="status"
          className={`p-4 rounded-xl border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            pingResult.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
          }`}
        >
          <div className="space-y-0.5">
            <div className="font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{pingResult.message}</span>
            </div>
            {pingResult.keyLocation && (
              <div className="text-[11px] opacity-85 font-mono">
                Key verified at: {pingResult.keyLocation}
              </div>
            )}
          </div>
          {typeof pingResult.submittedCount === 'number' && pingResult.submittedCount > 0 && (
            <span className="font-mono font-semibold shrink-0 tabular-nums">
              {pingResult.submittedCount} URLs sent
            </span>
          )}
        </div>
      )}

      {/* Machine-Readable SEO & AI Discovery Endpoints */}
      <section className="p-5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#C8921F]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[#0B2559] dark:text-white">
              Live Google Search &amp; AI Crawler Endpoints
            </h3>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Schema.org E-E-A-T · CIN {TIYASO_CIN} · Director: {TIYASO_DIRECTOR_NAME}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {crawlerEndpoints.map((ep) => (
            <a
              key={ep.path}
              href={ep.path}
              target="_blank"
              rel="noopener noreferrer"
              className="group p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-[#C8921F] bg-slate-50/70 dark:bg-slate-900/50 transition-colors flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  {ep.label}
                </span>
                <ExternalLink
                  className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#C8921F] shrink-0"
                  aria-hidden="true"
                />
              </div>
              <div className="font-mono text-[11px] text-[#0B2559] dark:text-[#E0A82E] truncate">
                {canonicalOrigin}
                {ep.path}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                {ep.desc}
              </p>
            </a>
          ))}
        </div>
      </section>

      {/* Consistent NAP + CIN Entity Profile & UTM Backlink Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Official NAP + CIN Copy Card */}
        <section className="p-5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#C8921F]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#0B2559] dark:text-white">
                Official NAP &amp; CIN Entity Profile
              </h3>
            </div>
            <button
              type="button"
              onClick={() => void handleCopy('nap', officialNapText)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#C8921F]"
            >
              {copiedId === 'nap' ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedId === 'nap' ? 'Copied' : 'Copy Exact Profile'}</span>
            </button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Use this exact Name, Address, Phone, and CIN across Google Business Profile, Crunchbase, LinkedIn, Clutch, IndiaMART, and Justdial so Google links all citations to one verified Knowledge Graph entity.
          </p>
          <pre className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed select-all">
            {officialNapText}
          </pre>
        </section>

        {/* UTM Backlink & HTML Anchor Builder */}
        <section className="p-5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-3.5">
          <div className="flex items-center gap-2">
            <Link2 className="w-4 h-4 text-[#C8921F]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[#0B2559] dark:text-white">
              Tracked Backlink &amp; HTML Anchor Builder
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Generate UTM-tagged landing URLs for directories, guest articles, and press releases — tracked automatically via Google Tag (<span className="font-mono">GTM-WCS76FXV</span>).
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Target Page
              </span>
              <select
                value={utmTargetPath}
                onChange={(e) => setUtmTargetPath(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              >
                <option value="/">Home (/)</option>
                <option value="/services/ngo-growth">NGO Growth &amp; CSR (/services/ngo-growth)</option>
                <option value="/services/business-growth">Business Growth &amp; Tax (/services/business-growth)</option>
                <option value="/services/play-school">Play School Consulting (/services/play-school)</option>
                <option value="/services/election-campaign">Election Campaign (/services/election-campaign)</option>
                <option value="/packages">Packages (/packages)</option>
                <option value="/about">About &amp; Director (/about)</option>
                <option value="/blog">Advisory Guides (/blog)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Referring Platform (utm_source)
              </span>
              <input
                type="text"
                value={utmSource}
                onChange={(e) => setUtmSource(e.target.value)}
                placeholder="clutch, linkedin, indiamart..."
                className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Channel (utm_medium)
              </span>
              <input
                type="text"
                value={utmMedium}
                onChange={(e) => setUtmMedium(e.target.value)}
                placeholder="directory, guest-post, pr..."
                className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </label>

            <label className="space-y-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Campaign Label
              </span>
              <input
                type="text"
                value={utmCampaign}
                onChange={(e) => setUtmCampaign(e.target.value)}
                placeholder="authority-backlinks-2026"
                className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </label>

            <label className="sm:col-span-2 space-y-1">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Anchor Text (for guest posts &amp; partner pages)
              </span>
              <input
                type="text"
                value={utmAnchor}
                onChange={(e) => setUtmAnchor(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
              />
            </label>
          </div>

          <div className="space-y-2 pt-1">
            <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 text-[11px] font-mono text-slate-700 dark:text-slate-300 break-all">
              {generatedUtmUrl}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCopy('utm-url', generatedUtmUrl)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold"
              >
                {copiedId === 'utm-url' ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedId === 'utm-url' ? 'Copied URL' : 'Copy Tracked URL'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCopy('utm-html', generatedHtmlAnchor)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:border-[#C8921F]"
              >
                {copiedId === 'utm-html' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedId === 'utm-html' ? 'Copied HTML' : 'Copy HTML <a> Tag'}</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* High-Authority White-Hat Backlink & Directory Tracker */}
      <section className="p-5 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-[#C8921F]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#0B2559] dark:text-white">
                High-Authority Backlink &amp; Citation Checklist
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              White-hat Indian &amp; global authority placements that boost domain authority, local map pack rankings, and ChatGPT/Perplexity citations.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right">
              <div className="text-xs font-mono font-semibold text-[#0B2559] dark:text-[#E0A82E] tabular-nums">
                {completedCount} / {HIGH_AUTHORITY_BACKLINK_DIRECTORY.length} Live ({progressPct}%)
              </div>
              <div className="w-32 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mt-1">
                <div
                  className="h-full rounded-full bg-[#C8921F] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
            {completedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCompletedMap({});
                  try {
                    window.localStorage.removeItem(CHECKLIST_STORAGE_KEY);
                  } catch {
                    // ignore
                  }
                }}
                title="Reset checklist progress"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] font-semibold'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Directory List */}
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {filteredDirectory.map((item) => {
            const done = Boolean(completedMap[item.id]);
            const fullTargetUrl = `${canonicalOrigin}${item.targetPath}`;
            return (
              <div
                key={item.id}
                className={`py-3.5 flex flex-col md:flex-row md:items-start justify-between gap-3 ${
                  done ? 'opacity-70' : ''
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <input
                    id={`backlink-${item.id}`}
                    type="checkbox"
                    checked={done}
                    onChange={() => toggleChecklistItem(item.id)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 dark:border-slate-600 accent-[#0B2559] dark:accent-[#C8921F] cursor-pointer shrink-0"
                  />
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={`backlink-${item.id}`}
                        className={`text-xs sm:text-sm font-semibold cursor-pointer ${
                          done
                            ? 'line-through text-slate-500 dark:text-slate-400'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {item.platform}
                      </label>
                      <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {item.priority}
                      </span>
                      <span className="text-[11px] text-[#A37010] dark:text-[#E0A82E] font-medium">
                        {item.linkType}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.actionNote}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>
                        Anchor:{' '}
                        <strong className="text-slate-700 dark:text-slate-200">
                          {item.recommendedAnchor}
                        </strong>
                      </span>
                      <span className="font-mono truncate">{fullTargetUrl}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pl-7 md:pl-0 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleCopy(`url-${item.id}`, fullTargetUrl)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-[#C8921F]"
                  >
                    {copiedId === `url-${item.id}` ? (
                      <Check className="w-3 h-3 text-emerald-600" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3 h-3" aria-hidden="true" />
                    )}
                    <span>{copiedId === `url-${item.id}` ? 'Copied' : 'Copy Link'}</span>
                  </button>
                  <a
                    href={item.submitUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    <span>Open</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Rss className="w-3.5 h-3.5 text-[#C8921F]" aria-hidden="true" />
            <span>
              Tip: Connect <span className="font-mono">https://tiyaso.com/rss.xml</span> to Medium, Substack, or Flipboard for automatic canonical backlinks whenever you publish in Blog CMS.
            </span>
          </span>
        </div>
      </section>
    </div>
  );
}
