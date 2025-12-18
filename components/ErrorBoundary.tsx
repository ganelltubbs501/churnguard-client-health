import React from 'react';
import { telemetry } from '../services/telemetry';

interface Props {
  children?: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State = { hasError: false, error: null };
  readonly props: Props;

  constructor(props: Props) {
    super(props);
    this.props = props;
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    telemetry.logError(error, { 
      componentStack: info.componentStack,
      location: 'ErrorBoundary'
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center min-h-screen bg-red-50 text-red-900">
          <div className="bg-white p-8 rounded-lg shadow border border-red-200 max-w-md w-full">
            <h1 className="text-2xl font-bold mb-4">Something went wrong</h1>
            <p className="text-gray-600 mb-6 text-sm">
              We've logged this issue and notified our engineering team. 
              {this.state.error?.message && <span className="block mt-2 font-mono text-xs bg-red-50 p-2 rounded">{this.state.error.message}</span>}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="w-full bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 transition-colors font-medium"
            >
              Reload Dashboard
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}