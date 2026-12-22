import { Suspense, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { AdminConsoleSkeleton } from './components/AdminConsoleSkeleton';
import { BreadcrumbNavigation } from './components/BreadcrumbNavigation';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FloatingWhatsAppButton } from './components/FloatingWhatsAppButton';
import { Footer } from './components/Footer';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Navbar } from './components/Navbar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PackagesPageSkeleton } from './components/PackagesPageSkeleton';
import { PerformanceLogger } from './components/PerformanceLogger';
import { ReadingProgressBar } from './components/ReadingProgressBar';
import { ScrollToTop } from './components/ScrollToTop';
import { SeoHeadManager } from './components/SeoHeadManager';
import { ServicesHubSkeleton } from './components/ServicesHubSkeleton';
import { AdvisoryProvider, useAdvisory } from './context/AdvisoryContext';
import { GtmProvider } from './context/GtmProvider';
import { LanguageProvider } from './context/LanguageContext';
import { HomePage } from './pages/HomePage';
import { VerticalLandingPage } from './pages/VerticalLandingPage';
import {
  AboutPageLazy,
  AdminDashboardLazy,
  BlogPageLazy,
  BookingModalLazy,
  ContactPageLazy,
  DigitalIndiaPageLazy,
  NotFoundPageLazy,
  PackagesPageLazy,
  PrivacyPolicyPageLazy,
  SearchModalLazy,
  ServicesHubPageLazy,
  ShopPageLazy,
  TermsConditionsPageLazy,
} from './utils/lazyChunks';
import { dismissInitialPreloader } from './utils/preloader';

const AdminDashboardPage = AdminDashboardLazy.Component;
const AboutPage = AboutPageLazy.Component;
const ServicesHubPage = ServicesHubPageLazy.Component;
const DigitalIndiaPage = DigitalIndiaPageLazy.Component;
const PackagesPage = PackagesPageLazy.Component;
const ShopPage = ShopPageLazy.Component;
const BlogPage = BlogPageLazy.Component;
const ContactPage = ContactPageLazy.Component;
const PrivacyPolicyPage = PrivacyPolicyPageLazy.Component;
const TermsConditionsPage = TermsConditionsPageLazy.Component;
const NotFoundPage = NotFoundPageLazy.Component;
const SearchModal = SearchModalLazy.Component;
const BookingModal = BookingModalLazy.Component;

function PageRouteSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-[60vh] bg-slate-50 dark:bg-[#081021]"
    >
      <div className="bg-[#061229] h-52 sm:h-64 animate-pulse" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="h-44 rounded-2xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 animate-pulse" />
        <div className="h-44 rounded-2xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 animate-pulse" />
        <div className="h-44 rounded-2xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 animate-pulse" />
      </div>
      <span className="sr-only">Loading page content...</span>
    </div>
  );
}

function AppShell() {
  const { route, activeBlogSlug, isNotFound, searchOpen, bookingOpen } =
    useAdvisory();
  const mainRef = useRef<HTMLElement>(null);
  const [routeAnnouncement, setRouteAnnouncement] = useState('');
  const isFirstRouteRef = useRef(true);

  useEffect(() => {
    return dismissInitialPreloader();
  }, []);

  useEffect(() => {
    if (isFirstRouteRef.current) {
      isFirstRouteRef.current = false;
      return;
    }
    const timer = window.setTimeout(() => {
      const heading =
        document.querySelector('main h1')?.textContent?.trim() ||
        document.title ||
        'Page updated';
      setRouteAnnouncement(`Navigated to ${heading}`);
    }, 120);
    return () => window.clearTimeout(timer);
  }, [route, activeBlogSlug, isNotFound]);

  const renderPage = () => {
    if (isNotFound) {
      return (
        <Suspense fallback={<PageRouteSkeleton />}>
          <NotFoundPage />
        </Suspense>
      );
    }
    if (activeBlogSlug) {
      return (
        <Suspense fallback={<PageRouteSkeleton />}>
          <BlogPage activeSlug={activeBlogSlug} />
        </Suspense>
      );
    }
    switch (route) {
      case '/about':
        return (
          <Suspense fallback={<PageRouteSkeleton />}>
            <AboutPage />
          </Suspense>
        );
      case '/services':
        return (
          <Suspense fallback={<ServicesHubSkeleton />}>
            <ServicesHubPage />
          </Suspense>
        );
      case '/packages':
        return (
          <Suspense fallback={<PackagesPageSkeleton />}>
            <PackagesPage />
          </Suspense>
        );
      case '/shop':
        return (
          <Suspense fallback={<PageRouteSkeleton />}>
            <ShopPage />
          </Suspense>
        );
      case '/services/business-growth':
        return <VerticalLandingPage slug="business-growth" />;
      case '/services/play-school':
        return <VerticalLandingPage slug="play-school" />;
      case '/services/election-campaign':
        return <VerticalLandingPage slug="election-campaign" />;
      case '/services/ngo-growth':
        return <VerticalLandingPage slug="ngo-growth" />;
      case '/services/digital-india':
        return (
          <Suspense fallback={<PageRouteSkeleton />}>
            <DigitalIndiaPage />
          </Suspense>
        );
      case '/blog':
        return (
          <Suspense fallback={<PageRouteSkeleton />}>
            <BlogPage />
          </Suspense>
        );
      case '/contact':
        return (
          <Suspense fallback={<PageRouteSkeleton />}>
            <ContactPage />
          </Suspense>
        );
      case '/privacy-policy':
        return (
          <Suspense fallback={<PageRouteSkeleton />}>
            <PrivacyPolicyPage />
          </Suspense>
        );
      case '/terms-and-conditions':
        return (
          <Suspense fallback={<PageRouteSkeleton />}>
            <TermsConditionsPage />
          </Suspense>
        );
      case '/admin':
        return (
          <ErrorBoundary>
            <Suspense fallback={<AdminConsoleSkeleton />}>
              <AdminDashboardPage />
            </Suspense>
          </ErrorBoundary>
        );
      case '/':
      default:
        return <HomePage />;
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#081021] text-slate-900 dark:text-slate-100">
      <a
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          mainRef.current?.focus();
          mainRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-[#0B2559] focus:text-white dark:focus:bg-[#C8921F] dark:focus:text-[#061229] focus:text-sm focus:font-semibold focus:shadow-xl"
      >
        Skip to main content
      </a>
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {routeAnnouncement}
      </div>
      <SeoHeadManager />
      <PerformanceLogger />
      <ReadingProgressBar />
      <Navbar />
      <BreadcrumbNavigation />
      <main id="main-content" ref={mainRef} tabIndex={-1} className="flex-1">
        {renderPage()}
      </main>
      <Footer />
      <OfflineIndicator />
      <ScrollToTop />
      <FloatingWhatsAppButton />
      <MobileBottomNav />
      {searchOpen && (
        <Suspense fallback={null}>
          <SearchModal />
        </Suspense>
      )}
      {bookingOpen && (
        <Suspense fallback={null}>
          <BookingModal />
        </Suspense>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <GtmProvider>
          <LanguageProvider>
            <AdvisoryProvider>
              <AppShell />
            </AdvisoryProvider>
          </LanguageProvider>
        </GtmProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
