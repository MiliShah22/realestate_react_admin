import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { gql, getTokens, setTokens } from '../lib/api.js';
import { LOGIN, ME, LOGOUT, MY_ACCESS } from '../lib/queries.js';

// ── AUTH ──────────────────────────────────────────────
const AuthContext = createContext(null);

// Admin login form has no role selector, but the backend `login` mutation
// requires the caller to state the expected role and errors if it doesn't
// match the account. This panel serves two audiences now: platform staff
// (SUPER_ADMIN/SUPPORT_AGENT) and Organization accounts (FRANCHISE_OWNER/
// FRANCHISE_STAFF) managing their own franchise. Try each in turn — the
// backend's "registered as X" error tells us to retry with the next one,
// so a legitimate account of any of these four roles just works without
// needing a role selector on the login form.
export const PLATFORM_ROLES = ['SUPER_ADMIN', 'SUPPORT_AGENT'];
export const ORGANIZATION_ROLES = ['FRANCHISE_OWNER', 'FRANCHISE_STAFF'];
const ALLOWED_ROLES = [...PLATFORM_ROLES, ...ORGANIZATION_ROLES];

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [access, setAccess] = useState(null);   // server-reported permissions; UI only uses it to hide things
  const [loading, setLoading] = useState(true);

  const loadAccess = useCallback(async () => {
    try { setAccess((await gql(MY_ACCESS)).myAccess); } catch { setAccess(null); }
  }, []);

  useEffect(() => {
    (async () => {
      const tokens = getTokens();
      if (!tokens?.accessToken) { setLoading(false); return; }
      try {
        const data = await gql(ME);
        if (data.me && ALLOWED_ROLES.includes(data.me.role)) {
          setAdmin(data.me);
          await loadAccess();
        } else {
          setTokens(null);
        }
      } catch {
        setTokens(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  async function login(email, password) {
    let lastError = null;
    for (const role of ALLOWED_ROLES) {
      try {
        const data = await gql(LOGIN, { input: { email, password, role } });
        const { accessToken, refreshToken, user } = data.login;
        setTokens({ accessToken, refreshToken });
        setAdmin(user);
        await loadAccess();
        return user;
      } catch (err) {
        lastError = err;
        // Only retry with the other role if it was specifically a role
        // mismatch — any other error (wrong password, no account, etc.)
        // should fail immediately.
        if (!/registered as/i.test(err.message)) throw err;
      }
    }
    throw lastError;
  }

  /** Sign in through a personal link (/t/<slug>): the server accepts only the account that owns the slug. */
  async function loginWithLink(loginSlug, role, password) {
    const data = await gql(LOGIN, { input: { loginSlug, role, password } });
    const { accessToken, refreshToken, user } = data.login;
    setTokens({ accessToken, refreshToken });
    setAdmin(user);
    await loadAccess();
    return user;
  }

  async function logout() {
    const tokens = getTokens();
    if (tokens?.refreshToken) {
      try { await gql(LOGOUT, { refreshToken: tokens.refreshToken }); } catch { /* best-effort */ }
    }
    setTokens(null);
    setAdmin(null);
    setAccess(null);
  }

  // The backend enforces every permission; this only decides what to show.
  // Team members, roles & permissions and city management belong to the organization owner and Super Admin only.
  const OWNER_ONLY = /^(users\.|roles\.|branches\.(create|edit|delete))/;
  const can = useCallback((code) => {
    if (OWNER_ONLY.test(code) && !['SUPER_ADMIN', 'FRANCHISE_OWNER'].includes(admin?.role)) return false;
    return !!access?.permissions?.includes(code);
  }, [access, admin]);

  return (
    <AuthContext.Provider value={{ admin, access, can, login, loginWithLink, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() { return useContext(AuthContext); }

// ── TOAST ──────────────────────────────────────────────
const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const push = useCallback((msg, type = 'success') => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
  }, []);

  const ICONS = { success:'ti-circle-check', danger:'ti-alert-circle', info:'ti-info-circle', warning:'ti-alert-triangle' };

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="toast-wrap">
        {toasts.map(t => (
          <div key={t.id} className={`toast toast-${t.type}`}>
            <i className={`ti ${ICONS[t.type] || ICONS.info}`}></i>
            <span className="toast-msg">{t.msg}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
export function useToast() { return useContext(ToastContext); }

// ── SIDEBAR ─────────────────────────────────────────────
const SidebarContext = createContext(null);

export function SidebarProvider({ children }) {
  const [mini, setMini] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggle = () => {
    if (window.innerWidth <= 768) setMobileOpen(v => !v);
    else setMini(v => !v);
  };
  const closeMobile = () => setMobileOpen(false);
  return (
    <SidebarContext.Provider value={{ mini, mobileOpen, toggle, closeMobile }}>
      {children}
    </SidebarContext.Provider>
  );
}
export function useSidebar() { return useContext(SidebarContext); }
