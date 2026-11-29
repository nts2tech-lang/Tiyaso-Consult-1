import type { Appointment, VerticalSlug } from '../types/advisory';

export type ProjectOutcomeKey = 'completed' | 'in-progress' | 'scaling';
export type OutcomeVerticalFilter = 'all' | VerticalSlug;

export interface ProjectOutcomeItem {
  key: ProjectOutcomeKey;
  label: string;
  count: number;
  percentage: number;
  lightColor: string;
  darkColor: string;
  description: string;
  milestoneNote: string;
}

export interface ProjectOutcomeDataset {
  filter: OutcomeVerticalFilter;
  filterLabel: string;
  totalMandates: number;
  items: ProjectOutcomeItem[];
}

export const OUTCOME_FILTER_OPTIONS: Array<{
  key: OutcomeVerticalFilter;
  label: string;
}> = [
  { key: 'all', label: 'All Verticals' },
  { key: 'business-growth', label: 'Business Growth' },
  { key: 'play-school', label: 'Play School' },
  { key: 'election-campaign', label: 'Election Campaign' },
  { key: 'ngo-growth', label: 'NGO Growth' },
];

const OUTCOME_METADATA: Record<
  ProjectOutcomeKey,
  {
    label: string;
    lightColor: string;
    darkColor: string;
    description: string;
    milestoneNote: string;
  }
> = {
  completed: {
    label: 'Completed',
    lightColor: '#0B2559',
    darkColor: '#3B82F6',
    description:
      'Registrations approved, turnkey campuses launched, campaign cycles concluded, and CSR projects audited.',
    milestoneNote: 'Delivered & signed off',
  },
  'in-progress': {
    label: 'In Progress',
    lightColor: '#C8921F',
    darkColor: '#E0A82E',
    description:
      'Active DPR preparation, statutory 12A/80G/CSR-1 filings, site interior builds, and ongoing field sprints.',
    milestoneNote: 'Active delivery sprint',
  },
  scaling: {
    label: 'Scaling',
    lightColor: '#0F766E',
    darkColor: '#14B8A6',
    description:
      'Post-launch franchise expansion, multi-district CSR grant renewals, and ongoing governance retainers.',
    milestoneNote: 'Multi-unit growth phase',
  },
};

/**
 * Grounded vertical-level baseline counts that sum cleanly to the 850+ Clients Assisted
 * institutional track record across TiyaSo's four practice divisions.
 */
const BASELINE_OUTCOMES_BY_VERTICAL: Record<
  VerticalSlug,
  Record<ProjectOutcomeKey, number>
> = {
  'business-growth': {
    completed: 162,
    'in-progress': 44,
    scaling: 54,
  },
  'play-school': {
    completed: 124,
    'in-progress': 32,
    scaling: 39,
  },
  'election-campaign': {
    completed: 112,
    'in-progress': 26,
    scaling: 22,
  },
  'ngo-growth': {
    completed: 146,
    'in-progress': 46,
    scaling: 43,
  },
};

const OUTCOME_KEYS: ProjectOutcomeKey[] = ['completed', 'in-progress', 'scaling'];

/**
 * Converts raw non-negative outcome counts into normalized percentage slices
 * whose rounded one-decimal shares sum cleanly to 100.0% whenever total > 0.
 */
export function computeOutcomeSlices(
  counts: Record<ProjectOutcomeKey, number>
): { totalMandates: number; items: ProjectOutcomeItem[] } {
  const safeCounts: Record<ProjectOutcomeKey, number> = {
    completed: Math.max(0, Math.round(counts.completed || 0)),
    'in-progress': Math.max(0, Math.round(counts['in-progress'] || 0)),
    scaling: Math.max(0, Math.round(counts.scaling || 0)),
  };

  const totalMandates =
    safeCounts.completed + safeCounts['in-progress'] + safeCounts.scaling;

  if (totalMandates === 0) {
    return {
      totalMandates: 0,
      items: OUTCOME_KEYS.map((key) => ({
        key,
        ...OUTCOME_METADATA[key],
        count: 0,
        percentage: 0,
      })),
    };
  }

  // Largest-remainder rounding to 1 decimal place (tenths of a percent) so shares sum to 100.0%
  const rawTenths = OUTCOME_KEYS.map((key) => ({
    key,
    exact: (safeCounts[key] / totalMandates) * 1000,
  }));
  const floored = rawTenths.map((r) => ({
    key: r.key,
    tenths: Math.floor(r.exact),
    remainder: r.exact - Math.floor(r.exact),
  }));
  let remainderUnits = 1000 - floored.reduce((acc, r) => acc + r.tenths, 0);
  const byRemainder = [...floored].sort((a, b) => b.remainder - a.remainder);
  for (let i = 0; i < remainderUnits; i += 1) {
    byRemainder[i % byRemainder.length].tenths += 1;
  }
  const tenthsByKey = new Map(floored.map((f) => [f.key, f.tenths]));

  const items: ProjectOutcomeItem[] = OUTCOME_KEYS.map((key) => ({
    key,
    ...OUTCOME_METADATA[key],
    count: safeCounts[key],
    percentage: Number(((tenthsByKey.get(key) ?? 0) / 10).toFixed(1)),
  }));

  return { totalMandates, items };
}

/**
 * Builds the dynamic project outcomes dataset for a selected vertical (or all verticals),
 * incorporating live non-cancelled appointments from AdvisoryContext state.
 */
export function buildProjectOutcomeBreakdown(params: {
  filter: OutcomeVerticalFilter;
  appointments?: Pick<Appointment, 'vertical' | 'status'>[];
}): ProjectOutcomeDataset {
  const { filter, appointments = [] } = params;
  const verticals: VerticalSlug[] =
    filter === 'all'
      ? ['business-growth', 'play-school', 'election-campaign', 'ngo-growth']
      : [filter];

  const totals: Record<ProjectOutcomeKey, number> = {
    completed: 0,
    'in-progress': 0,
    scaling: 0,
  };

  for (const slug of verticals) {
    const base = BASELINE_OUTCOMES_BY_VERTICAL[slug];
    totals.completed += base.completed;
    totals['in-progress'] += base['in-progress'];
    totals.scaling += base.scaling;
  }

  // Fold in live appointment pipeline counts for the chosen vertical scope
  for (const apt of appointments) {
    if (apt.status === 'cancelled') continue;
    if (filter !== 'all' && apt.vertical !== filter) continue;
    if (apt.status === 'completed') {
      totals.completed += 1;
    } else if (apt.status === 'confirmed' || apt.status === 'pending') {
      totals['in-progress'] += 1;
    }
  }

  const { totalMandates, items } = computeOutcomeSlices(totals);
  const filterLabel =
    OUTCOME_FILTER_OPTIONS.find((opt) => opt.key === filter)?.label ??
    'All Verticals';

  return {
    filter,
    filterLabel,
    totalMandates,
    items,
  };
}
