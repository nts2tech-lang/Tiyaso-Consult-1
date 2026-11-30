import { ArrowRight, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { FadeInUp, SectionHeaderReveal } from '../components/MotionPrimitives';
import { useAdvisory } from '../context/AdvisoryContext';

const EFFECTIVE_DATE = 'November 30, 2026';

export function PrivacyPolicyPage() {
  const { navigate, siteConfig, openBookingModal } = useAdvisory();

  const sections = [
    {
      index: '01',
      title: 'Information We Collect',
      paragraphs: [
        `When you visit ${siteConfig.brandName} (tiyaso.com), submit a consultation enquiry, subscribe to our advisory newsletter, or engage Tiyaso Pvt Ltd for consulting services, we collect only the information reasonably necessary to respond to your request and deliver our advisory services.`,
        'Depending on how you interact with our website, this information may include your full name, business or organization name, email address, phone or WhatsApp number, city/state, preferred service vertical (Business Growth, Play School Setup, Election Campaign, or NGO Growth), and project details voluntarily shared in enquiry forms.',
      ],
    },
    {
      index: '02',
      title: 'How We Use Your Information',
      paragraphs: [
        'We use the information you provide strictly for legitimate business and advisory purposes, including:',
      ],
      bullets: [
        'Scheduling discovery calls, preparing custom proposals, and assigning the right vertical specialist.',
        'Coordinating project deliverables, regulatory documentation checklists, and ongoing client communications.',
        'Sending requested newsletters, compliance updates, or responses to CSR, donor, and partnership enquiries.',
        'Improving website performance, usability, and service relevance while preventing spam or unauthorized access.',
      ],
    },
    {
      index: '03',
      title: 'Confidentiality Across Advisory Mandates',
      paragraphs: [
        'We recognize that business financials, preschool location plans, constituency survey insights, NGO registration records, and CSR budgets are sensitive. Client project records and enquiry submissions are restricted to authorized personnel at Tiyaso Pvt Ltd on a strict need-to-know basis.',
        'Formal advisory engagements may additionally be governed by a mutual Non-Disclosure Agreement (NDA) or confidentiality clause inside your Engagement Letter.',
      ],
    },
    {
      index: '04',
      title: 'Data Storage, Security & Retention',
      paragraphs: [
        'Enquiry records and authorized website content are stored on reputable cloud infrastructure with role-based access controls, HTTPS/TLS transport encryption, and regular access reviews.',
        'We retain personal and enquiry data only for as long as necessary to fulfill your request, manage an active consulting engagement, or comply with applicable Indian legal, tax, and accounting obligations.',
      ],
    },
    {
      index: '05',
      title: 'Third-Party Tools & Disclosures',
      paragraphs: [
        'Tiyaso Pvt Ltd does not sell, rent, or trade your personal contact information to third-party data brokers or telemarketers.',
        'Information may be processed by trusted infrastructure providers strictly to operate our website and communication workflows (such as cloud hosting, email delivery, and form logging) or disclosed where required by Indian law, court order, or statutory regulators.',
      ],
    },
    {
      index: '06',
      title: 'Cookies & Site Preferences',
      paragraphs: [
        'Our website uses lightweight browser storage to remember functional preferences such as light/dark display mode and to ensure smooth navigation. If optional analytics tools are enabled, they are configured to measure aggregate traffic patterns rather than personally identify individual visitors.',
        'You can clear cookies or browser storage at any time through your browser settings without losing access to public advisory content.',
      ],
    },
    {
      index: '07',
      title: 'Your Privacy Rights & Consent',
      paragraphs: [
        'In alignment with India’s Digital Personal Data Protection (DPDP) Act and applicable data protection standards, you have the right to:',
      ],
      bullets: [
        'Request confirmation and a summary of personal details you have submitted to us.',
        'Request correction or updating of inaccurate or incomplete contact information.',
        'Withdraw consent for newsletter emails or request deletion of your enquiry records, subject to statutory retention obligations.',
      ],
    },
    {
      index: '08',
      title: 'Policy Updates & Grievance Contact',
      paragraphs: [
        'We may update this Privacy Policy periodically to reflect operational, legal, or regulatory updates. Any revisions will be published on this page with an updated effective date.',
        'For any privacy questions, data correction requests, or grievance redressal, please reach our office directly using the verified contact details below.',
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
            <span className="text-slate-200">Privacy Policy</span>
          </nav>

          <SectionHeaderReveal className="space-y-3">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#F0C466]">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              <span>Legal &amp; Governance · {siteConfig.poweredBy}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-semibold tracking-tight text-white leading-tight">
              Privacy Policy
            </h1>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
              How {siteConfig.brandName} ({siteConfig.poweredBy}) collects,
              protects, uses, and safeguards your personal and business enquiry
              information across tiyaso.com.
            </p>
            <p className="text-xs text-slate-400 font-mono tabular-nums pt-1">
              Last Updated: {EFFECTIVE_DATE}
            </p>
          </SectionHeaderReveal>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-6">
        <div className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
          {sections.map((section) => (
            <FadeInUp
              as="article"
              key={section.index}
              distance={14}
              className="p-6 sm:p-8 space-y-3"
            >
              <div className="flex items-baseline gap-3">
                <span className="text-xs font-mono font-semibold text-[#A37010] dark:text-[#E0A82E] tabular-nums">
                  {section.index}.
                </span>
                <h2 className="text-lg sm:text-xl font-semibold text-[#0B2559] dark:text-white tracking-tight">
                  {section.title}
                </h2>
              </div>

              <div className="space-y-3 text-sm sm:text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed pl-0 sm:pl-7">
                {section.paragraphs.map((text, idx) => (
                  <p key={idx}>{text}</p>
                ))}
                {section.bullets && (
                  <ul className="space-y-2 pt-1">
                    {section.bullets.map((bullet) => (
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
              Privacy &amp; Data Inquiries Desk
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
              href="/terms-and-conditions"
              onClick={(e) => {
                e.preventDefault();
                navigate('/terms-and-conditions');
              }}
              className="px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs sm:text-sm font-semibold text-[#0B2559] dark:text-slate-100 hover:border-[#0B2559] dark:hover:border-[#E0A82E] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Read Terms &amp; Conditions</span>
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
