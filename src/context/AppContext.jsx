import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ADMIN_CREDENTIALS } from '../data/data.js';

// ── AUTH ──────────────────────────────────────────────
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const s = localStorage.getItem('estatiq_admin');
    if (s) { try { setAdmin(JSON.parse(s)); } catch {} }
    setLoading(false);
  }, []);

  function login(data) {
    setAdmin(data);
    localStorage.setItem('estatiq_admin', JSON.stringify(data));
  }
  function logout() {
    setAdmin(null);
    localStorage.removeItem('estatiq_admin');
  }

  return (
    <AuthContext.Provider value={{ admin, login, logout, loading }}>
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
