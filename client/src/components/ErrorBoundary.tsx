import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[watchy] uncaught render error', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container-px flex min-h-[60vh] flex-col items-center justify-center py-24 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">Something broke</p>
          <h1 className="mt-4 max-w-2xl text-3xl font-bold text-white">Watchy hit an unexpected error.</h1>
          <p className="mt-3 max-w-md text-sm text-zinc-400">
            Reload the page to keep browsing. If it happens again, the details are in your browser console.
          </p>
          <button type="button" className="btn-primary mt-8" onClick={() => window.location.reload()}>
            Reload Watchy
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
