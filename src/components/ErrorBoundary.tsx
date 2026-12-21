import React from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { getFriendlyFirebaseError } from '../lib/firebase';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: getFriendlyFirebaseError(error),
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Unhandled application error:', error);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white border border-[#E4E7EC] rounded-xl p-8 text-center">
            <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-lg bg-[#FEF2F2] text-[#991B1B]">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="text-lg font-semibold text-[#111827]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[#4B5563] leading-relaxed">
              {this.state.message || 'An unexpected error interrupted this screen.'}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-[#1E3A5F] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#162C47] transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
