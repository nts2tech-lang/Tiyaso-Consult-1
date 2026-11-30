import React from 'react';

export type TrustBadgeIconKey =
  | 'iso'
  | 'msme'
  | 'mca'
  | 'csr'
  | 'dpdp';

export interface TrustBadgeItem {
  id: string;
  label: string;
  sublabel: string;
  icon: TrustBadgeIconKey;
}

export const DEFAULT_TRUST_BADGES: TrustBadgeItem[] = [
  {
    id: 'iso-9001',
    label: 'ISO 9001:2015',
    sublabel: 'Quality Management System',
    icon: 'iso',
  },
  {
    id: 'msme-udyam',
    label: 'MSME · Udyam',
    sublabel: 'Registered Enterprise, India',
    icon: 'msme',
  },
  {
    id: 'mca-incorporated',
    label: 'MCA Incorporated',
    sublabel: 'Tiyaso Pvt Ltd Governance',
    icon: 'mca',
  },
  {
    id: 'ngo-csr-1',
    label: '12A · 80G · CSR-1',
    sublabel: 'Non-Profit Compliance Ready',
    icon: 'csr',
  },
  {
    id: 'dpdp-2023',
    label: 'DPDP Act 2023',
    sublabel: 'Client Confidentiality Aligned',
    icon: 'dpdp',
  },
];

function TrustBadgeMark({ icon }: { icon: TrustBadgeIconKey }) {
  switch (icon) {
    case 'iso':
      return (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className="w-7 h-7 shrink-0"
        >
          <circle
            cx="14"
            cy="14"
            r="11.25"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <circle
            cx="14"
            cy="14"
            r="7.75"
            stroke="currentColor"
            strokeWidth="1.1"
            strokeDasharray="2 1.75"
          />
          <path
            d="M10.5 14.25L12.85 16.6L17.75 11.7"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'msme':
      return (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className="w-7 h-7 shrink-0"
        >
          <path
            d="M5 10.5L14 5.5L23 10.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M7.5 11V19.5M11.8 11V19.5M16.2 11V19.5M20.5 11V19.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M5.5 21.5H22.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <circle cx="14" cy="8.5" r="1" fill="currentColor" />
        </svg>
      );
    case 'mca':
      return (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className="w-7 h-7 shrink-0"
        >
          <rect
            x="5.25"
            y="5.25"
            width="17.5"
            height="17.5"
            rx="3.5"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M9.5 18.5V10.5L14 14.75L18.5 10.5V18.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'csr':
      return (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className="w-7 h-7 shrink-0"
        >
          <path
            d="M14 4.75L21.75 7.75V13.8C21.75 18.45 18.45 21.75 14 23.25C9.55 21.75 6.25 18.45 6.25 13.8V7.75L14 4.75Z"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M10.25 13.75H17.75M14 10V17.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'dpdp':
      return (
        <svg
          viewBox="0 0 28 28"
          fill="none"
          aria-hidden="true"
          className="w-7 h-7 shrink-0"
        >
          <rect
            x="6.75"
            y="12.25"
            width="14.5"
            height="10.25"
            rx="2.5"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <path
            d="M10 12.25V9.75C10 7.55 11.79 5.75 14 5.75C16.21 5.75 18 7.55 18 9.75V12.25"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <circle cx="14" cy="17.1" r="1.35" fill="currentColor" />
        </svg>
      );
  }
}

export interface TrustBarProps {
  /** Optional custom list of monochrome trust credentials. */
  badges?: TrustBadgeItem[];
}

export function TrustBar({ badges = DEFAULT_TRUST_BADGES }: TrustBarProps) {
  if (badges.length === 0) return null;

  return (
    <section
      aria-label="Accreditation and Compliance Standards"
      data-testid="trust-bar"
      className="bg-slate-50/90 dark:bg-[#0B1528] border-b border-slate-200 dark:border-slate-800"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4">
        <ul
          role="list"
          className="flex overflow-x-auto no-scrollbar snap-x gap-6 sm:grid sm:grid-cols-3 lg:grid-cols-5 sm:gap-x-5 sm:gap-y-3 lg:gap-0 lg:divide-x lg:divide-slate-200/90 dark:lg:divide-slate-800 items-center"
        >
          {badges.map((badge) => (
            <li
              key={badge.id}
              className="group shrink-0 snap-start sm:shrink flex items-center gap-2.5 lg:px-5 first:lg:pl-0 last:lg:pr-0 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors duration-150"
            >
              <span className="opacity-85 group-hover:opacity-100 transition-opacity duration-150">
                <TrustBadgeMark icon={badge.icon} />
              </span>
              <div className="min-w-0">
                <div className="text-[12px] sm:text-[13px] font-semibold tracking-tight text-slate-700 dark:text-slate-200 group-hover:text-slate-950 dark:group-hover:text-white leading-tight whitespace-nowrap tabular-nums transition-colors duration-150">
                  {badge.label}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5 whitespace-nowrap truncate">
                  {badge.sublabel}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
