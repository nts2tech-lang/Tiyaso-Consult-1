import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering issue occurred.',
    };
  }

  componentDidCatch(error: Error) {
    const msg = error?.message || '';
    const isStaleChunkOrDepMismatch =
      /Cannot read properties of null \(reading 'use(?:Memo|State|Context|Ref|Effect|Callback|Reducer)'\)/i.test(
        msg
      ) ||
      /Invalid hook call/i.test(msg) ||
      /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk/i.test(
        msg
      );

    if (isStaleChunkOrDepMismatch && typeof window !== 'undefined') {
      try {
        const key = 'tiyaso_chunk_reload_at';
        const lastReload = Number(window.sessionStorage.getItem(key) || '0');
        const now = Date.now();
        if (!Number.isFinite(lastReload) || now - lastReload > 15_000) {
          window.sessionStorage.setItem(key, String(now));
          window.location.reload();
          return;
        }
      } catch {
        // Ignore sessionStorage restrictions and fall through to UI fallback
      }
    }

    console.error('TiyaSo ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#081021] px-6">
          <div className="max-w-md w-full bg-white dark:bg-[#0F1B33] border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center">
            <h1 className="text-2xl font-semibold text-[#0B2559] dark:text-white mb-3">
              Unable to Display This View
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="px-5 py-2.5 text-sm font-medium bg-[#0B2559] text-white rounded-lg hover:bg-[#123375] transition-colors"
            >
              Return to Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
