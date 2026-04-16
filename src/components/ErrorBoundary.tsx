import React, { useState, useEffect, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

export default function ErrorBoundary({ children }: ErrorBoundaryProps) {
  const [hasError, setHasError] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      // Ignore ResizeObserver errors and other common benign errors
      const ignoredErrors = [
        'ResizeObserver loop limit exceeded',
        'ResizeObserver loop completed with undelivered notifications',
        'Script error.',
        'Non-Error promise rejection captured',
        'Extension context invalidated',
        'Loading chunk',
        'Failed to fetch'
      ];

      const message = event.message || (event.error && event.error.message) || '';
      if (ignoredErrors.some(msg => message.includes(msg))) {
        return;
      }

      console.error('Global Error caught by Boundary:', event.error || message);
      setHasError(true);
      setError(event.error || new Error(message));
    };

    const handleRejection = (event: PromiseRejectionEvent) => {
      const ignoredErrors = [
        'ResizeObserver',
        'Script error.',
        'Failed to fetch'
      ];

      console.error('Unhandled Rejection caught by Boundary:', event.reason);
      const reason = event.reason;
      const message = (reason && reason.message) || String(reason) || '';
      
      if (ignoredErrors.some(msg => message.includes(msg))) {
        return;
      }

      setHasError(true);
      setError(reason instanceof Error ? reason : new Error(message));
    };

    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleRejection);

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, []);

  if (hasError) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 text-center space-y-6">
        <div className="p-4 rounded-full bg-danger-red/10 border border-danger-red/20">
          <AlertTriangle className="w-12 h-12 text-danger-red" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-heading font-bold text-white">Something went wrong</h2>
          <p className="text-white/60 max-w-md mx-auto">
            The application encountered an unexpected error. We've been notified and are looking into it.
          </p>
        </div>
        
        {import.meta.env.DEV && (
          <div className="w-full max-w-2xl p-4 bg-black/40 border border-white/5 rounded-xl text-left overflow-auto">
            <p className="text-danger-red font-mono text-xs mb-2 font-bold">Error Details:</p>
            <pre className="text-white/40 font-mono text-[10px] leading-relaxed">
              {error?.toString()}
            </pre>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={() => window.location.reload()}
            className="px-8 py-3 bg-primary-cyan text-black font-bold rounded-xl flex items-center justify-center space-x-2 hover:shadow-[0_0_20px_rgba(0,229,255,0.4)] transition-all"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reload Page</span>
          </button>
          <a
            href="/"
            className="px-8 py-3 bg-white/5 border border-white/10 text-white font-bold rounded-xl hover:bg-white/10 transition-all flex items-center justify-center space-x-2"
          >
            <Home className="w-4 h-4" />
            <span>Go Home</span>
          </a>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
