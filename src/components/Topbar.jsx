import { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSidebar, useAuth } from '../context/AppContext.jsx';

// No notifications table/query exists in the backend yet — this starts
// empty rather than showing fabricated alerts. Wire this up once a
// `notifications` type + query is added to the schema.
const NOTIFICATIONS = [];

const ROUTE_LABELS = {
  '/dashboard':    ['Dashboard'],
  '/projects':     ['Projects'],
  '/properties':   ['Properties'],
  '/users':        ['Users'],
  '/franchises':   ['Organization Management'],
  '/organization': ['My Organization'],
  '/inventory':    ['Unit Inventory'],
  '/leads':        ['Leads'],
  '/reviews':      ['Reviews'],
  '/reports':      ['Reports'],
  '/settings':     ['Settings'],
};

export default function Topbar() {
  const { toggle } = useSidebar();
  const { admin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [showNotif, setShowNotif] = useState(false);
  const [notifications, setNotifications] = useState(NOTIFICATIONS);
  const notifRef = useRef(null);

  const unread = notifications.filter(n => n.unread).length;
  const labels = ROUTE_LABELS[location.pathname] || ['Page'];

  useEffect(() => {
    function handler(e) { if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotif(false); }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  function markRead(id) {
    setNotifications(n => n.map(x => x.id === id ? { ...x, unread: false } : x));
  }

  const SI_COLORS = { 'si-green': '#e6f5ee', 'si-blue': '#e8f0ff', 'si-gold': '#fff8e6', 'si-red': '#fde8e8', 'si-navy': '#e8ebf5' };
  const SI_TEXT   = { 'si-green': '#16a34a', 'si-blue': '#2563eb', 'si-gold': '#d97706',  'si-red': '#dc2626', 'si-navy': '#0B1437' };

  return (
    <div className="topbar">
      <button className="topbar-toggle" onClick={toggle}>
        <i className="ti ti-menu-2"></i>
      </button>

      {/* Breadcrumb */}
      <div className="topbar-breadcrumb">
        <span>{admin && !['SUPER_ADMIN','SUPPORT_AGENT'].includes(admin.role) ? (admin.tenant?.name || 'Organization') : 'Admin'}</span>
        <i className="ti ti-chevron-right" style={{ fontSize: 12 }}></i>
        <span className="active">{labels[0]}</span>
      </div>

      {/* Search */}
      <div className="topbar-search">
        <i className="ti ti-search"></i>
        <input placeholder="Search anything…" />
      </div>

      <div className="topbar-right">
        {/* Notifications */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button className="topbar-icon-btn" onClick={() => setShowNotif(v => !v)}>
            <i className="ti ti-bell"></i>
            {unread > 0 && <span className="tb-notif-dot"></span>}
          </button>

          {showNotif && (
            <div className="notif-panel">
              <div className="notif-header">
                <span style={{ fontWeight: 700, fontSize: 14 }}>Notifications</span>
                {unread > 0 && (
                  <button className="btn btn-ghost btn-sm" onClick={() => setNotifications(n => n.map(x => ({ ...x, unread: false })))}>
                    Mark all read
                  </button>
                )}
              </div>
              {notifications.map(n => (
                <div key={n.id} className={`notif-item ${n.unread ? 'unread' : ''}`} onClick={() => markRead(n.id)}>
                  <div className="notif-icon" style={{ background: SI_COLORS[n.bg], color: SI_TEXT[n.bg] }}>
                    <i className={`ti ${n.icon}`}></i>
                  </div>
                  <div className="notif-text">
                    <div className="notif-title">{n.title}</div>
                    <div className="notif-sub">{n.sub} · {n.time}</div>
                  </div>
                  {n.unread && <div className="dot dot-blue" style={{ flexShrink: 0 }}></div>}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Settings shortcut */}
        <button className="topbar-icon-btn" onClick={() => navigate('/settings')}>
          <i className="ti ti-settings"></i>
        </button>

        {/* Admin badge */}
        <div
          style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 10px', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', cursor: 'pointer' }}
          onClick={() => navigate('/settings')}
        >
          <div className="avatar avatar-sm av-navy" style={{ width: 28, height: 28, fontSize: 11 }}>
            {admin?.name ? admin.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : 'SA'}
          </div>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text1)' }}>{admin?.name?.split(' ')[0] || 'Admin'}</span>
        </div>
      </div>
    </div>
  );
}
