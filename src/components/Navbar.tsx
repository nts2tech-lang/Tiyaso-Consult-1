import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';
import { useLanguage } from '../context/LanguageContext';
import { VERTICAL_LIST } from '../data/catalog';
import type { RoutePath, VerticalSlug } from '../types/advisory';
import type { LocalizedVerticalCopy, TranslationKey } from '../utils/i18n';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { focusChildBySelector, resolveRovingIndex } from '../utils/a11y';
import { preloadAdminDashboard } from '../utils/lazyChunks';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

function getMobileRouteContext(
  route: RoutePath,
  t: (key: TranslationKey) => string,
  getVerticalCopy: (slug: VerticalSlug) => LocalizedVerticalCopy
): {
  title: string;
  backTo: RoutePath | null;
} {
  if (route === '/') return { title: '', backTo: null };
  if (route === '/services') return { title: t('nav.services'), backTo: '/' };
  if (route === '/packages') return { title: t('nav.packages'), backTo: '/' };
  if (route === '/shop') return { title: t('nav.shop'), backTo: '/' };
  if (route === '/services/digital-india') {
    return { title: 'Digital India', backTo: '/services' };
  }
  if (route.startsWith('/services/')) {
    const slug = route.replace('/services/', '') as VerticalSlug;
    const copy = getVerticalCopy(slug);
    return {
      title: copy ? copy.shortTitle : t('nav.servicesShort'),
      backTo: '/services',
    };
  }
  if (route === '/about') return { title: t('nav.about'), backTo: '/' };
  if (route === '/blog') return { title: t('nav.blog'), backTo: '/' };
  if (route.startsWith('/blog/')) return { title: t('nav.insights'), backTo: '/blog' };
  if (route === '/contact') return { title: t('nav.contact'), backTo: '/' };
  if (route === '/privacy-policy') return { title: 'Privacy Policy', backTo: '/' };
  if (route === '/terms-and-conditions')
    return { title: 'Terms & Conditions', backTo: '/' };
  if (route === '/admin') return { title: t('nav.admin'), backTo: '/' };
  return { title: '', backTo: '/' };
}

