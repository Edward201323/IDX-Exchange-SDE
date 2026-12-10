import { Component } from 'react';

export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) return <main className="page empty-state" role="alert"><h1>Something went wrong.</h1><p>Please try again or return to the listings.</p><button className="primary-button" onClick={() => this.setState({ failed: false })}>Try again</button> <a href="/">Return to listings</a></main>;
    return this.props.children;
  }
}
