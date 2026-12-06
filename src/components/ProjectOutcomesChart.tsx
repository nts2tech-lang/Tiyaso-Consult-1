import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { useInView, useReducedMotion } from 'framer-motion';
import { useAdvisory } from '../context/AdvisoryContext';
import { focusChildBySelector, resolveRovingIndex } from '../utils/a11y';
import {
  buildProjectOutcomeBreakdown,
  OUTCOME_FILTER_OPTIONS,
  type OutcomeVerticalFilter,
  type ProjectOutcomeItem,
  type ProjectOutcomeKey,
} from '../utils/projectOutcomes';

const CHART_SIZE = 320;
const CENTER = CHART_SIZE / 2;
const INNER_RADIUS = 84;
const OUTER_RADIUS = 128;
const LABEL_RADIUS = (INNER_RADIUS + OUTER_RADIUS) / 2;

export function ProjectOutcomesChart() {
  const { appointments, darkMode } = useAdvisory();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const filterTablistRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const prevAnglesRef = useRef<
    Map<ProjectOutcomeKey, { startAngle: number; endAngle: number }>
  >(new Map());

  const isInView = useInView(containerRef, { once: true, amount: 0.2 });
  const prefersReducedMotion = Boolean(useReducedMotion());

  const [verticalFilter, setVerticalFilter] =
    useState<OutcomeVerticalFilter>('all');
  const [selectedKey, setSelectedKey] = useState<ProjectOutcomeKey | null>(null);
  const [hoveredKey, setHoveredKey] = useState<ProjectOutcomeKey | null>(null);

  const dataset = useMemo(
    () =>
      buildProjectOutcomeBreakdown({
        filter: verticalFilter,
        appointments,
      }),
    [verticalFilter, appointments]
  );

  const activeKey = hoveredKey ?? selectedKey;
  const activeItem = useMemo(
    () => dataset.items.find((item) => item.key === activeKey) ?? null,
    [dataset.items, activeKey]
  );

  // Main D3 pie/donut render + smooth arc tween transitions on enter or filter change
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const svg = d3.select(svgEl);
    let rootGroup = svg.select<SVGGElement>('g.outcomes-root');
    if (rootGroup.empty()) {
      rootGroup = svg
        .append('g')
        .attr('class', 'outcomes-root')
        .attr('transform', `translate(${CENTER}, ${CENTER})`);
    }

    const pieGenerator = d3
      .pie<ProjectOutcomeItem>()
      .sort(null)
      .value((d) => d.count)
      .padAngle(0.024);

    const arcs = pieGenerator(dataset.items);

    const baseArc = d3
      .arc<d3.PieArcDatum<ProjectOutcomeItem>>()
      .innerRadius(INNER_RADIUS)
      .outerRadius(OUTER_RADIUS)
      .cornerRadius(5);

    const labelArc = d3
      .arc<d3.PieArcDatum<ProjectOutcomeItem>>()
      .innerRadius(LABEL_RADIUS)
      .outerRadius(LABEL_RADIUS);

    const strokeColor = darkMode ? '#0F1B33' : '#FFFFFF';
    const sliceColor = (item: ProjectOutcomeItem) =>
      darkMode ? item.darkColor : item.lightColor;

    // Subtle background ring track before animation sweeps in
    let track = rootGroup.select<SVGPathElement>('path.outcomes-track');
    if (track.empty()) {
      const trackArc = d3
        .arc<unknown>()
        .innerRadius(INNER_RADIUS)
        .outerRadius(OUTER_RADIUS)
        .startAngle(0)
        .endAngle(Math.PI * 2);
      track = rootGroup
        .append('path')
        .attr('class', 'outcomes-track')
        .attr('d', trackArc({}) ?? '');
    }
    track.attr('fill', darkMode ? '#162544' : '#F1F5F9');

    const paths = rootGroup
      .selectAll<SVGPathElement, d3.PieArcDatum<ProjectOutcomeItem>>(
        'path.outcome-slice'
      )
      .data(arcs, (d) => d.data.key);

    const mergedPaths = paths
      .join(
        (enter) =>
          enter
            .append('path')
            .attr('class', 'outcome-slice')
            .attr('role', 'button')
            .attr('tabindex', 0)
            .style('cursor', 'pointer')
            .style('outline', 'none'),
        (update) => update,
        (exit) => exit.remove()
      )
      .attr('stroke', strokeColor)
      .attr('stroke-width', 2)
      .attr('fill', (d) => sliceColor(d.data))
      .attr(
        'aria-label',
        (d) =>
          `${d.data.label}: ${d.data.count.toLocaleString('en-IN')} mandates (${d.data.percentage.toFixed(1)}%)`
      )
      .on('mouseenter', (_event, d) => {
        setHoveredKey(d.data.key);
      })
      .on('mouseleave', () => {
        setHoveredKey(null);
      })
      .on('focus', (_event, d) => {
        setHoveredKey(d.data.key);
      })
      .on('blur', () => {
        setHoveredKey(null);
      })
      .on('click', (_event, d) => {
        setSelectedKey((prev) => (prev === d.data.key ? null : d.data.key));
      })
      .on('keydown', (event: KeyboardEvent, d) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          setSelectedKey((prev) => (prev === d.data.key ? null : d.data.key));
        }
      });

    let rafId: number | null = null;
    let labelTimerId: number | null = null;

    if (!isInView && !prefersReducedMotion) {
      mergedPaths.attr('d', (d) =>
        baseArc({ ...d, startAngle: 0, endAngle: 0 }) ?? ''
      );
    } else if (prefersReducedMotion) {
      mergedPaths.attr('d', (d) => {
        prevAnglesRef.current.set(d.data.key, {
          startAngle: d.startAngle,
          endAngle: d.endAngle,
        });
        return baseArc(d) ?? '';
      });
    } else {
      const hasPrev = prevAnglesRef.current.size > 0;
      const duration = hasPrev ? 520 : 760;

      const tweens = new Map<
        ProjectOutcomeKey,
        {
          start: (t: number) => number;
          end: (t: number) => number;
        }
      >();
      for (const d of arcs) {
        const prev = prevAnglesRef.current.get(d.data.key) ?? {
          startAngle: 0,
          endAngle: 0,
        };
        tweens.set(d.data.key, {
          start: d3.interpolateNumber(prev.startAngle, d.startAngle),
          end: d3.interpolateNumber(prev.endAngle, d.endAngle),
        });
      }

      const startTime = performance.now();
      const step = (now: number) => {
        const rawProgress = Math.min(1, (now - startTime) / duration);
        const eased = d3.easeCubicOut(rawProgress);

        mergedPaths.attr('d', (d) => {
          const tween = tweens.get(d.data.key);
          const nextStart = tween ? tween.start(eased) : d.startAngle;
          const nextEnd = tween ? tween.end(eased) : d.endAngle;
          prevAnglesRef.current.set(d.data.key, {
            startAngle: nextStart,
            endAngle: nextEnd,
          });
          return (
            baseArc({
              ...d,
              startAngle: nextStart,
              endAngle: nextEnd,
            }) ?? ''
          );
        });

        if (rawProgress < 1) {
          rafId = window.requestAnimationFrame(step);
        } else {
          rafId = null;
        }
      };

      rafId = window.requestAnimationFrame(step);
    }

    // Percentage labels inside sufficiently wide arcs
    const labels = rootGroup
      .selectAll<SVGTextElement, d3.PieArcDatum<ProjectOutcomeItem>>(
        'text.outcome-label'
      )
      .data(arcs, (d) => d.data.key);

    const mergedLabels = labels
      .join(
        (enter) =>
          enter
            .append('text')
            .attr('class', 'outcome-label')
            .attr('text-anchor', 'middle')
            .attr('dominant-baseline', 'central')
            .style('pointer-events', 'none')
            .style('font-family', 'ui-monospace, SFMono-Regular, Menlo, monospace')
            .style('font-size', '11px')
            .style('font-weight', '600')
            .style('font-variant-numeric', 'tabular-nums')
            .style('transition', 'opacity 300ms ease'),
        (update) => update,
        (exit) => exit.remove()
      )
      .attr('fill', (d) =>
        darkMode && d.data.key === 'in-progress' ? '#061229' : '#FFFFFF'
      )
      .text((d) =>
        d.endAngle - d.startAngle >= 0.34
          ? `${Math.round(d.data.percentage)}%`
          : ''
      );

    if (!isInView && !prefersReducedMotion) {
      mergedLabels.style('opacity', '0');
    } else if (prefersReducedMotion) {
      mergedLabels
        .attr('transform', (d) => `translate(${labelArc.centroid(d)})`)
        .style('opacity', '1');
    } else {
      mergedLabels
        .attr('transform', (d) => `translate(${labelArc.centroid(d)})`)
        .style('opacity', '0');
      labelTimerId = window.setTimeout(() => {
        mergedLabels.style('opacity', '1');
      }, 220);
    }

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (labelTimerId !== null) window.clearTimeout(labelTimerId);
    };
  }, [dataset, darkMode, isInView, prefersReducedMotion]);

  // Lightweight GPU-composited hover/selection emphasis (never relies on d3-transition prototype patching)
  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl || (!isInView && !prefersReducedMotion)) return;

    const svg = d3.select(svgEl);
    const paths = svg.selectAll<
      SVGPathElement,
      d3.PieArcDatum<ProjectOutcomeItem>
    >('path.outcome-slice');

    const transitionCss = prefersReducedMotion
      ? 'none'
      : 'transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease';

    paths
      .style('transition', transitionCss)
      .style('transform-origin', '0px 0px')
      .style('transform', (d) =>
        activeKey === d.data.key ? 'scale(1.05)' : 'scale(1)'
      )
      .style('opacity', (d) =>
        activeKey && activeKey !== d.data.key ? '0.52' : '1'
      );
  }, [activeKey, isInView, prefersReducedMotion]);

  return (
    <div
      ref={containerRef}
      className="bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
    >
      {/* Header & Interactive Vertical Filter */}
      <div className="p-5 sm:p-7 lg:px-8 border-b border-slate-200 dark:border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#A37010] dark:text-[#E0A82E]">
            Project Outcomes Breakdown · Portfolio Status
          </p>
          <h3 className="text-lg sm:text-xl font-semibold text-[#0B2559] dark:text-white tracking-tight">
            Completed, In Progress &amp; Scaling Mandates
          </h3>
        </div>

        <div
          ref={filterTablistRef}
          role="tablist"
          aria-label="Filter project outcomes by advisory vertical"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar p-1 rounded-xl bg-slate-100 dark:bg-[#081021] border border-slate-200 dark:border-slate-800 w-full lg:w-auto"
        >
          {OUTCOME_FILTER_OPTIONS.map((opt, idx) => {
            const selected = opt.key === verticalFilter;
            return (
              <button
                key={opt.key}
                id={`outcomes-tab-${opt.key}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="outcomes-tabpanel"
                tabIndex={selected ? 0 : -1}
                onClick={() => {
                  setVerticalFilter(opt.key);
                  setSelectedKey(null);
                }}
                onKeyDown={(e) => {
                  const result = resolveRovingIndex({
                    key: e.key,
                    currentIndex: idx,
                    count: OUTCOME_FILTER_OPTIONS.length,
                    orientation: 'horizontal',
                  });
                  if (!result.handled) return;
                  e.preventDefault();
                  const nextOpt = OUTCOME_FILTER_OPTIONS[result.nextIndex];
                  if (nextOpt) {
                    setVerticalFilter(nextOpt.key);
                    setSelectedKey(null);
                    focusChildBySelector(
                      filterTablistRef.current,
                      '[role="tab"]',
                      result.nextIndex
                    );
                  }
                }}
                className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selected
                    ? 'bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0B2559] dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Chart + Breakdown Ledger */}
      <div
        id="outcomes-tabpanel"
        role="tabpanel"
        aria-labelledby={`outcomes-tab-${verticalFilter}`}
        className="p-5 sm:p-7 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center"
      >
        {/* Left: Dynamic D3 Pie / Donut Visualization */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center">
          <div className="relative w-full max-w-[270px] sm:max-w-[300px] aspect-square flex items-center justify-center">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${CHART_SIZE} ${CHART_SIZE}`}
              role="img"
              aria-label={`Project outcomes pie chart for ${dataset.filterLabel}: ${dataset.items
                .map(
                  (i) =>
                    `${i.label} ${i.count} (${i.percentage.toFixed(1)}%)`
                )
                .join(', ')}`}
              className="w-full h-full overflow-visible"
            />

            {/* Crisp HTML Center Readout */}
            <div
              aria-live="polite"
              className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-8"
            >
              {activeItem ? (
                <>
                  <span className="text-[11px] font-semibold text-[#A37010] dark:text-[#E0A82E] tracking-tight">
                    {activeItem.label}
                  </span>
                  <span className="text-2xl sm:text-3xl font-mono font-semibold text-[#0B2559] dark:text-white tabular-nums mt-0.5 leading-none">
                    {activeItem.percentage.toFixed(1)}%
                  </span>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums mt-1.5">
                    {activeItem.count.toLocaleString('en-IN')} mandates
                  </span>
                </>
              ) : (
                <>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[130px]">
                    {dataset.filterLabel}
                  </span>
                  <span className="text-2xl sm:text-3xl font-mono font-semibold text-[#0B2559] dark:text-white tabular-nums mt-0.5 leading-none">
                    {dataset.totalMandates.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                    Tracked Mandates
                  </span>
                </>
              )}
            </div>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center mt-2">
            Hover or select any segment to inspect stage volume and share.
          </p>
        </div>

        {/* Right: Synchronized Interactive Breakdown Ledger */}
        <div className="lg:col-span-7 divide-y divide-slate-200 dark:divide-slate-800 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-4 lg:pt-0 lg:pl-8">
          {dataset.items.map((item) => {
            const isHighlighted = activeKey === item.key;
            const isDimmed = Boolean(activeKey) && !isHighlighted;
            const swatchColor = darkMode ? item.darkColor : item.lightColor;

            return (
              <button
                key={item.key}
                type="button"
                aria-pressed={selectedKey === item.key}
                onMouseEnter={() => setHoveredKey(item.key)}
                onMouseLeave={() => setHoveredKey(null)}
                onFocus={() => setHoveredKey(item.key)}
                onBlur={() => setHoveredKey(null)}
                onClick={() =>
                  setSelectedKey((prev) =>
                    prev === item.key ? null : item.key
                  )
                }
                className={`w-full text-left py-4 first:pt-1 last:pb-1 transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8921F] rounded-lg ${
                  isDimmed ? 'opacity-55' : 'opacity-100'
                }`}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="w-3 h-3 rounded-xs shrink-0"
                      style={{ backgroundColor: swatchColor }}
                    />
                    <span className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
                      {item.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className="hidden sm:inline text-slate-400 dark:text-slate-600 text-xs"
                    >
                      ·
                    </span>
                    <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 truncate">
                      {item.milestoneNote}
                    </span>
                  </div>

                  <div className="flex items-baseline gap-2.5 shrink-0 font-mono tabular-nums">
                    <span className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                      {item.count.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-[#0B2559] dark:text-[#E0A82E] w-12 text-right">
                      {item.percentage.toFixed(1)}%
                    </span>
                  </div>
                </div>

                {/* Proportional Bar */}
                <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500 ease-out"
                    style={{
                      width: `${Math.min(100, Math.max(0, item.percentage))}%`,
                      backgroundColor: swatchColor,
                    }}
                  />
                </div>

                <p className="mt-2 text-xs sm:text-[13px] text-slate-600 dark:text-slate-400 leading-relaxed">
                  {item.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
