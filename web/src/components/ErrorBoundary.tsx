import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Copy, Check, Download } from 'lucide-react';
import { telemetry } from '../services/telemetry';
import { CodeBlock, Collapsible, ScrollArea } from '@config-studio/ui';

interface Props {
  children: ReactNode;
  moduleName?: string;
  compact?: boolean;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  copied: boolean;
  showDetails: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
    copied: false,
    showDetails: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.setState({ errorInfo });
    console.error('[ConfigStudio] Uncaught render error:', error, errorInfo);

    telemetry.captureError(error, {
      source: this.props.moduleName ? `ErrorBoundary:${this.props.moduleName}` : 'ErrorBoundary',
      componentStack: errorInfo.componentStack,
    });
  }

  private handleCopy = async () => {
    const success = await telemetry.copyDiagnosticReport({
      error: this.state.error,
      componentStack: this.state.errorInfo?.componentStack,
    });
    if (success) {
      this.setState({ copied: true });
      setTimeout(() => this.setState({ copied: false }), 2500);
    }
  };

  private handleDownload = () => {
    telemetry.downloadCrashReport({
      error: this.state.error,
      componentStack: this.state.errorInfo?.componentStack,
    });
  };

  private handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    });
    this.props.onReset?.();
  };

  public render() {
    if (this.state.hasError) {
      const errorMsg = this.state.error?.message || 'Неизвестная ошибка интерфейса';
      const stack = this.state.error?.stack || this.state.errorInfo?.componentStack || '';

      if (this.props.compact) {
        return (
          <div className="h-full w-full flex flex-col items-center justify-center p-4 bg-base text-[var(--text-primary)] select-none">
            <div className="max-w-md w-full bg-base-surface border border-rose-500/40 rounded-xl p-4 shadow-lg space-y-3 text-center">
              <div className="flex items-center justify-center gap-2 text-rose-400 text-xs font-semibold">
                <AlertTriangle size={16} />
                <span>
                  Сбой модуля{this.props.moduleName ? ` «${this.props.moduleName}»` : ''}
                </span>
              </div>
              <div className="text-[11px] font-mono text-rose-300 bg-black/40 p-2.5 rounded-lg border border-rose-950/50 break-words text-left max-h-24 overflow-hidden">
                {errorMsg}
              </div>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-accent hover:bg-accent-hover text-gray-900 rounded-lg text-xs font-semibold transition"
                >
                  <RefreshCw size={12} />
                  <span>Перезапустить модуль</span>
                </button>
                <button
                  type="button"
                  onClick={this.handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-gray-300 border border-base-border rounded-lg text-xs transition"
                >
                  {this.state.copied ? <Check size={12} /> : <Copy size={12} />}
                  <span>{this.state.copied ? 'Скопировано' : 'Отчёт'}</span>
                </button>
              </div>
            </div>
          </div>
        );
      }

      return (
        <div className="fixed inset-0 bg-[#0f111a] text-white flex flex-col items-center justify-center p-6 select-none z-[99999]">
          <div className="max-w-xl w-full bg-[#161b22] border border-rose-500/40 rounded-2xl p-6 shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <AlertTriangle size={24} />
            </div>

            <div className="space-y-1">
              <h2 className="text-base font-semibold text-gray-100">
                Произошла ошибка интерфейса
              </h2>
              <p className="text-xs text-gray-400">
                Событие зафиксировано в структурированном журнале телеметрии.
              </p>
            </div>

            {/* Error Message Box */}
            <ScrollArea
              orientation="horizontal"
              maxHeight="8rem"
              className="text-xs text-rose-300 font-mono bg-black/50 p-3 rounded-xl border border-rose-950/60 text-left"
            >
              {errorMsg}
            </ScrollArea>

            {/* AI Report & Crash Actions */}
            <div className="flex flex-col sm:flex-row gap-2 pt-1">
              <button
                type="button"
                onClick={this.handleCopy}
                className={`flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold shadow-md transition ${
                  this.state.copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-teal-600 hover:bg-teal-500 text-white hover:shadow-teal-500/20'
                }`}
                title="Скопировать готовый Markdown отчёт с контекстом последних действий для отправки ИИ"
              >
                {this.state.copied ? <Check size={14} /> : <Copy size={14} />}
                <span>
                  {this.state.copied
                    ? 'Отчёт скопирован для ИИ'
                    : 'Скопировать диагностический отчёт для ИИ'}
                </span>
              </button>

              <button
                type="button"
                onClick={this.handleDownload}
                className="inline-flex items-center justify-center gap-2 px-3 py-2.5 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-gray-700/60 rounded-xl text-xs font-medium transition"
                title="Скачать структурированный JSON отчёт о сбое"
              >
                <Download size={14} />
                <span>Crash Report</span>
              </button>
            </div>

            {/* Collapsible Stack Trace */}
            {stack && (
              <div className="text-left border-t border-gray-800/80 pt-3">
                <Collapsible
                  variant="ghost"
                  dense
                  title={this.state.showDetails ? 'Скрыть технические подробности' : 'Показать стек вызовов'}
                  open={this.state.showDetails}
                  onOpenChange={(open) => this.setState({ showDetails: open })}
                >
                  <CodeBlock code={stack} wrap maxHeight="10rem" />
                </Collapsible>
              </div>
            )}

            {/* Reload button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-xl text-xs font-medium transition"
              >
                <RefreshCw size={13} />
                <span>Перезагрузить страницу</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
