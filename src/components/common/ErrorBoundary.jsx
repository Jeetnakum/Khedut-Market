import React from 'react';
import './ErrorBoundary.css';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('KisanBazaar Caught Runtime Error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  handleResetState = () => {
    try {
      localStorage.removeItem('km_chats');
      localStorage.removeItem('km_saved_crops');
      localStorage.removeItem('km_cart');
    } catch (e) {
      console.error(e);
    }
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="kb-error-boundary-screen">
          <div className="kb-error-card">
            <div className="kb-error-icon">🌾</div>
            <h1 className="kb-error-title">કંઈક અણધાર્યું બન્યું / Something Went Wrong</h1>
            <p className="kb-error-desc">
              સિસ્ટમમાં કોઈ અણધારી સમસ્યા આવી છે, પરંતુ તમારો ડેટા સુરક્ષિત છે. નીચે આપેલા બટન પર ક્લિક કરીને તમે તાત્કાલિક રીફ્રેશ કરી શકો છો અથવા હોમ પેજ પર જઈ શકો છો.
            </p>
            <p className="kb-error-desc-en">
              An unexpected application error occurred. You can safely reload the page or return to the main dashboard.
            </p>

            <div className="kb-error-actions">
              <button onClick={this.handleReload} className="kb-err-btn primary">
                🔄 પેજ રીલોડ કરો / Reload Page
              </button>
              <button onClick={this.handleGoHome} className="kb-err-btn secondary">
                🏠 હોમ પેજ પર જાઓ / Go to Home
              </button>
              <button onClick={this.handleResetState} className="kb-err-btn outline">
                🧹 રીસેટ અને પુનઃપ્રારંભ / Reset & Restart
              </button>
            </div>

            {process.env.NODE_ENV !== 'production' && this.state.error && (
              <details className="kb-error-details">
                <summary>તકનીકી વિગત / Technical Details</summary>
                <pre>{this.state.error?.toString()}</pre>
                <pre>{this.state.errorInfo?.componentStack}</pre>
              </details>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
