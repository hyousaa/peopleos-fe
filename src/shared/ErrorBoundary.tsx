import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

/**
 * Keeps a render failure inside one screen. It does not catch event-handler or
 * rejected-query errors; those keep their normal error UI.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Screen render failed", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <section className="panel" role="alert">
          <h1>This screen could not render</h1>
          <p className="muted">
            The rest of the application is still running. Reload to try again; if it repeats, report the message below.
          </p>
          <p className="mono">{this.state.error.message}</p>
          <button className="button" type="button" onClick={() => window.location.reload()}>
            Reload
          </button>
        </section>
      );
    }
    return this.props.children;
  }
}
