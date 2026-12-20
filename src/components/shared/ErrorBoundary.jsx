import { Component } from 'react';

// If something in Swan crashes while drawing, show a calm message with a Reload button
// instead of leaving an empty window. Your saved data is not touched.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Swan crashed:', error, info?.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div role="alert" style={{
        minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--bg, #fcf4f3)', color: 'var(--text, #3f3035)', padding: 24,
        fontFamily: 'var(--font-body, sans-serif)',
      }}>
        <div style={{ maxWidth: 460, textAlign: 'center' }}>
          <div style={{ fontFamily: 'var(--font-heading, serif)', fontSize: '1.5rem', marginBottom: 8 }}>
            Something went wrong
          </div>
          <p style={{ fontSize: 13, color: 'var(--text2, #604D53)', marginBottom: 16 }}>
            Swan hit an error while drawing this screen. Your notes, tasks and timer are saved. Reloading usually fixes it.
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: '10px 22px', borderRadius: 10, border: 'none', cursor: 'pointer',
              background: 'var(--accent, #a84c5f)', color: 'var(--on-accent, #fff)', fontSize: 14, fontWeight: 600,
            }}
          >
            Reload Swan
          </button>
          <pre style={{
            marginTop: 18, textAlign: 'left', fontSize: 11, color: 'var(--text3, #7d6b70)',
            whiteSpace: 'pre-wrap', wordBreak: 'break-word', userSelect: 'text',
          }}>
            {String(error?.message || error)}
          </pre>
        </div>
      </div>
    );
  }
}
