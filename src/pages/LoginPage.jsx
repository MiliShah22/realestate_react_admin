import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AppContext.jsx';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('Please enter email and password.'); return; }
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-login">
      <div className="login-bg-grid"></div>
      <div className="login-glow1"></div>
      <div className="login-glow2"></div>

      <div className="login-box">
        {/* Logo */}
        <div className="login-logo">
          <div className="login-logo-icon"><span>E</span></div>
          <h1>Estatiq Admin</h1>
          <p>Sign in to your admin account</p>
        </div>

        {error && (
          <div style={{ background: '#fde8e8', border: '1px solid #f5c0c0', borderRadius: 6, padding: '10px 12px', fontSize: 13, color: '#dc2626', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
            <i className="ti ti-alert-circle"></i> {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div className="input-icon-wrap">
              <i className="ti ti-mail"></i>
              <input className="form-control" type="email" placeholder="admin@estatiq.in" value={email} onChange={e => setEmail(e.target.value)} autoComplete="username" />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="input-icon-wrap">
              <i className="ti ti-lock"></i>
              <input className="form-control" type={showPwd ? 'text' : 'password'} placeholder="Enter password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" />
              <button type="button" className="eye-toggle" onClick={() => setShowPwd(v => !v)}>
                <i className={`ti ${showPwd ? 'ti-eye-off' : 'ti-eye'}`}></i>
              </button>
            </div>
          </div>
          <button
            type="submit"
            className="btn btn-primary w-100"
            style={{ width: '100%', padding: 12, fontSize: 14, justifyContent: 'center' }}
            disabled={loading}
          >
            {loading ? <><i className="ti ti-loader-2" style={{ animation: 'spin 1s linear infinite' }}></i> Signing in…</> : <><i className="ti ti-login"></i> Sign In to Admin Panel</>}
          </button>
        </form>

        <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text3)', marginTop: 16 }}>
          Platform admins manage every company · Organization accounts manage their own · Restricted Access Only
        </p>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
