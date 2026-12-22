import { ArrowRight, Home, Search } from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';
import { VERTICAL_LIST } from '../data/catalog';
import type { RoutePath } from '../types/advisory';

export function NotFoundPage() {
  const { navigate, pathname, setSearchOpen } = useAdvisory();

  return (
    <div className="bg-slate-50 dark:bg-[#081021] min-h-[70vh] py-12 sm:py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-10 space-y-5">
          <p className="text-xs font-mono font-semibold text-[#A37010] dark:text-[#E0A82E]">
            Error 404 · Page Not Found
          </p>
          <h1 className="text-2xl sm:text-4xl font-semibold text-[#0B2559] dark:text-white tracking-tight">
            The Page You Requested Could Not Be Found
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
            We could not locate a page at{' '}
            <span className="font-mono text-xs text-slate-800 dark:text-slate-200 break-all">
              {pathname}
            </span>
            . You can return to the homepage, search our consulting catalog, or
            jump directly into one of TiyaSo Advisory Consultation&apos;s five
            service divisions below.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl sm:rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-sm font-semibold transition-colors"
            >
              <Home className="w-4 h-4" aria-hidden="true" />
              <span>Return to Home</span>
            </a>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl sm:rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm font-medium hover:border-[#0B2559] dark:hover:border-[#E0A82E] transition-colors"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>Search Services &amp; Guides</span>
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-[#0B2559] dark:text-white">
            Explore Our Five Service Divisions
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {VERTICAL_LIST.map((v) => (
              <a
                key={v.slug}
                href={`/services/${v.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/services/${v.slug}` as RoutePath);
                }}
                className="p-4 sm:p-5 rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 hover:border-[#C8921F] transition-colors flex flex-col justify-between gap-2"
              >
                <div>
                  <div className="text-xs font-mono text-[#A37010] dark:text-[#E0A82E]">
                    {v.indexLabel} · {v.keyMetricValue} Services
                  </div>
                  <div className="text-base font-semibold text-[#0B2559] dark:text-white mt-1">
                    {v.title}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                    {v.tagline}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] pt-1">
                  <span>View {v.shortTitle} Services</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </a>
            ))}
            <a
              href="/services/digital-india"
              onClick={(e) => {
                e.preventDefault();
                navigate('/services/digital-india');
              }}
              className="sm:col-span-2 p-4 sm:p-5 rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 hover:border-[#C8921F] transition-colors flex flex-col justify-between gap-2"
            >
              <div>
                <div className="text-xs font-mono text-[#A37010] dark:text-[#E0A82E]">
                  05 · 6 Complete Setups
                </div>
                <div className="text-base font-semibold text-[#0B2559] dark:text-white mt-1">
                  Digital India — Complete Turnkey Setup
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  Digital Classroom, Video Conference Room, Online Teaching Studio, Digital Ad Board, 3D Building Panel &amp; Bulk Computer Lab Setup.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B2559] dark:text-[#E0A82E] pt-1">
                <span>Explore Digital India</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
