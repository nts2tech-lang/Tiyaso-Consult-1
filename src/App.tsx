import { Suspense } from 'react';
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
  NotFoundPageLazy,
  PackagesPageLazy,
  PrivacyPolicyPageLazy,
  SearchModalLazy,
  ServicesHubPageLazy,
  TermsConditionsPageLazy,
} from './utils/lazyChunks';

const AdminDashboardPage = AdminDashboardLazy.Component;
const AboutPage = AboutPageLazy.Component;
const ServicesHubPage = ServicesHubPageLazy.Component;
const PackagesPage = PackagesPageLazy.Component;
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
      case '/services/business-growth':
        return <VerticalLandingPage slug="business-growth" />;
      case '/services/play-school':
        return <VerticalLandingPage slug="play-school" />;
      case '/services/election-campaign':
        return <VerticalLandingPage slug="election-campaign" />;
      case '/services/ngo-growth':
        return <VerticalLandingPage slug="ngo-growth" />;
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
      <SeoHeadManager />
      <PerformanceLogger />
      <ReadingProgressBar />
      <Navbar />
      <BreadcrumbNavigation />
      <main className="flex-1">{renderPage()}</main>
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
