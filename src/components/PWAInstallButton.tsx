import { useRef, useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { useDialogA11y } from '../hooks/useDialogA11y';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const iosDialogRef = useRef<HTMLDivElement>(null);

  useDialogA11y({
    isOpen: showIOSGuide,
    onClose: () => setShowIOSGuide(false),
    containerRef: iosDialogRef,
  });

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install TiyaSo Advisory app"
        title="Install TiyaSo Advisory for offline access"
        className={
          compact
            ? 'h-10 px-2.5 xl:px-3 inline-flex items-center justify-center gap-1.5 rounded-xl lg:rounded-lg border border-[#C8921F]/60 dark:border-[#E0A82E]/50 bg-[#FFF9EB] dark:bg-[#C8921F]/15 text-[#0B2559] dark:text-[#F0C15A] hover:bg-[#FEF2D0] dark:hover:bg-[#C8921F]/25 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8921F]'
            : 'w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 rounded-xl border border-[#C8921F]/60 dark:border-[#E0A82E]/50 bg-[#FFF9EB] dark:bg-[#C8921F]/15 text-[#0B2559] dark:text-[#F0C15A] hover:bg-[#FEF2D0] dark:hover:bg-[#C8921F]/25 text-xs font-semibold transition-colors'
        }
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span className={compact ? 'hidden xl:inline' : ''}>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Install TiyaSo Advisory on iOS"
          title="Install on iPhone or iPad"
          className={
            compact
              ? 'h-10 px-2.5 xl:px-3 inline-flex items-center justify-center gap-1.5 rounded-xl lg:rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#C8921F] text-xs font-medium transition-colors whitespace-nowrap shrink-0'
              : 'w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#C8921F] text-xs font-medium transition-colors'
          }
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className={compact ? 'hidden xl:inline' : ''}>Install App</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-guide-title"
            className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              ref={iosDialogRef}
              tabIndex={-1}
              className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-700 p-6 shadow-2xl space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <h3
                  id="ios-install-guide-title"
                  className="text-base font-semibold text-[#0B2559] dark:text-white"
                >
                  Install on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <ol className="space-y-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[#0B2559] dark:text-[#E0A82E]">
                    1.
                  </span>
                  <span>
                    Tap the{' '}
                    <strong className="inline-flex items-center gap-1 text-slate-900 dark:text-white">
                      Share <Share className="w-3.5 h-3.5" aria-hidden="true" />
                    </strong>{' '}
                    button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-semibold text-[#0B2559] dark:text-[#E0A82E]">
                    2.
                  </span>
                  <span>
                    Scroll down and tap{' '}
                    <strong className="text-slate-900 dark:text-white">
                      Add to Home Screen
                    </strong>
                    .
                  </span>
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-xl bg-[#0B2559] dark:bg-[#C8921F] text-white dark:text-[#061229] text-xs font-semibold"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
