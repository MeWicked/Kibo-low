import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class RootErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {hasError: false, message: ''};

  static getDerivedStateFromError(err: unknown): ErrorBoundaryState {
    const message = err instanceof Error ? err.message : 'Error inesperado al iniciar el juego.';
    return {hasError: true, message};
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center bg-sky-950 text-white p-6 text-center">
          <div className="max-w-md rounded-3xl bg-slate-900/90 border border-white/15 p-6 shadow-2xl space-y-4">
            <h1 className="text-2xl font-extrabold">Kibo Low</h1>
            <p className="text-sm text-sky-200">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-2xl bg-amber-400 text-slate-950 font-extrabold text-sm cursor-pointer"
            >
              Recargar juego
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <RootErrorBoundary>
    <App />
  </RootErrorBoundary>
);
