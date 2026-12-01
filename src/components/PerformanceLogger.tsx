import { useEffect } from 'react';
import { useGtm } from '../context/GtmProvider';
import { startWebVitalsLogger } from '../utils/webVitals';

/**
 * Headless automated browser performance logger.
 * Records Core Web Vitals (LCP and FID) via native PerformanceObservers
 * and forwards each timing cleanly to the GTM dataLayer on public pages.
 */
export function PerformanceLogger() {
  const { trackWebVital } = useGtm();

  useEffect(() => {
    return startWebVitalsLogger({
      onMetric: (measurement) => {
        if (measurement.pagePath.startsWith('/admin')) {
          return;
        }
        trackWebVital(measurement);
      },
    });
  }, [trackWebVital]);

  return null;
}
