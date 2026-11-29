export interface StatKpiItem {
  id: string;
  indexLabel: string;
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  timeframe: string;
  context: string;
}

/**
 * Smooth decelerating easing curve for animated KPI count-up.
 */
export function easeOutCubic(progress: number): number {
  const clamped = Math.min(1, Math.max(0, progress));
  return 1 - Math.pow(1 - clamped, 3);
}

/**
 * Computes an interpolated KPI value for a normalized animation progress (0..1),
 * honoring decimal precision and guaranteeing exact start/end values.
 */
export function interpolateStatValue(
  target: number,
  progress: number,
  decimals = 0
): number {
  if (!Number.isFinite(target) || target <= 0) return 0;
  if (progress <= 0) return 0;
  if (progress >= 1) return Number(target.toFixed(decimals));

  const eased = easeOutCubic(progress);
  const raw = target * eased;
  const factor = Math.pow(10, Math.max(0, decimals));
  return Math.round(raw * factor) / factor;
}

/**
 * Formats a numeric KPI value with Indian locale grouping, optional prefix/suffix,
 * and stable decimal precision for tabular numeral alignment.
 */
export function formatStatValue(
  value: number,
  options?: {
    prefix?: string;
    suffix?: string;
    decimals?: number;
    locale?: string;
  }
): string {
  const decimals = Math.max(0, options?.decimals ?? 0);
  const locale = options?.locale ?? 'en-IN';
  const safeValue = Number.isFinite(value) ? value : 0;

  const formattedNumber = new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeValue);

  return `${options?.prefix ?? ''}${formattedNumber}${options?.suffix ?? ''}`;
}

/**
 * Builds the homepage KPI dataset combining established advisory milestones
 * with live catalog and consultation counts.
 */
export function buildHomepageStats(params: {
  activeServicesCount: number;
  consultationsCount?: number;
}): StatKpiItem[] {
  const activeServices = Math.max(1, Math.round(params.activeServicesCount || 0));
  const extraConsultations = Math.max(0, Math.round(params.consultationsCount || 0));

  return [
    {
      id: 'clients-assisted',
      indexLabel: '01',
      label: 'Clients Assisted',
      value: 850,
      suffix: '+',
      decimals: 0,
      timeframe: 'Across 18+ States',
      context:
        'Enterprises, play school founders, campaign teams, and registered NGOs guided end to end.',
    },
    {
      id: 'consultations-held',
      indexLabel: '02',
      label: 'Consultations Held',
      value: 2400 + extraConsultations,
      suffix: '+',
      decimals: 0,
      timeframe: 'Strategy & DPR Desk',
      context:
        'Structured discovery calls, regulatory reviews, and implementation roadmap sessions completed.',
    },
    {
      id: 'success-rate',
      indexLabel: '03',
      label: 'Success Rate',
      value: 96.4,
      suffix: '%',
      decimals: 1,
      timeframe: 'Verified Milestones',
      context:
        'On-time statutory registrations, CSR-1/12A/80G filings, and turnkey launch deliveries.',
    },
    {
      id: 'advisory-services',
      indexLabel: '04',
      label: 'Advisory Services',
      value: activeServices,
      suffix: '+',
      decimals: 0,
      timeframe: '4 Core Verticals',
      context:
        'Live specialized consulting deliverables spanning Business, Play School, Campaign, and NGO mandates.',
    },
  ];
}
