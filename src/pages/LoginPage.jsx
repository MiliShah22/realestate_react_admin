import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AppContext.jsx';
import { ADMIN_CREDENTIALS } from '../data/data.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function fillDemo() {
    setEmail(ADMIN_CREDENTIALS.email);
    setPassword(ADMIN_CREDENTIALS.password);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('Please enter email and password.'); return; }
    setLoading(true);
    await new Promise(r => setTimeout(r, 700));
    if (email !== ADMIN_CREDENTIALS.email || password !== ADMIN_CREDENTIALS.password) {
      setError('Invalid credentials. Use the demo account below.');
      setLoading(false);
      return;
    }
    login(ADMIN_CREDENTIALS);
    navigate('/dashboard');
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
          <p>Property Management Panel</p>
        </div>

        {/* Demo credentials */}
        <div className="login-demo">
          <div className="login-demo-title">🔑 Demo Admin Account</div>
          <div className="login-demo-row">
            <span className="login-demo-label"><i className="ti ti-mail"></i> Email</span>
            <span className="login-demo-val">{ADMIN_CREDENTIALS.email}</span>
          </div>
          <div className="login-demo-row">
            <span className="login-demo-label"><i className="ti ti-lock"></i> Password</span>
            <span className="login-demo-val">{ADMIN_CREDENTIALS.password}</span>
          </div>
          <button className="login-fill-btn" onClick={fillDemo}>
            <i className="ti ti-bolt"></i> Auto-fill & Sign In
          </button>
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
              <input className="form-control" type="email" placeholder="admin@estatiq.in" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <div className="input-icon-wrap">
              <i className="ti ti-lock"></i>
              <input className="form-control" type={showPwd ? 'text' : 'password'} placeholder="Enter password" value={password} onChange={e => setPassword(e.target.value)} />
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
          Estatiq Admin Panel v1.0 · Restricted Access Only
        </p>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
