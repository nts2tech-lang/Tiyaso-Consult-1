import { Suspense, lazy, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  CalendarCheck2,
  CreditCard,
  Download,
  FileText,
  Globe2,
  HelpCircle,
  KeyRound,
  Layers,
  LogOut,
  MessageSquareQuote,
  Palette,
  PhoneCall,
  ShieldCheck,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { AdminAuthGate } from '../components/admin/AdminAuthGate';
import { useAdvisory } from '../context/AdvisoryContext';
import { VERTICAL_LIST } from '../data/catalog';
import { focusChildBySelector, resolveRovingIndex } from '../utils/a11y';
import {
  buildMonthlyPerformanceCsv,
  triggerFileDownload,
} from '../utils/exporters';
import { getRoleLabel, hasPermission } from '../utils/rbac';

const ServicesManagerPanel = lazy(() =>
  import('../components/admin/AdminCmsPanels').then((m) => ({
    default: m.ServicesManagerPanel,
  }))
);
const FaqManagerPanel = lazy(() =>
  import('../components/admin/AdminCmsPanels').then((m) => ({
    default: m.FaqManagerPanel,
  }))
);
const BlogCmsPanel = lazy(() =>
  import('../components/admin/AdminCmsPanels').then((m) => ({
    default: m.BlogCmsPanel,
  }))
);
const ContactEditorPanel = lazy(() =>
  import('../components/admin/AdminCmsPanels').then((m) => ({
    default: m.ContactEditorPanel,
  }))
);
const BrandHeaderFooterPanel = lazy(() =>
  import('../components/admin/AdminCmsPanels').then((m) => ({
    default: m.BrandHeaderFooterPanel,
  }))
);
const AppointmentsInquiriesPanel = lazy(() =>
  import('../components/admin/AdminGovernancePanels').then((m) => ({
    default: m.AppointmentsInquiriesPanel,
  }))
);
const TeamRbacPanel = lazy(() =>
  import('../components/admin/AdminGovernancePanels').then((m) => ({
    default: m.TeamRbacPanel,
  }))
);
const SecurityAuditBackupPanel = lazy(() =>
  import('../components/admin/AdminGovernancePanels').then((m) => ({
    default: m.SecurityAuditBackupPanel,
  }))
);
const PackageManagementPanel = lazy(() =>
  import('../components/admin/PackageManagementPanel').then((m) => ({
    default: m.PackageManagementPanel,
  }))
);
const TestimonialsManagerPanel = lazy(() =>
  import('../components/admin/TestimonialsManagerPanel').then((m) => ({
    default: m.TestimonialsManagerPanel,
  }))
);
const AdminCredentialsPanel = lazy(() =>
  import('../components/admin/AdminCredentialsPanel').then((m) => ({
    default: m.AdminCredentialsPanel,
  }))
);
const SeoBacklinkHubPanel = lazy(() =>
  import('../components/admin/SeoBacklinkHubPanel').then((m) => ({
    default: m.SeoBacklinkHubPanel,
  }))
);
const ShopManagementPanel = lazy(() =>
  import('../components/admin/ShopManagementPanel').then((m) => ({
    default: m.ShopManagementPanel,
  }))
);
const PaymentGatewaysPanel = lazy(() =>
  import('../components/admin/PaymentGatewaysPanel').then((m) => ({
    default: m.PaymentGatewaysPanel,
  }))
);

type AdminTab =
  | 'analytics'
  | 'seo'
  | 'packages'
  | 'shop'
  | 'payments'
  | 'services'
  | 'faqs'
  | 'testimonials'
  | 'blog'
  | 'appointments'
  | 'contact'
  | 'branding'
  | 'rbac'
  | 'account'
  | 'security';

export function AdminDashboardPage() {
  const {
    adminSessionMode,
    firebaseUser,
    signInWithGoogleAdmin,
    mfaEnabled,
    mfaVerified,
    activeRole,
    activeActorEmail,
    signOutAdmin,
    services,
    blogPosts,
    appointments,
    inquiries,
    subscribers,
    activityLogs,
    emailNotifications,
    pageViews,
  } = useAdvisory();

  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');
  const [connectingCloudSync, setConnectingCloudSync] = useState(false);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const adminTablistRef = useRef<HTMLDivElement | null>(null);

  const verticalDemand = useMemo(() => {
    return VERTICAL_LIST.map((v) => {
      const aptCount = appointments.filter((a) => a.vertical === v.slug).length;
      const inqCount = inquiries.filter((i) => i.vertical === v.slug).length;
      const svcCount = services.filter((s) => s.vertical === v.slug && s.active).length;
      return {
        slug: v.slug,
        label: v.shortTitle,
        aptCount,
        inqCount,
        svcCount,
        totalLeads: aptCount + inqCount,
      };
    });
  }, [appointments, inquiries, services]);

  if (adminSessionMode === 'none' || (mfaEnabled && !mfaVerified)) {
    return <AdminAuthGate />;
  }

  const canExport = hasPermission(activeRole, 'export_reports');
  const maxLeads = Math.max(1, ...verticalDemand.map((d) => d.totalLeads));

  const handleExportMonthlyCsv = () => {
    const monthLabel = new Date().toLocaleDateString('en-IN', {
      month: 'short',
      year: 'numeric',
    });
    const csv = buildMonthlyPerformanceCsv({
      monthLabel,
      appointments,
      inquiries,
      subscribers,
      services,
    });
    triggerFileDownload(
      `tiyaso-monthly-performance-${new Date().toISOString().slice(0, 7)}.csv`,
      csv,
      'text/csv;charset=utf-8;'
    );
  };

  const handleExportMonthlyJson = () => {
    const payload = {
      report: 'TiyaSo Advisory Consultation — Monthly Performance Report',
      generatedAt: new Date().toISOString(),
      totals: {
        pageViews,
        activeServices: services.filter((s) => s.active).length,
        publishedBlogs: blogPosts.filter((b) => b.published).length,
        appointments: appointments.length,
        inquiries: inquiries.length,
        subscribers: subscribers.filter((s) => s.active).length,
        emailsDispatched: emailNotifications.length,
      },
      verticalBreakdown: verticalDemand,
    };
    triggerFileDownload(
      `tiyaso-monthly-performance-${new Date().toISOString().slice(0, 7)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
  };

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'analytics', label: 'Analytics & Reports', icon: BarChart3 },
    { id: 'seo', label: 'SEO, AI & Backlinks', icon: Globe2 },
    { id: 'packages', label: 'Package Management', icon: Layers },
    { id: 'shop', label: 'Digital Shop & Orders', icon: ShoppingBag },
    { id: 'payments', label: 'Payment Gateways', icon: CreditCard },
    { id: 'services', label: 'Services Manager', icon: Briefcase },
    { id: 'faqs', label: 'Vertical FAQs & SEO', icon: HelpCircle },
    { id: 'testimonials', label: 'Client Testimonials', icon: MessageSquareQuote },
    { id: 'blog', label: 'News & Blog CMS', icon: FileText },
    { id: 'appointments', label: 'Appointments & Enquiries', icon: CalendarCheck2 },
    { id: 'contact', label: 'Contact Page Editor', icon: PhoneCall },
    { id: 'branding', label: 'Logo, Header & Footer', icon: Palette },
    { id: 'rbac', label: 'Admin Access & Roles', icon: Users },
    { id: 'account', label: 'Account & Credentials', icon: KeyRound },
    { id: 'security', label: 'Audit Logs & Cloud Backup', icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#081021]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
        {/* Top Workspace Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4 pb-5 sm:pb-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
              TiyaSo Admin Governance ·{' '}
              {adminSessionMode === 'firebase'
                ? 'Firebase Cloud Sync'
                : 'Verified Admin Session'}{' '}
              · {mfaEnabled ? '2FA Verified' : 'Password Verified'}
            </div>
            <h1 className="text-xl sm:text-3xl font-semibold text-[#0B2559] dark:text-white mt-0.5">
              Executive Control Dashboard
            </h1>
          </div>

          <div className="flex flex-wrap items-center justify-between md:justify-end gap-3">
            <div className="md:text-right text-xs min-w-0">
              <div className="font-mono font-semibold text-slate-900 dark:text-white truncate">
                {activeActorEmail}
              </div>
              <div className="text-[#A37010] dark:text-[#E0A82E] font-medium">
                {getRoleLabel(activeRole)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-3.5 py-2 rounded-xl sm:rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Cloud Firestore Live Sync Warning Banner when signed in via local credentials only */}
        {(adminSessionMode !== 'firebase' || !firebaseUser?.emailVerified) && (
          <div
            role="alert"
            className="mt-4 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-xs text-amber-950 dark:text-amber-100">
              <AlertTriangle
                className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="font-semibold">
                  Cloud Firestore Live Sync Not Connected
                </p>
                <p className="text-amber-900/90 dark:text-amber-200/90">
                  You are signed in with server credentials only. Connect your verified Google Admin account so text, branding, contact, package, blog, and testimonial edits publish live to all website visitors.
                </p>
                {cloudSyncError && (
                  <p className="text-rose-700 dark:text-rose-300 font-medium pt-1">
                    {cloudSyncError}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              disabled={connectingCloudSync}
              onClick={async () => {
                setConnectingCloudSync(true);
                setCloudSyncError(null);
                try {
                  await signInWithGoogleAdmin();
                } catch (err) {
                  setCloudSyncError(
                    err instanceof Error
                      ? err.message
                      : 'Unable to connect Google Admin account.'
                  );
                } finally {
                  setConnectingCloudSync(false);
                }
              }}
              className="shrink-0 px-4 py-2 rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold hover:opacity-95 disabled:opacity-60"
            >
              {connectingCloudSync ? 'Connecting...' : 'Connect Google Admin Sync'}
            </button>
          </div>
        )}

        {/* Sidebar (Desktop) / Horizontal Scrollable Tab Strip (Mobile) + Active Panel */}
        <div className="mt-4 sm:mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
          <aside
            aria-label="Admin Dashboard Navigation"
            className="lg:col-span-3 bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-xl p-1.5 sm:p-2"
          >
            <div
              ref={adminTablistRef}
              role="tablist"
              aria-label="Admin Dashboard Sections"
              aria-orientation="vertical"
              className="flex lg:flex-col overflow-x-auto no-scrollbar gap-1"
            >
              {navItems.map((item, idx) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`admin-tab-${item.id}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-controls={`admin-panel-${item.id}`}
                    tabIndex={active ? 0 : -1}
                    onClick={() => setActiveTab(item.id)}
                    onKeyDown={(e) => {
                      const orientation =
                        e.key === 'ArrowLeft' || e.key === 'ArrowRight'
                          ? 'horizontal'
                          : 'vertical';
                      const result = resolveRovingIndex({
                        key: e.key,
                        currentIndex: idx,
                        count: navItems.length,
                        orientation,
                      });
                      if (!result.handled) return;
                      e.preventDefault();
                      const nextItem = navItems[result.nextIndex];
                      if (nextItem) {
                        setActiveTab(nextItem.id);
                        focusChildBySelector(
                          adminTablistRef.current,
                          '[role="tab"]',
                          result.nextIndex
                        );
                      }
                    }}
                    className={`shrink-0 lg:shrink lg:w-full flex items-center gap-2 sm:gap-2.5 px-3 sm:px-3.5 py-2.5 rounded-xl sm:rounded-lg text-xs font-medium transition-colors text-left whitespace-nowrap ${
                      active
                        ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] font-semibold'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="lg:truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          <section
            id={`admin-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`admin-tab-${activeTab}`}
            className="lg:col-span-9 min-w-0"
          >
            {activeTab === 'analytics' && (
              <div className="space-y-5 sm:space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg sm:text-xl font-semibold text-[#0B2559] dark:text-white font-sans leading-snug">
                      Real-Time Activity &amp; Monthly Performance Analytics
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Live operational telemetry across all four business verticals.
                    </p>
                  </div>
                  {canExport && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleExportMonthlyCsv}
                        className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-3.5 py-2 rounded-xl sm:rounded-lg bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Monthly Report CSV</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleExportMonthlyJson}
                        className="inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-0 px-3 py-2 rounded-xl sm:rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>JSON</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* KPI Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  {[
                    {
                      label: 'Active Site Sessions',
                      value: pageViews.toLocaleString('en-IN'),
                      sub: 'Real-time navigation counter',
                    },
                    {
                      label: 'Consultations Booked',
                      value: String(appointments.length),
                      sub: `${appointments.filter((a) => a.status === 'pending').length} pending confirmation`,
                    },
                    {
                      label: 'Active Services',
                      value: String(services.filter((s) => s.active).length),
                      sub: 'Across 4 business verticals',
                    },
                    {
                      label: 'Automated Emails Sent',
                      value: String(emailNotifications.length),
                      sub: `${subscribers.length} newsletter subscribers`,
                    },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="p-4 sm:p-5 rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-1"
                    >
                      <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                        {kpi.label}
                      </div>
                      <div className="text-xl sm:text-2xl font-mono font-semibold text-[#0B2559] dark:text-[#E0A82E] tabular-nums">
                        {kpi.value}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                        {kpi.sub}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Vertical Demand Bar Chart */}
                <div className="p-4 sm:p-6 rounded-2xl sm:rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-4 sm:space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Lead &amp; Consultation Demand by Vertical
                    </h3>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {appointments.length} bookings · {inquiries.length} inquiries
                    </span>
                  </div>
                  <div className="space-y-4">
                    {verticalDemand.map((row) => {
                      const pct = Math.max(
                        12,
                        Math.round((row.totalLeads / maxLeads) * 100)
                      );
                      return (
                        <div key={row.slug} className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              {row.label} ({row.svcCount} services)
                            </span>
                            <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                              {row.aptCount} bookings · {row.inqCount} inquiries
                            </span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#0B2559] dark:bg-[#E0A82E] transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Recent Audit Events */}
                <div className="p-6 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Recent Security &amp; Governance Events
                  </h3>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {activityLogs.slice(0, 5).map((log) => (
                      <div
                        key={log.id}
                        className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                      >
                        <div>
                          <span className="font-mono font-semibold text-[#0B2559] dark:text-[#E0A82E]">
                            {log.action}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {' '}
                            · {log.details}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                          {new Date(log.timestamp).toLocaleTimeString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeTab !== 'analytics' && (
              <Suspense
                fallback={
                  <div
                    role="status"
                    className="p-8 rounded-xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 space-y-4 animate-pulse"
                  >
                    <div className="h-5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
                    <div className="h-32 rounded-lg bg-slate-100 dark:bg-slate-800/60" />
                    <span className="sr-only">Loading panel...</span>
                  </div>
                }
              >
                {activeTab === 'seo' && <SeoBacklinkHubPanel />}
                {activeTab === 'packages' && <PackageManagementPanel />}
                {activeTab === 'shop' && <ShopManagementPanel />}
                {activeTab === 'payments' && <PaymentGatewaysPanel />}
                {activeTab === 'services' && <ServicesManagerPanel />}
                {activeTab === 'faqs' && <FaqManagerPanel />}
                {activeTab === 'testimonials' && <TestimonialsManagerPanel />}
                {activeTab === 'blog' && <BlogCmsPanel />}
                {activeTab === 'appointments' && <AppointmentsInquiriesPanel />}
                {activeTab === 'contact' && <ContactEditorPanel />}
                {activeTab === 'branding' && <BrandHeaderFooterPanel />}
                {activeTab === 'rbac' && <TeamRbacPanel />}
                {activeTab === 'account' && <AdminCredentialsPanel />}
                {activeTab === 'security' && <SecurityAuditBackupPanel />}
              </Suspense>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
