import { Component } from 'react';

export default class PageErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidUpdate(previousProps) {
    if (this.state.hasError && previousProps.pathname !== this.props.pathname) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="not-found">
        <h1>페이지를 불러오지 못했습니다.</h1>
        <button type="button" className="secondary-button" onClick={() => window.location.reload()}>다시 불러오기</button>
      </div>
    );
  }
}
