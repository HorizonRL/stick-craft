import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** rendered instead of children when they throw */
  fallback?: (error: Error, reset: () => void) => ReactNode;
}

/** Keeps one broken component from blanking the whole app, and shows what went wrong. */
export class ErrorBoundary extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error('[Stickcraft]', error);
  }

  reset = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (this.props.fallback) return this.props.fallback(error, this.reset);
    return (
      <div className="error-box">
        <h3>Something broke on this page</h3>
        <code>{error.message}</code>
        <div className="row">
          <button className="btn" onClick={this.reset}>
            Try again
          </button>
          <button className="btn" onClick={() => location.reload()}>
            Reload
          </button>
        </div>
      </div>
    );
  }
}

export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
