import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { gql } from '../lib/api.js';
import { INVITE_INFO, ACCEPT_INVITE } from '../lib/queries.js';

/** One-time invite: /invite/<token>. Sets the member's password, then sends them to their personal sign-in page. */
export default function InvitePage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [info, setInfo] = useState(null);
  const [loadErr, setLoadErr] = useState('');
  const [pw, setPw] = useState(''); const [pw2, setPw2] = useState('');
  const [error, setError] = useState(''); const [loading, setLoading] = useState(false);

  useEffect(() => {
    let off = false;
    gql(INVITE_INFO, { token }).then(d => { if (!off) setInfo(d.inviteInfo); }).catch(e => { if (!off) setLoadErr(e.message || 'Could not reach the server.'); });
    return () => { off = true; };
  }, [token]);

  const rules = [['At least 8 characters', pw.length >= 8], ['An uppercase and a lowercase letter', /[A-Z]/.test(pw) && /[a-z]/.test(pw)], ['A number', /\d/.test(pw)], ['A special character', /[^A-Za-z0-9]/.test(pw)]];

  async function submit(e) {
    e.preventDefault(); setError('');
    if (pw !== pw2) { setError('The two passwords do not match.'); return; }
    setLoading(true);
    try {
      await gql(ACCEPT_INVITE, { token, password: pw });
      const notice = 'Your password is set. Sign in below.';
      if (info.loginSlug) navigate(`/t/${info.loginSlug}`, { replace: true, state: { notice } });
      else navigate('/login', { replace: true });
    } catch (err) { setError(err.message || 'Could not set the password.'); }
    finally { setLoading(false); }
  }

  return (
    <div className="admin-login">
      <div className="login-bg-grid"></div><div className="login-glow1"></div><div className="login-glow2"></div>
      <div className="login-box">
        <div className="login-logo">
          <div className="login-logo-icon"><span>E</span></div>
          <h1>{info?.valid ? (info.companyName || 'Estatiq Admin') : 'Estatiq Admin'}</h1>
          <p>Set your password</p>
        </div>
        {!info && !loadErr && <p style={{ textAlign: 'center', color: 'var(--text3)', fontSize: 13 }}>Checking your invite…</p>}
        {loadErr && <div className="form-alert"><i className="ti ti-alert-circle"></i><span>{loadErr}</span></div>}
        {info && !info.valid && <div className="form-alert" style={{ justifyContent: 'center' }}><i className="ti ti-link-off"></i><span>This invite link has already been used or has expired. Ask your administrator for a new one.</span></div>}
        {info?.valid && (
          <form onSubmit={submit}>
            {error && <div className="form-alert"><i className="ti ti-alert-circle"></i><span>{error}</span></div>}
            <p style={{ fontSize: 14, margin: '0 0 14px' }}>Welcome <b>{info.memberName}</b>! Choose a password for <b>{info.emailHint}</b>.</p>
            <div className="form-group"><label className="form-label">New password</label><input className="form-control" type="password" value={pw} onChange={e => setPw(e.target.value)} autoComplete="new-password" autoFocus /></div>
            <div className="form-group"><label className="form-label">Confirm password</label><input className="form-control" type="password" value={pw2} onChange={e => setPw2(e.target.value)} autoComplete="new-password" /></div>
            <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 14px', fontSize: 12 }}>
              {rules.map(([t, ok]) => <li key={t} style={{ color: ok ? '#1b7a43' : 'var(--text3)' }}>{ok ? '✓' : '○'} {t}</li>)}
            </ul>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: 12, fontSize: 14, justifyContent: 'center' }} disabled={loading || !pw || !pw2}>{loading ? 'Saving…' : 'Set password'}</button>
          </form>
        )}
      </div>
    </div>
  );
}
