import { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { gql } from '../lib/api.js';
import { LOGIN_LINK_INFO } from '../lib/queries.js';
import { useAuth } from '../context/AppContext.jsx';

/** Personal sign-in page: /t/<code>. The code identifies one team member; only that account can sign in here. */
export default function TeamLinkLoginPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const { loginWithLink } = useAuth();
  const [info, setInfo] = useState(null);
  const [loadErr, setLoadErr] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let off = false;
    gql(LOGIN_LINK_INFO, { slug }).then(d => { if (!off) setInfo(d.loginLinkInfo); }).catch(e => { if (!off) setLoadErr(e.message || 'Could not reach the server.'); });
    return () => { off = true; };
  }, [slug]);

  async function submit(e) {
    e.preventDefault(); setError('');
    if (!password) { setError('Please enter your password.'); return; }
    setLoading(true);
    try { await loginWithLink(slug, info.role, password); navigate('/dashboard'); }
    catch (err) { setError(err.message || 'Could not sign in.'); }
    finally { setLoading(false); }
  }

  return (
    <div className="admin-login">
      <div className="login-bg-grid"></div><div className="login-glow1"></div><div className="login-glow2"></div>
      <div className="login-box">
        <div className="login-logo">
          <div className="login-logo-icon"><span>E</span></div>
          <h1>{info?.valid ? (info.companyName || 'Estatiq Admin') : 'Estatiq Admin'}</h1>
          <p>{info?.valid ? 'Team member sign-in' : 'Personal sign-in link'}</p>
        </div>

        {!info && !loadErr && <p style={{ textAlign: 'center', color: 'var(--text3)', fontSize: 13 }}>Checking your link…</p>}
        {loadErr && <div className="form-alert"><i className="ti ti-alert-circle"></i><span>{loadErr}</span></div>}

        {info && !info.valid && (
          <div style={{ textAlign: 'center', padding: '8px 0 4px' }}>
            <div className="form-alert" style={{ justifyContent: 'center' }}><i className="ti ti-link-off"></i><span>This sign-in link is not valid. It may have been replaced, switched off, or the account is inactive.</span></div>
            <p style={{ fontSize: 13, color: 'var(--text3)' }}>Ask your administrator for a new link.</p>
          </div>
        )}

        {info?.valid && (
          <form onSubmit={submit}>
            {state?.notice && <div style={{ background: '#e8f7ee', border: '1px solid #bfe5cc', borderRadius: 6, padding: '10px 12px', fontSize: 13, color: '#1b7a43', marginBottom: 14 }}>{state.notice}</div>}
            {error && <div className="form-alert"><i className="ti ti-alert-circle"></i><span>{error}</span></div>}
            <p style={{ fontSize: 14, margin: '0 0 14px' }}>Hello <b>{info.memberName}</b>, sign in to continue.</p>
            <div className="form-group">
              <label className="form-label">Account</label>
              <div className="input-icon-wrap"><i className="ti ti-mail"></i><input className="form-control" value={info.emailHint} readOnly disabled /></div>
            </div>
            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="input-icon-wrap">
                <i className="ti ti-lock"></i>
                <input className="form-control" type={showPwd ? 'text' : 'password'} placeholder="Enter password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" autoFocus />
                <button type="button" className="eye-toggle" onClick={() => setShowPwd(v => !v)}><i className={`ti ${showPwd ? 'ti-eye-off' : 'ti-eye'}`}></i></button>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: 12, fontSize: 14, justifyContent: 'center' }} disabled={loading}>
              {loading ? 'Signing in…' : <><i className="ti ti-login"></i> Sign In</>}
            </button>
            <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text3)', marginTop: 16 }}>This link is personal to you — do not share it.</p>
          </form>
        )}
      </div>
    </div>
  );
}
