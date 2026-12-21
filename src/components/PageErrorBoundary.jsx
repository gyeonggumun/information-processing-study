import { Component } from 'react';
import { supportEmail } from '../lib/supportContact';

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
      <div className="not-found" role="alert">
        <h1>페이지를 불러오지 못했습니다.</h1>
        <p>연결을 확인한 뒤 다시 시도해 주세요. 새로고침하면 제출하지 않은 답안은 사라질 수 있습니다.</p>
        <button type="button" className="secondary-button" onClick={() => window.location.reload()}>다시 불러오기</button>
        <p><a href="/">홈으로 돌아가기</a> · <a href={`mailto:${supportEmail}`}>이메일로 문의하기</a></p>
      </div>
    );
  }
}
