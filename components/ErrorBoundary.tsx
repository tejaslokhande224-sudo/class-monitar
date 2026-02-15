
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCcw, Home, Terminal } from 'lucide-react';

interface Props {
  // Fix: Making children optional resolves the 'missing children' error in index.tsx usage
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

/**
 * ErrorBoundary catches runtime errors in the component tree to prevent 
 * the entire application from crashing.
 */
// Use the explicit React.Component to ensure types for 'state', 'props', and 'setState' are inherited correctly
class ErrorBoundary extends React.Component<Props, State> {
  // Explicit state initialization
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('CRITICAL_RUNTIME_ERROR:', error, errorInfo);
    // Explicitly update the state with error info
    this.setState({ errorInfo });
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.hash = '/';
    window.location.reload();
  };

  public render() {
    // Correctly check 'this.state' for errors
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="max-w-2xl w-full bg-white rounded-[2.5rem] shadow-2xl p-10 text-center border border-red-100">
            <div className="w-20 h-20 bg-red-50 text-red-500 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-red-100">
              <AlertTriangle className="w-10 h-10" />
            </div>
            
            <h1 className="text-3xl font-black text-slate-900 mb-2">Application Crash</h1>
            <p className="text-slate-500 font-medium mb-8 leading-relaxed">
              We encountered a runtime error that would normally result in a blank screen. 
              The system has been halted to prevent further issues.
            </p>

            <div className="bg-slate-900 rounded-2xl p-6 mb-8 text-left border border-slate-800 shadow-inner">
              <div className="flex items-center gap-2 mb-3 text-indigo-400 font-bold text-[10px] uppercase tracking-widest">
                <Terminal className="w-4 h-4" /> Crash Log
              </div>
              <div className="max-h-48 overflow-auto custom-scrollbar">
                <p className="text-red-400 font-mono text-xs mb-4">
                  {this.state.error?.name}: {this.state.error?.message}
                </p>
                {this.state.errorInfo && (
                  <pre className="text-slate-500 font-mono text-[10px] whitespace-pre-wrap leading-tight">
                    {this.state.errorInfo.componentStack}
                  </pre>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button 
                onClick={this.handleReload} 
                className="flex items-center justify-center gap-3 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 active:scale-95"
              >
                <RefreshCcw className="w-4 h-4" /> Restart App
              </button>
              <button 
                onClick={this.handleGoHome} 
                className="flex items-center justify-center gap-3 py-4 bg-white text-slate-600 border border-slate-200 rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-50 transition-all active:scale-95"
              >
                <Home className="w-4 h-4" /> Return to Hub
              </button>
            </div>
          </div>
        </div>
      );
    }

    // Access 'this.props' correctly to render children
    return this.props.children;
  }
}

export default ErrorBoundary;
