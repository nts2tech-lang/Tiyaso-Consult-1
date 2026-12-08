import { ArrowRight, FileText, Mail, MapPin, Phone } from 'lucide-react';
import { FadeInUp, SectionHeaderReveal } from '../components/MotionPrimitives';
import { useAdvisory } from '../context/AdvisoryContext';

const EFFECTIVE_DATE = 'November 30, 2026';

export function TermsConditionsPage() {
  const { navigate, siteConfig, openBookingModal } = useAdvisory();

  const clauses = [
    {
      index: '01',
      title: 'Acceptance of Terms',
      paragraphs: [
        `By accessing or using tiyaso.com, booking an advisory consultation, or engaging ${siteConfig.brandName} (operated by Tiyaso Pvt Ltd), you agree to be bound by these Terms & Conditions and our Privacy Policy.`,
        'If you are using this website or requesting consulting services on behalf of a company, school, trust, society, Section 8 organization, or public campaign committee, you confirm that you are authorized to accept these terms on behalf of that entity.',
      ],
    },
    {
      index: '02',
      title: 'Scope of Advisory Services',
      paragraphs: [
        'Tiyaso Pvt Ltd provides multi-vertical management, institutional setup, compliance documentation, and strategic consulting across four core verticals: Business Growth & Development, Play School Setup & Development, Election Campaign & Political Consulting, and NGO Growth, CSR & Grant Advisory.',
        'Content published on this website—including service listings, package tiers, guides, and case summaries—is provided for general informational purposes. Exact deliverables, timelines, milestones, and commercial obligations for any client mandate are governed exclusively by a mutually executed Engagement Letter, Service Agreement, or Memorandum of Understanding (MoU).',
      ],
    },
    {
      index: '03',
      title: 'Consultations, Proposals & Fees',
      paragraphs: [
        'Because each mandate varies by geography, entity structure, regulatory requirements, and scale, consulting fees are finalized after a discovery consultation and shared in a written commercial proposal.',
        'Statutory government filing fees, stamp duties, vendor procurement costs, third-party licensing charges, and applicable GST are billed or paid separately as specified in the approved proposal unless explicitly stated as inclusive.',
      ],
    },
    {
      index: '04',
      title: 'Client Responsibilities & Accuracy of Records',
      paragraphs: [
        'Successful advisory execution depends on timely cooperation and accurate documentation from the client. Clients are responsible for:',
      ],
      bullets: [
        'Providing genuine, complete, and legally valid identity, financial, property, or organizational records required for registrations, project reports, DPRs, or statutory filings.',
        'Reviewing and approving draft submissions, curriculum frameworks, brand assets, or campaign communication materials prior to publication or filing.',
        'Complying with all applicable central, state, municipal, and statutory regulations governing their enterprise, school, NGO, or public outreach activities.',
      ],
    },
    {
      index: '05',
      title: 'Regulatory, Funding & Statutory Disclaimers',
      paragraphs: [
        'While TiyaSo Advisory Consultation applies structured due diligence and documentation best practices across every engagement, final decisions on government registrations, bank or investor financing, corporate CSR grant disbursements, school recognition, and electoral outcomes rest solely with the respective statutory authorities, lenders, corporate boards, or voters.',
        'All election campaign and public affairs advisory services are conducted strictly in compliance with applicable laws and the Election Commission of India (ECI) Model Code of Conduct.',
      ],
    },
    {
      index: '06',
      title: 'Intellectual Property Rights',
      paragraphs: [
        'All original website text, layouts, trademarks, logos, templates, and advisory methodologies published on tiyaso.com are the intellectual property of Tiyaso Pvt Ltd unless otherwise credited. Unauthorized copying, scraping, or commercial redistribution is prohibited.',
        'Upon receipt of full agreed fees under a signed engagement, clients receive the agreed usage rights to the bespoke deliverables prepared specifically for their organization.',
      ],
    },
    {
      index: '07',
      title: 'Confidentiality',
      paragraphs: [
        'Both Tiyaso Pvt Ltd and the client agree to treat proprietary business plans, financial projections, internal operational SOPs, donor lists, and non-public correspondence exchanged during consultations or engagements as confidential, except where disclosure is required by law or authorized in writing.',
      ],
    },
    {
      index: '08',
      title: 'Limitation of Liability',
      paragraphs: [
        'To the maximum extent permitted by applicable Indian law, Tiyaso Pvt Ltd shall not be liable for any indirect, incidental, special, or consequential losses—including loss of profits, business interruption, regulatory delays, or third-party platform outages—arising from the use of this website or reliance on general informational articles.',
        'Any liability arising from a paid consulting engagement shall be strictly limited to the terms and fee cap stipulated in the corresponding signed Engagement Letter.',
      ],
    },
    {
      index: '09',
      title: 'Governing Law, Jurisdiction & Revisions',
      paragraphs: [
        `These Terms & Conditions are governed by and construed in accordance with the laws of India. Any disputes arising in connection with this website or these terms shall be subject to the exclusive jurisdiction of the competent courts having jurisdiction over our registered corporate office (${siteConfig.officeAddress}).`,
        'Tiyaso Pvt Ltd reserves the right to revise these Terms & Conditions at any time. Continued use of tiyaso.com following updates constitutes acceptance of the revised terms.',
      ],
    },
  ];

  return (
    <div className="bg-slate-50 dark:bg-[#081021]">
      {/* Hero Banner */}
      <section className="bg-[#061229] text-white border-b border-slate-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-4">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-2 text-xs text-slate-400"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigate('/');
              }}
              className="hover:text-[#E0A82E] transition-colors"
            >
              Home
            </a>
            <span aria-hidden="true">/</span>
            <span className="text-slate-200">Terms &amp; Conditions</span>
          </nav>

          <SectionHeaderReveal className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F0C466]">
              <FileText className="w-4 h-4" aria-hidden="true" />
              <span>Legal &amp; Engagement Terms · {siteConfig.poweredBy}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-tight text-white leading-tight">
              Terms &amp; Conditions
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              Terms governing the use of tiyaso.com, consultation bookings,
              advisory proposals, and consulting engagements delivered by{' '}
              {siteConfig.brandName} ({siteConfig.poweredBy}).
            </p>
            <p className="text-xs text-slate-400 font-mono tabular-nums pt-1">
              Effective Date: {EFFECTIVE_DATE}
            </p>
          </SectionHeaderReveal>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-6">
        <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
          {clauses.map((clause) => (
            <FadeInUp
              as="article"
              key={clause.index}
              distance={14}
              className="p-6 sm:p-8 space-y-3"
            >
              <div className="flex items-baseline gap-3">
                <span className="text-xs font-mono font-semibold text-[#A37010] dark:text-[#E0A82E] tabular-nums">
                  {clause.index}.
                </span>
                <h2 className="text-lg sm:text-xl font-semibold text-[#0B2559] dark:text-white tracking-tight">
                  {clause.title}
                </h2>
              </div>

              <div className="space-y-3 text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed pl-0 sm:pl-7">
                {clause.paragraphs.map((text, idx) => (
                  <p key={idx}>{text}</p>
                ))}
                {clause.bullets && (
                  <ul className="space-y-2 pt-1">
                    {clause.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2.5">
                        <span
                          className="text-[#C8921F] font-bold shrink-0"
                          aria-hidden="true"
                        >
                          —
                        </span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </FadeInUp>
          ))}
        </div>

        {/* Contact & Related Legal Card */}
        <FadeInUp className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3">
            <h2 className="text-lg font-semibold text-[#0B2559] dark:text-white">
              Corporate &amp; Legal Office
            </h2>
            <div className="space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#C8921F] shrink-0 mt-0.5" />
                <span>{siteConfig.officeAddress}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#C8921F] shrink-0" />
                <a
                  href={`mailto:${siteConfig.contactEmail}`}
                  className="hover:text-[#0B2559] dark:hover:text-[#E0A82E] hover:underline"
                >
                  {siteConfig.contactEmail}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#C8921F] shrink-0" />
                <a
                  href={`tel:${siteConfig.contactPhone.replace(/[^+\d]/g, '')}`}
                  className="tabular-nums hover:text-[#0B2559] dark:hover:text-[#E0A82E] hover:underline"
                >
                  {siteConfig.contactPhone}
                </a>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="/privacy-policy"
              onClick={(e) => {
                e.preventDefault();
                navigate('/privacy-policy');
              }}
              className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold text-[#0B2559] dark:text-slate-100 hover:border-[#0B2559] dark:hover:border-[#E0A82E] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Read Privacy Policy</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => openBookingModal()}
              className="px-5 py-2.5 rounded-lg bg-[#0B2559] hover:bg-[#123375] dark:bg-[#C8921F] dark:hover:bg-[#E0A82E] text-white dark:text-[#061229] text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
            >
              Book Consultation
            </button>
          </div>
        </FadeInUp>
      </section>
    </div>
  );
}
