import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      let friendlyMessage = 'Something went wrong while loading this section.';
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; path?: string };
        if (parsed.error) {
          friendlyMessage = `Database access notice (${parsed.path ?? 'resource'}): ${parsed.error}`;
        }
      } catch {
        friendlyMessage = this.state.message;
      }

      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <h1 className="font-display text-xl font-semibold text-slate-900 mb-2">
              Unable to Complete Request
            </h1>
            <p className="text-sm text-slate-600 mb-6 break-words">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.hash = '#home';
                window.location.reload();
              }}
              className="px-5 py-2.5 rounded-lg bg-[#1677FF] text-white text-sm font-medium hover:bg-[#0958D9] transition-colors"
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