export function Navbar() {
  const {
    route,
    navigate,
    darkMode,
    toggleDarkMode,
    setSearchOpen,
    openBookingModal,
    siteConfig,
    shopCart,
  } = useAdvisory();
  const { t, getVerticalCopy } = useLanguage();
  const shopCartCount = shopCart.reduce((sum, item) => sum + item.quantity, 0);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesMenuOpen, setServicesMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const servicesTriggerRef = useRef<HTMLButtonElement>(null);
  const servicesMenuRef = useRef<HTMLDivElement>(null);
  const pendingServicesMenuFocusRef = useRef<number | null>(null);
  const mobileDialogRef = useRef<HTMLDivElement>(null);

  useDialogA11y({
    isOpen: mobileOpen,
    onClose: () => setMobileOpen(false),
    containerRef: mobileDialogRef,
  });

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setServicesMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && servicesMenuOpen) {
        setServicesMenuOpen(false);
        servicesTriggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onOutsideClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [servicesMenuOpen]);

  useEffect(() => {
    setMobileOpen(false);
  }, [route]);

  useEffect(() => {
    if (!servicesMenuOpen) return;
    if (pendingServicesMenuFocusRef.current !== null) {
      const idx = pendingServicesMenuFocusRef.current;
      pendingServicesMenuFocusRef.current = null;
      focusChildBySelector(servicesMenuRef.current, '[role="menuitem"]', idx);
    }
  }, [servicesMenuOpen]);

  const handleServicesMenuKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      servicesMenuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []
    );
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    const { handled, nextIndex } = resolveRovingIndex({
      key: e.key,
      currentIndex,
      count: items.length,
      orientation: 'vertical',
    });
    if (handled) {
      e.preventDefault();
      focusChildBySelector(servicesMenuRef.current, '[role="menuitem"]', nextIndex);
    } else if (e.key === 'Tab') {
      setServicesMenuOpen(false);
    }
  };

  const handleNav = (to: RoutePath) => {
    setMobileOpen(false);
    setServicesMenuOpen(false);
    navigate(to);
  };

  const isServicesActive =
    route === '/services' || route.startsWith('/services/');
  const isBlogActive = route === '/blog' || route.startsWith('/blog/');
  const mobileContext = getMobileRouteContext(route, t, getVerticalCopy);

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#081021]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        {siteConfig.showAnnouncement && siteConfig.announcementText && (
          <div className="block bg-[#0B2559] dark:bg-[#12264D] text-white text-[11px] sm:text-xs py-1.5 px-3 sm:px-4 text-center line-clamp-2 lg:truncate">
            {siteConfig.announcementText}
          </div>
        )}

        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-2 lg:gap-8">
          {/* Zone 1: Mobile Contextual Back + Brand Logo lockup */}
          <div className="flex items-center gap-1.5 min-w-0">
            {mobileContext.backTo && (
                <button
                type="button"
                onClick={() => handleNav(mobileContext.backTo!)}
                aria-label={`Back to ${
                  mobileContext.backTo === '/'
                    ? 'Home'
                    : mobileContext.backTo === '/blog'
                      ? 'News & Insights'
                      : 'Services'
                }`}
                className="lg:hidden w-10 h-10 -ml-1 inline-flex items-center justify-center rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-transform shrink-0"
              >
                <ArrowLeft className="w-5 h-5" aria-hidden="true" />
              </button>
            )}

            {mobileContext.backTo ? (
              <>
                <span className="sm:hidden text-[15px] font-semibold text-[#0B2559] dark:text-white truncate">
                  {mobileContext.title}
                </span>
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav('/');
                  }}
                  aria-label={siteConfig.brandName}
                  className="hidden sm:flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8921F] rounded-md"
                >
                  <BrandLogo
                    isHero
                    surface="auto"
                    logoDataUrl={siteConfig.logoDataUrl}
                    alt={`${siteConfig.brandName} logo`}
                    width={210}
                    height={101}
                    className="h-9 lg:h-11 w-auto object-contain max-w-[180px] lg:max-w-[215px]"
                  />
                </a>
              </>
            ) : (
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  handleNav('/');
                }}
                aria-label={siteConfig.brandName}
                className="flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8921F] rounded-md"
              >
                <BrandLogo
                  isHero
                  surface="auto"
                  logoDataUrl={siteConfig.logoDataUrl}
                  alt={`${siteConfig.brandName} logo`}
                  width={210}
                  height={101}
                  className="h-8 sm:h-9 lg:h-11 w-auto object-contain max-w-[165px] sm:max-w-[190px] lg:max-w-[215px]"
                />
              </a>
            )}
          </div>

          {/* Zone 2: Concise single-line text nav links (Desktop) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-4 xl:gap-5 text-sm font-medium"
          >
            <a
              href="/"
              aria-current={route === '/' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                handleNav('/');
              }}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                route === '/'
                  ? 'text-[#0B2559] dark:text-[#E0A82E] border-[#C8921F]'
                  : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-[#0B2559] dark:hover:text-white'
              }`}
            >
              {t('nav.home')}
            </a>

            <div ref={dropdownRef} className="relative">
              <button
                ref={servicesTriggerRef}
                type="button"
                aria-expanded={servicesMenuOpen}
                aria-haspopup="menu"
                aria-controls="navbar-services-menu"
                onClick={() => setServicesMenuOpen((prev) => !prev)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                    e.preventDefault();
                    const targetIdx = e.key === 'ArrowUp' ? VERTICAL_LIST.length + 1 : 0;
                    if (servicesMenuOpen) {
                      focusChildBySelector(
                        servicesMenuRef.current,
                        '[role="menuitem"]',
                        targetIdx
                      );
                    } else {
                      pendingServicesMenuFocusRef.current = targetIdx;
                      setServicesMenuOpen(true);
                    }
                  }
                }}
                className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  isServicesActive
                    ? 'text-[#0B2559] dark:text-[#E0A82E] border-[#C8921F]'
                    : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-[#0B2559] dark:hover:text-white'
                }`}
              >
                <span>{t('nav.services')}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    servicesMenuOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {servicesMenuOpen && (
                <div
                  id="navbar-services-menu"
                  ref={servicesMenuRef}
                  role="menu"
                  aria-label={t('nav.services')}
                  onKeyDown={handleServicesMenuKeyDown}
                  className="absolute left-0 top-full mt-3 w-80 bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl p-2 z-50"
                >
                  <a
                    href="/services"
                    role="menuitem"
                    aria-current={route === '/services' ? 'page' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav('/services');
                    }}
                    className="block w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors border-b border-slate-100 dark:border-slate-800 mb-1"
                  >
                    <div className="text-sm font-semibold text-[#0B2559] dark:text-white">
                      {t('nav.allServicesDirectory')}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {t('nav.allServicesSubtitle')}
                    </div>
                  </a>
                  {VERTICAL_LIST.map((v) => {
                    const target = `/services/${v.slug}` as RoutePath;
                    const vCopy = getVerticalCopy(v.slug);
                    return (
                      <a
                        key={v.slug}
                        href={target}
                        role="menuitem"
                        aria-current={route === target ? 'page' : undefined}
                        onClick={(e) => {
                          e.preventDefault();
                          handleNav(target);
                        }}
                        className="block w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors"
                      >
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {v.indexLabel}. {vCopy.shortTitle}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {vCopy.tagline}
                        </div>
                      </a>
                    );
                  })}
                  <a
                    href="/services/digital-india"
                    role="menuitem"
                    aria-current={route === '/services/digital-india' ? 'page' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNav('/services/digital-india');
                    }}
                    className="block w-full text-left px-3 py-2.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors border-t border-slate-100 dark:border-slate-800 mt-1"
                  >
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      05. Digital India
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      Smart Classroom, Studio, Bulk PC Lab &amp; 3D Panel
                    </div>
                  </a>
                </div>
              )}
            </div>

            <a
              href="/packages"
              aria-current={route === '/packages' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                handleNav('/packages');
              }}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                route === '/packages'
                  ? 'text-[#0B2559] dark:text-[#E0A82E] border-[#C8921F]'
                  : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-[#0B2559] dark:hover:text-white'
              }`}
            >
              {t('nav.packages')}
            </a>

            <a
              href="/shop"
              aria-current={route === '/shop' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                handleNav('/shop');
              }}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                route === '/shop'
                  ? 'text-[#0B2559] dark:text-[#E0A82E] border-[#C8921F]'
                  : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-[#0B2559] dark:hover:text-white'
              }`}
            >
              {t('nav.shop')}
              {shopCartCount > 0 ? (
                <span className="ml-1 font-mono text-xs text-[#A37010] dark:text-[#E0A82E] tabular-nums">
                  ({shopCartCount})
                </span>
              ) : null}
            </a>

            <a
              href="/about"
              aria-current={route === '/about' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                handleNav('/about');
              }}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                route === '/about'
                  ? 'text-[#0B2559] dark:text-[#E0A82E] border-[#C8921F]'
                  : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-[#0B2559] dark:hover:text-white'
              }`}
            >
              {t('nav.about')}
            </a>

            <a
              href="/blog"
              aria-current={isBlogActive ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                handleNav('/blog');
              }}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                isBlogActive
                  ? 'text-[#0B2559] dark:text-[#E0A82E] border-[#C8921F]'
                  : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-[#0B2559] dark:hover:text-white'
              }`}
            >
              {t('nav.blog')}
            </a>

            <a
              href="/contact"
              aria-current={route === '/contact' ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                handleNav('/contact');
              }}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                route === '/contact'
                  ? 'text-[#0B2559] dark:text-[#E0A82E] border-[#C8921F]'
                  : 'text-slate-600 dark:text-slate-300 border-transparent hover:text-[#0B2559] dark:hover:text-white'
              }`}
            >
              {t('nav.contact')}
            </a>
          </nav>

          {/* Zone 3: Compact utilities + 1 Primary CTA */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t('nav.searchSite')}
              title={`${t('nav.searchSite')} (Ctrl+K)`}
              className="w-10 h-10 inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8921F]"
            >
              <Search className="w-[18px] h-[18px] lg:w-4 lg:h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              data-testid="navbar-theme-toggle"
              onClick={(e) => toggleDarkMode(e.currentTarget)}
              aria-pressed={darkMode}
              aria-label={darkMode ? t('nav.switchToLight') : t('nav.switchToDark')}
              title={darkMode ? t('nav.switchToLight') : t('nav.switchToDark')}
              className="group relative overflow-hidden h-10 min-w-[40px] px-2.5 xl:px-3 inline-flex items-center justify-center gap-1.5 rounded-xl lg:rounded-lg border border-slate-200 dark:border-slate-700/90 bg-slate-50/90 dark:bg-[#0F1B33] text-slate-700 dark:text-slate-200 hover:border-[#C8921F] dark:hover:border-[#E0A82E] hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-colors duration-200 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8921F]"
            >
              <span className="relative w-[18px] h-[18px] lg:w-4 lg:h-4 inline-flex items-center justify-center">
                <AnimatePresence mode="wait" initial={false}>
                  {darkMode ? (
                    <motion.span
                      key="theme-sun"
                      initial={{ opacity: 0, rotate: -65, scale: 0.6 }}
                      animate={{ opacity: 1, rotate: 0, scale: 1 }}
                      exit={{ opacity: 0, rotate: 65, scale: 0.6 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-flex items-center justify-center"
                    >
                      <Sun
                        className="w-[18px] h-[18px] lg:w-4 lg:h-4 text-[#E0A82E]"
                        aria-hidden="true"
                      />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="theme-moon"
                      initial={{ opacity: 0, rotate: 65, scale: 0.6 }}
                      animate={{ opacity: 1, rotate: 0, scale: 1 }}
                      exit={{ opacity: 0, rotate: -65, scale: 0.6 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-flex items-center justify-center"
                    >
                      <Moon
                        className="w-[18px] h-[18px] lg:w-4 lg:h-4 text-[#0B2559]"
                        aria-hidden="true"
                      />
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
              <span className="hidden xl:inline-flex items-center overflow-hidden min-w-[2.25rem] justify-center text-xs font-medium">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={darkMode ? 'label-light' : 'label-dark'}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {darkMode ? t('nav.light') : t('nav.dark')}
                  </motion.span>
                </AnimatePresence>
              </span>
            </button>

            <PWAInstallButton compact />

            <button
              type="button"
              onClick={() => handleNav('/admin')}
              onMouseEnter={preloadAdminDashboard}
              onFocus={preloadAdminDashboard}
              aria-label={t('nav.admin')}
              title={t('nav.admin')}
              className={`hidden sm:inline-flex items-center gap-1.5 h-10 px-2.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8921F] ${
                route === '/admin'
                  ? 'bg-slate-100 dark:bg-slate-800 text-[#0B2559] dark:text-[#E0A82E]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>{t('nav.admin')}</span>
            </button>

            <button
              type="button"
              onClick={() => openBookingModal()}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8921F]"
            >
              {siteConfig.headerCtaLabel || t('nav.bookConsultation')}
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation-drawer"
              className="lg:hidden w-10 h-10 inline-flex items-center justify-center rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all"
            >
              {mobileOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Native Bottom-Sheet App Menu */}
      {mobileOpen && (
        <div
          id="mobile-navigation-drawer"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-menu-title"
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-slate-950/60 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        >
          <div
            ref={mobileDialogRef}
            tabIndex={-1}
            className="w-full max-h-[85dvh] bg-white dark:bg-[#0B1528] rounded-t-3xl border-t border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drag handle + header */}
            <div className="pt-2.5 pb-3 px-4 border-b border-slate-200 dark:border-slate-800">
              <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-slate-600 mx-auto mb-3" />
              <div className="flex items-center justify-between">
                <div>
                  <div
                    id="mobile-menu-title"
                    className="text-sm font-semibold text-[#0B2559] dark:text-white"
                  >
                    {siteConfig.brandName}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {siteConfig.poweredBy}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="w-10 h-10 inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-300 bg-slate-100 dark:bg-slate-800"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto px-4 py-4 space-y-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              <div className="space-y-1.5">
                <div className="px-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {t('nav.fourVerticals')}
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0F1B33] divide-y divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
                  {VERTICAL_LIST.map((v) => {
                    const target = `/services/${v.slug}` as RoutePath;
                    const active = route === target;
                    const vCopy = getVerticalCopy(v.slug);
                    return (
                      <button
                        key={v.slug}
                        type="button"
                        aria-current={active ? 'page' : undefined}
                        onClick={() => handleNav(target)}
                        className={`w-full min-h-[50px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-slate-100 dark:active:bg-slate-800 transition-colors ${
                          active
                            ? 'bg-white dark:bg-slate-800/80 text-[#0B2559] dark:text-[#E0A82E]'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">
                            {v.indexLabel}. {vCopy.shortTitle}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {vCopy.tagline}
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-current={route === '/services/digital-india' ? 'page' : undefined}
                    onClick={() => handleNav('/services/digital-india')}
                    className={`w-full min-h-[50px] px-4 py-3 flex items-center justify-between gap-3 text-left active:bg-slate-100 dark:active:bg-slate-800 transition-colors ${
                      route === '/services/digital-india'
                        ? 'bg-white dark:bg-slate-800/80 text-[#0B2559] dark:text-[#E0A82E]'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">
                        05. Digital India
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        Classroom, Studio, Bulk PC Lab &amp; 3D Panel Setup
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="px-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {t('nav.companyGovernance')}
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0F1B33] divide-y divide-slate-200/80 dark:divide-slate-800 overflow-hidden">
                  {(
                    [
                      { label: t('nav.mobilePackages'), to: '/packages' },
                      { label: t('nav.mobileShop'), to: '/shop' },
                      { label: t('nav.mobileServices'), to: '/services' },
                      { label: t('nav.mobileAbout'), to: '/about' },
                      { label: t('nav.mobileBlog'), to: '/blog' },
                      { label: t('nav.mobileContact'), to: '/contact' },
                      { label: t('nav.mobileAdmin'), to: '/admin' },
                    ] as { label: string; to: RoutePath }[]
                  ).map((item) => (
                    <button
                      key={item.to}
                      type="button"
                      aria-current={route === item.to ? 'page' : undefined}
                      onClick={() => handleNav(item.to)}
                      className={`w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-left text-sm font-medium active:bg-slate-100 dark:active:bg-slate-800 transition-colors ${
                        route === item.to
                          ? 'bg-white dark:bg-slate-800/80 text-[#0B2559] dark:text-[#E0A82E] font-semibold'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <PWAInstallButton />
                <button
                  type="button"
                  onClick={(e) => toggleDarkMode(e.currentTarget)}
                  aria-pressed={darkMode}
                  className="w-full min-h-[48px] px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0F1B33] flex items-center justify-between gap-3 text-left text-sm font-medium text-slate-800 dark:text-slate-200 active:bg-slate-100 dark:active:bg-slate-800 transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span className="relative w-4 h-4 inline-flex items-center justify-center">
                      <AnimatePresence mode="wait" initial={false}>
                        {darkMode ? (
                          <motion.span
                            key="mobile-theme-sun"
                            initial={{ opacity: 0, rotate: -65, scale: 0.6 }}
                            animate={{ opacity: 1, rotate: 0, scale: 1 }}
                            exit={{ opacity: 0, rotate: 65, scale: 0.6 }}
                            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                            className="inline-flex items-center justify-center"
                          >
                            <Sun className="w-4 h-4 text-[#E0A82E]" aria-hidden="true" />
                          </motion.span>
                        ) : (
                          <motion.span
                            key="mobile-theme-moon"
                            initial={{ opacity: 0, rotate: 65, scale: 0.6 }}
                            animate={{ opacity: 1, rotate: 0, scale: 1 }}
                            exit={{ opacity: 0, rotate: -65, scale: 0.6 }}
                            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                            className="inline-flex items-center justify-center"
                          >
                            <Moon className="w-4 h-4 text-[#0B2559]" aria-hidden="true" />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </span>
                    <span>{darkMode ? t('nav.switchToLight') : t('nav.switchToDark')}</span>
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {darkMode ? t('nav.darkActive') : t('nav.lightActive')}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openBookingModal();
                }}
                className="w-full h-12 px-4 rounded-xl bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-sm font-semibold active:scale-[0.99] transition-transform"
              >
                {siteConfig.headerCtaLabel || t('nav.bookConsultation')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
