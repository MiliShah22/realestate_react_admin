import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth, useSidebar } from '../context/AppContext.jsx';

const NAV = [
  {
    section: 'MAIN',
    items: [
      { key: '/dashboard',   label: 'Dashboard',    icon: 'ti-layout-dashboard' },
    ],
  },
  {
    section: 'MANAGEMENT',
    items: [
      { key: '/properties',  label: 'Properties',   icon: 'ti-building',       badge: 3 },
      { key: '/users',       label: 'Users',        icon: 'ti-users' },
      { key: '/franchises',  label: 'Franchises',   icon: 'ti-building-store' },
      { key: '/leads',       label: 'Leads',        icon: 'ti-user-star',      badge: 8 },
    ],
  },
  {
    section: 'CONTENT',
    items: [
      { key: '/reviews',     label: 'Reviews',      icon: 'ti-star',           badge: 2 },
      { key: '/reports',     label: 'Reports',      icon: 'ti-chart-bar' },
    ],
  },
  {
    section: 'SYSTEM',
    items: [
      { key: '/settings',    label: 'Settings',     icon: 'ti-settings' },
    ],
  },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { admin, logout } = useAuth();
  const { mini, mobileOpen, closeMobile } = useSidebar();

  function handleNav(key) {
    navigate(key);
    closeMobile();
  }

  return (
    <>
      {/* Overlay on mobile */}
      <div className={`sidebar-overlay ${mobileOpen ? 'show' : ''}`} onClick={closeMobile} />

      <aside className={`sidebar ${mini ? 'mini' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo">
          <div className="logo-icon">E</div>
          <div className="logo-text">Esta<span>tiq</span> <span style={{ fontSize: 11, opacity: 0.5 }}>Admin</span></div>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          {NAV.map(group => (
            <div key={group.section}>
              <div className="nav-section-title">{group.section}</div>
              {group.items.map(item => (
                <button
                  key={item.key}
                  className={`nav-item ${location.pathname === item.key ? 'active' : ''}`}
                  onClick={() => handleNav(item.key)}
                  title={mini ? item.label : ''}
                >
                  <i className={`ti ${item.icon}`}></i>
                  <span className="nav-label">{item.label}</span>
                  {item.badge ? <span className="nav-badge">{item.badge}</span> : null}
                </button>
              ))}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="sidebar-footer">
          <div className="sidebar-admin" onClick={() => { navigate('/settings'); closeMobile(); }}>
            <div className="admin-av">{admin?.avatar || 'SA'}</div>
            <div>
              <div className="admin-name">{admin?.name || 'Admin'}</div>
              <div className="admin-role">{admin?.role || 'Super Admin'}</div>
            </div>
          </div>
          <button
            className="nav-item"
            style={{ marginTop: 4, color: '#e84040' }}
            onClick={() => { logout(); navigate('/login'); }}
            title={mini ? 'Logout' : ''}
          >
            <i className="ti ti-logout"></i>
            <span className="nav-label">Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
