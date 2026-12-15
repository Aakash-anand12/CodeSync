import { Component } from 'react';
import { AlertTriangle } from 'lucide-react';
import Button from '../ui/Button.jsx';

/** Shows a friendly message (with retry) if the editor fails to load or crashes. */
export default class EditorErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error('[editor] failed:', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center">
        <span className="grid size-12 place-items-center rounded-xl border border-rose-400/20 bg-rose-500/10 text-rose-300">
          <AlertTriangle className="size-6" />
        </span>
        <p className="mt-4 font-medium text-white">The code editor could not load</p>
        <p className="mt-1 max-w-sm text-sm text-slate-500">Check your connection and try again. Chat and the members list still work.</p>
        <Button className="mt-5" size="sm" variant="secondary" onClick={() => window.location.reload()}>
          Reload page
        </Button>
      </div>
    );
  }
}
