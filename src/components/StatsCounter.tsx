import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useAdvisory } from '../context/AdvisoryContext';
import { ProjectOutcomesChartLazy } from '../utils/lazyChunks';
import {
  buildHomepageStats,
  formatStatValue,
  interpolateStatValue,
  type StatKpiItem,
} from '../utils/statsCounter';
import {
  ProjectOutcomesChartSkeleton,
  StatsCounterLedgerSkeleton,
} from './HomeSkeletons';
import {
  FadeInUp,
  SectionHeaderReveal,
  getStaggerDelay,
} from './MotionPrimitives';

const ProjectOutcomesChart = ProjectOutcomesChartLazy.Component;

interface StatsCounterProps {
  /** Optional custom KPI items; defaults to live homepage advisory KPIs. */
  items?: StatKpiItem[];
  /** Animation duration in milliseconds per counter. */
  durationMs?: number;
}

interface AnimatedStatCellProps {
  item: StatKpiItem;
  startAnimation: boolean;
  reducedMotion: boolean;
  delayMs: number;
  durationMs: number;
}

function AnimatedStatCell({
  item,
  startAnimation,
  reducedMotion,
  delayMs,
  durationMs,
}: AnimatedStatCellProps) {
  const [displayValue, setDisplayValue] = useState<number>(() =>
    reducedMotion ? item.value : 0
  );

  useEffect(() => {
    if (reducedMotion) {
      setDisplayValue(item.value);
      return;
    }
    if (!startAnimation) return;

    let rafId = 0;
    let startTimestamp: number | null = null;
    const safeDuration = Math.max(250, durationMs);

    const step = (timestamp: number) => {
      if (startTimestamp === null) {
        startTimestamp = timestamp + delayMs;
      }
      const elapsed = timestamp - startTimestamp;
      if (elapsed < 0) {
        rafId = window.requestAnimationFrame(step);
        return;
      }

      const progress = Math.min(1, elapsed / safeDuration);
      setDisplayValue(
        interpolateStatValue(item.value, progress, item.decimals ?? 0)
      );

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplayValue(item.value);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [startAnimation, reducedMotion, item.value, item.decimals, delayMs, durationMs]);

  const finalLabel = formatStatValue(item.value, {
    prefix: item.prefix,
    suffix: item.suffix,
    decimals: item.decimals,
  });

  const animatedLabel = formatStatValue(displayValue, {
    prefix: item.prefix,
    suffix: item.suffix,
    decimals: item.decimals,
  });

  return (
    <div className="p-5 sm:p-7 lg:p-8 flex flex-col justify-between gap-3">
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
          <span className="font-mono font-semibold text-[#A37010] dark:text-[#E0A82E] tabular-nums">
            {item.indexLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span>{item.timeframe}</span>
        </div>

        <div
          aria-label={`${finalLabel} ${item.label}`}
          className="text-3xl sm:text-4xl lg:text-[2.5rem] font-mono font-semibold tracking-tight leading-none text-[#0B2559] dark:text-[#E0A82E] tabular-nums"
        >
          <span aria-hidden="true">{animatedLabel}</span>
        </div>

        <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white leading-snug font-sans">
          {item.label}
        </h3>
      </div>

      <p className="text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
        {item.context}
      </p>
    </div>
  );
}

export function StatsCounter({
  items,
  durationMs = 1400,
}: StatsCounterProps) {
  const { services, servicesLoading, appointments, openBookingModal } =
    useAdvisory();
  const sectionRef = useRef<HTMLElement | null>(null);
  const isInView = useInView(sectionRef, { once: true, amount: 0.2 });
  const prefersReducedMotion = Boolean(useReducedMotion());
  const showLedgerSkeleton =
    (!items || items.length === 0) && servicesLoading && services.length === 0;

  const kpiItems = useMemo(() => {
    if (items && items.length > 0) return items;
    const activeServicesCount = services.filter((s) => s.active).length;
    const consultationsCount = appointments.filter(
      (a) => a.status !== 'cancelled'
    ).length;
    return buildHomepageStats({
      activeServicesCount,
      consultationsCount,
    });
  }, [items, services, appointments]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="stats-counter-heading"
      className="cv-auto bg-slate-50 dark:bg-[#081021]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20 space-y-6 sm:space-y-9">
        <SectionHeaderReveal className="flex flex-col md:flex-row md:items-end justify-between gap-3 sm:gap-4">
          <div className="max-w-2xl space-y-1.5 sm:space-y-2">
            <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
              Advisory Track Record · Pan-India Delivery
            </p>
            <h2
              id="stats-counter-heading"
              className="text-2xl sm:text-4xl font-semibold text-[#0B2559] dark:text-white tracking-tight text-balance"
            >
              Proven Execution Measured Across Every Mandate
            </h2>
          </div>

          <button
            type="button"
            onClick={() => openBookingModal()}
            className="self-start md:self-auto inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#0B2559] dark:text-[#E0A82E] hover:underline whitespace-nowrap shrink-0 py-1"
          >
            <span>Schedule Discovery Call</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </SectionHeaderReveal>

        {/* Hairline-divided 4-column executive KPI ledger (single-level elevation) */}
        {showLedgerSkeleton ? (
          <StatsCounterLedgerSkeleton />
        ) : (
          <FadeInUp
            distance={18}
            initialScale={0.99}
            className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              {kpiItems.map((item, idx) => {
                const cellBorderClasses = [
                  'border-slate-200 dark:border-slate-800',
                  idx > 0 ? 'border-t' : '',
                  idx === 1 ? 'sm:border-t-0 sm:border-l' : '',
                  idx === 2 ? 'sm:border-t lg:border-t-0 lg:border-l' : '',
                  idx === 3 ? 'sm:border-t sm:border-l lg:border-t-0' : '',
                ]
                  .filter(Boolean)
                  .join(' ');

                return (
                  <FadeInUp
                    key={item.id}
                    distance={14}
                    delay={getStaggerDelay(idx, 0.07)}
                    className={cellBorderClasses}
                  >
                    <AnimatedStatCell
                      item={item}
                      startAnimation={isInView}
                      reducedMotion={prefersReducedMotion}
                      delayMs={idx * 90}
                      durationMs={durationMs}
                    />
                  </FadeInUp>
                );
              })}
            </div>
          </FadeInUp>
        )}

        {/* Dynamic D3 Project Outcomes Pie Chart Breakdown (lazy-loaded with layout-matched skeleton) */}
        <FadeInUp distance={20} initialScale={0.99} delay={0.08}>
          <Suspense fallback={<ProjectOutcomesChartSkeleton />}>
            <ProjectOutcomesChart />
          </Suspense>
        </FadeInUp>
      </div>
    </section>
  );
}
