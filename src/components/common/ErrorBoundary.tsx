import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw, AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'خطای غیرمنتظره در بارگذاری شبیه‌ساز رخ داد.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Simulation Render Error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full min-h-[320px] w-full flex-col items-center justify-center rounded-xl border border-white/10 bg-[#18191b] p-6 text-center">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#202225] text-[#d97724]">
            <AlertTriangle size={18} strokeWidth={1.5} />
          </div>
          <h3 className="mb-1 text-base font-medium text-[#ececee]">
            {this.props.fallbackTitle || 'اختلال در نمایشگر سه‌بعدی'}
          </h3>
          <p className="mb-4 max-w-md text-sm text-[#9c9ea4]">
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#202225] px-4 py-2 text-sm font-medium text-[#ececee] transition-colors hover:bg-[#2a2d31]"
          >
            <RotateCcw size={16} strokeWidth={1.5} />
            <span>تلاش مجدد</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}