import { useEffect, useRef, type RefObject } from 'react';
import { getFocusableElements, resolveFocusTrapIndex } from '../utils/a11y';

interface UseDialogA11yOptions {
  /** Whether the dialog/drawer is currently open. */
  isOpen: boolean;
  /** Callback invoked when the user presses Escape. */
  onClose: () => void;
  /** Container element inside which focus should be trapped. */
  containerRef: RefObject<HTMLElement | null>;
  /** Optional element to focus first when the dialog opens (defaults to first focusable element). */
  initialFocusRef?: RefObject<HTMLElement | null>;
}

/**
 * WAI-ARIA Dialog / Modal accessibility hook (WCAG 2.1 SC 2.1.1, 2.1.2, 2.4.3):
 * 1. Saves the previously focused element before opening.
 * 2. Moves keyboard focus into the dialog on open.
 * 3. Traps Tab / Shift+Tab inside the dialog container.
 * 4. Closes the dialog on Escape.
 * 5. Restores focus to the triggering element on close.
 */
export function useDialogA11y({
  isOpen,
  onClose,
  containerRef,
  initialFocusRef,
}: UseDialogA11yOptions): void {
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    previousActiveElementRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    // Move focus into the dialog once mounted
    const focusTimer = window.setTimeout(() => {
      const target = initialFocusRef?.current;
      if (target) {
        target.focus();
        return;
      }
      const container = containerRef.current;
      if (!container) return;
      const focusables = getFocusableElements(container);
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        container.focus();
      }
    }, 20);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (event.key === 'Tab') {
        const container = containerRef.current;
        if (!container) return;
        const focusables = getFocusableElements(container);
        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }
        const activeIndex = focusables.indexOf(
          document.activeElement as HTMLElement
        );
        const wrapTargetIndex = resolveFocusTrapIndex({
          shiftKey: event.shiftKey,
          activeIndex,
          count: focusables.length,
        });
        if (wrapTargetIndex !== null && focusables[wrapTargetIndex]) {
          event.preventDefault();
          focusables[wrapTargetIndex].focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown, true);

      const previous = previousActiveElementRef.current;
      if (previous && document.contains(previous)) {
        previous.focus();
      }
    };
  }, [isOpen, containerRef, initialFocusRef]);
}
