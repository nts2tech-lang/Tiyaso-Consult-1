export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'tiyaso_theme';

export function isValidThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark';
}

/**
 * Resolves the active theme with explicit saved preference taking precedence
 * over system `prefers-color-scheme`.
 */
export function resolveInitialTheme(
  storedValue: string | null | undefined,
  systemPrefersDark: boolean
): ThemeMode {
  if (isValidThemeMode(storedValue)) {
    return storedValue;
  }
  return systemPrefersDark ? 'dark' : 'light';
}

export function getNextTheme(current: ThemeMode): ThemeMode {
  return current === 'dark' ? 'light' : 'dark';
}

export function readStoredTheme(): ThemeMode | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isValidThemeMode(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function getSystemPrefersDark(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  } catch {
    return false;
  }
}

export function persistThemePreference(theme: ThemeMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage quota or restricted-context errors
  }
}

export function applyThemeToDocument(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.classList.toggle('light', theme === 'light');
  root.setAttribute('data-theme', theme);
  root.style.colorScheme = theme;

  let themeColorMeta = document.head.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]'
  );
  if (!themeColorMeta) {
    themeColorMeta = document.createElement('meta');
    themeColorMeta.setAttribute('name', 'theme-color');
    document.head.appendChild(themeColorMeta);
  }
  themeColorMeta.setAttribute(
    'content',
    theme === 'dark' ? '#081021' : '#FFFFFF'
  );
}

export interface ThemeTransitionOrigin {
  x: number;
  y: number;
}

export interface ThemeRevealGeometry {
  x: number;
  y: number;
  endRadius: number;
}

/**
 * Computes the exact circular reveal origin (clamped to viewport) and the
 * radius needed to reach the farthest viewport corner cleanly.
 */
export function computeThemeRevealGeometry(
  origin: ThemeTransitionOrigin | null | undefined,
  viewport: { width: number; height: number }
): ThemeRevealGeometry {
  const width = Math.max(1, viewport.width);
  const height = Math.max(1, viewport.height);

  const rawX =
    origin && Number.isFinite(origin.x) ? origin.x : Math.round(width * 0.85);
  const rawY =
    origin && Number.isFinite(origin.y) ? origin.y : Math.min(36, Math.round(height * 0.1));

  const x = Math.min(width, Math.max(0, rawX));
  const y = Math.min(height, Math.max(0, rawY));

  const maxDx = Math.max(x, width - x);
  const maxDy = Math.max(y, height - y);
  const endRadius = Math.ceil(Math.hypot(maxDx, maxDy));

  return { x, y, endRadius };
}

/**
 * Extracts a viewport-relative origin point from either an HTML element
 * (using its geometric center) or explicit numeric coordinates.
 */
export function resolveThemeTransitionOrigin(
  source?: ThemeTransitionOrigin | HTMLElement | null
): ThemeTransitionOrigin | null {
  if (!source) return null;
  if (
    typeof HTMLElement !== 'undefined' &&
    source instanceof HTMLElement &&
    typeof source.getBoundingClientRect === 'function'
  ) {
    const rect = source.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return null;
    return {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2),
    };
  }
  if (
    typeof (source as ThemeTransitionOrigin).x === 'number' &&
    typeof (source as ThemeTransitionOrigin).y === 'number'
  ) {
    return {
      x: (source as ThemeTransitionOrigin).x,
      y: (source as ThemeTransitionOrigin).y,
    };
  }
  return null;
}

let crossfadeCleanupTimer: number | null = null;

interface ViewTransitionLike {
  ready: Promise<void>;
  finished: Promise<void>;
}

type DocumentWithViewTransition = Document & {
  startViewTransition?: (updateCallback: () => void) => ViewTransitionLike;
};

/**
 * Executes a theme state commit wrapped in either a GPU-composited circular reveal
 * via the View Transitions API (radiating from the clicked Navbar toggle) or a
 * smooth timed cross-fade fallback, while honoring `prefers-reduced-motion`.
 */
export function runThemeTransition(
  commit: () => void,
  options: {
    origin?: ThemeTransitionOrigin | HTMLElement | null;
    durationMs?: number;
  } = {}
): 'instant' | 'view-transition' | 'crossfade' {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    commit();
    return 'instant';
  }

  const prefersReducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion) {
    commit();
    return 'instant';
  }

  const durationMs = options.durationMs ?? 420;
  const doc = document as DocumentWithViewTransition;
  const root = document.documentElement;

  if (typeof doc.startViewTransition === 'function') {
    const origin = resolveThemeTransitionOrigin(options.origin);
    const { x, y, endRadius } = computeThemeRevealGeometry(origin, {
      width: window.innerWidth,
      height: window.innerHeight,
    });

    root.classList.add('theme-transition-reveal');

    try {
      const transition = doc.startViewTransition(() => {
        commit();
      });

      transition.ready
        .then(() => {
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: durationMs,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {
          // Ignore aborted transitions on rapid consecutive clicks
        });

      transition.finished
        .catch(() => {
          // Ignore aborted transitions
        })
        .finally(() => {
          root.classList.remove('theme-transition-reveal');
        });

      return 'view-transition';
    } catch {
      root.classList.remove('theme-transition-reveal');
    }
  }

  // Fallback for browsers without View Transitions API: crisp timed surface cross-fade
  if (crossfadeCleanupTimer !== null) {
    window.clearTimeout(crossfadeCleanupTimer);
  }
  root.classList.add('theme-crossfade');
  commit();
  crossfadeCleanupTimer = window.setTimeout(() => {
    root.classList.remove('theme-crossfade');
    crossfadeCleanupTimer = null;
  }, 320);

  return 'crossfade';
}
