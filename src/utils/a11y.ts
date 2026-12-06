/**
 * Pure WCAG 2.1 keyboard navigation & ARIA accessibility utilities.
 * Decoupled from React/DOM so every state transition can be unit-tested cleanly.
 */

export type TabOrientation = 'horizontal' | 'vertical';

export interface RovingIndexResult {
  handled: boolean;
  nextIndex: number;
}

/**
 * Computes the next active index for WAI-ARIA roving tabindex patterns
 * (Tablists, Menus, Accordions, Combobox Listboxes).
 *
 * - Horizontal: ArrowRight / ArrowLeft / Home / End
 * - Vertical: ArrowDown / ArrowUp / Home / End
 */
export function resolveRovingIndex(params: {
  key: string;
  currentIndex: number;
  count: number;
  orientation?: TabOrientation;
  loop?: boolean;
}): RovingIndexResult {
  const {
    key,
    currentIndex,
    count,
    orientation = 'horizontal',
    loop = true,
  } = params;

  if (count <= 0) {
    return { handled: false, nextIndex: -1 };
  }

  const safeCurrent =
    currentIndex < 0 || currentIndex >= count ? 0 : currentIndex;

  const nextKeys =
    orientation === 'vertical' ? ['ArrowDown'] : ['ArrowRight'];
  const prevKeys =
    orientation === 'vertical' ? ['ArrowUp'] : ['ArrowLeft'];

  if (nextKeys.includes(key)) {
    const next =
      safeCurrent + 1 < count ? safeCurrent + 1 : loop ? 0 : count - 1;
    return { handled: true, nextIndex: next };
  }

  if (prevKeys.includes(key)) {
    const prev =
      safeCurrent - 1 >= 0 ? safeCurrent - 1 : loop ? count - 1 : 0;
    return { handled: true, nextIndex: prev };
  }

  if (key === 'Home') {
    return { handled: true, nextIndex: 0 };
  }

  if (key === 'End') {
    return { handled: true, nextIndex: count - 1 };
  }

  return { handled: false, nextIndex: safeCurrent };
}

/**
 * Computes the next highlighted index in a search/combobox listbox where `-1`
 * means focus stays in the text input with no option highlighted yet.
 */
export function resolveListboxActiveIndex(params: {
  key: string;
  activeIndex: number;
  count: number;
}): RovingIndexResult {
  const { key, activeIndex, count } = params;
  if (count <= 0) {
    return { handled: false, nextIndex: -1 };
  }

  if (key === 'ArrowDown') {
    const next = activeIndex < 0 ? 0 : (activeIndex + 1) % count;
    return { handled: true, nextIndex: next };
  }

  if (key === 'ArrowUp') {
    const prev = activeIndex <= 0 ? count - 1 : activeIndex - 1;
    return { handled: true, nextIndex: prev };
  }

  if (key === 'Home') {
    return { handled: true, nextIndex: 0 };
  }

  if (key === 'End') {
    return { handled: true, nextIndex: count - 1 };
  }

  return { handled: false, nextIndex: activeIndex };
}

/**
 * Computes the next element index to focus during a modal Tab / Shift+Tab cycle
 * (WCAG 2.1 SC 2.1.2 / WAI-ARIA Dialog Focus Trap).
 * Returns `null` when default browser tabbing should proceed unobstructed.
 */
export function resolveFocusTrapIndex(params: {
  shiftKey: boolean;
  activeIndex: number;
  count: number;
}): number | null {
  const { shiftKey, activeIndex, count } = params;
  if (count <= 0) return null;

  if (shiftKey) {
    // Shift+Tab from first item (or outside container) wraps to last focusable item
    if (activeIndex <= 0) {
      return count - 1;
    }
    return null;
  }

  // Tab from last item (or outside container) wraps to first focusable item
  if (activeIndex === -1 || activeIndex >= count - 1) {
    return 0;
  }

  return null;
}

/**
 * Selector covering all standard keyboard-focusable elements per WAI-ARIA APG.
 */
export const FOCUSABLE_ELEMENT_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'iframe',
  'object',
  'embed',
  '[contenteditable="true"]',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * Returns visible, keyboard-focusable elements inside a container.
 */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const candidates = Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_ELEMENT_SELECTOR)
  );
  return candidates.filter((el) => {
    if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') {
      return false;
    }
    if (el.offsetParent === null && window.getComputedStyle(el).position !== 'fixed') {
      return false;
    }
    return true;
  });
}

/**
 * Helper to move focus to a sibling tab/menuitem button inside a container
 * after a keyboard navigation key (Arrow keys / Home / End).
 */
export function focusChildBySelector(
  container: HTMLElement | null,
  selector: string,
  index: number
): void {
  if (!container || index < 0) return;
  const items = container.querySelectorAll<HTMLElement>(selector);
  const target = items[index];
  if (target) {
    target.focus();
  }
}

/**
 * Builds a clean `aria-describedby` token string from optional element IDs.
 */
export function joinAriaDescribedBy(
  ...ids: Array<string | false | null | undefined>
): string | undefined {
  const filtered = ids
    .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
    .map((id) => id.trim());
  return filtered.length > 0 ? filtered.join(' ') : undefined;
}
