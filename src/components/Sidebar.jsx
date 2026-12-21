import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth, useSidebar, PLATFORM_ROLES, ORGANIZATION_ROLES } from '../context/AppContext.jsx';

const ROLE_LABELS = { SUPER_ADMIN: 'Super Admin', SUPPORT_AGENT: 'Support Agent', FRANCHISE_OWNER: 'Franchise Owner', FRANCHISE_STAFF: 'Franchise Staff' };

function initials(name) {
  if (!name) return 'SA';
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
}

// Platform staff: deliberately minimal — Dashboard, Organization
// Management (the entry point into every franchise's own profile/
// branches/projects/roles/team), and Settings (which holds Profile and
// Change Password as tabs). Logout lives in the footer below, same as
// every other role.
const PLATFORM_NAV = [
  {
    section: 'MAIN',
    items: [
      { key: '/dashboard', label: 'Dashboard', icon: 'ti-layout-dashboard' },
    ],
  },
  {
    section: 'MANAGEMENT',
    items: [
      { key: '/franchises', label: 'Organization Management', icon: 'ti-building-community' },
    ],
  },
  {
    section: 'SYSTEM',
    items: [
      { key: '/settings', label: 'Settings', icon: 'ti-settings' },
    ],
  },
];

// Organization (franchise) accounts: direct links into the tabs of their
// own MyOrganizationPage via ?tab=, rather than one combined nav item —
// each of these is a first-class destination in the sidebar.
const ORG_NAV = [
  {
    section: 'MAIN',
    items: [
      { key: '/dashboard', label: 'Dashboard', icon: 'ti-layout-dashboard' },
    ],
  },
  {
    section: 'ORGANIZATION',
    items: [
      { key: '/organization?tab=profile',  label: 'My Franchise',        icon: 'ti-building-store' },
      { key: '/organization?tab=branches', label: 'Branches',            icon: 'ti-building-bank' },
      { key: '/organization?tab=projects', label: 'Projects',            icon: 'ti-building-skyscraper' },
      { key: '/organization?tab=roles',    label: 'Roles & Permissions', icon: 'ti-shield' },
      { key: '/organization?tab=team',     label: 'Team',                icon: 'ti-users' },
    ],
  },
  {
    section: 'SYSTEM',
    items: [
      { key: '/settings', label: 'Settings', icon: 'ti-settings' },
    ],
  },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { admin, logout } = useAuth();
  const { mini, mobileOpen, closeMobile } = useSidebar();

  const isPlatform = admin && PLATFORM_ROLES.includes(admin.role);
  const NAV = isPlatform ? PLATFORM_NAV : ORG_NAV;

  function handleNav(key) {
    navigate(key);
    closeMobile();
  }

  // Matches "/organization?tab=branches" as active against the current
  // pathname + search string combined, so each org nav item highlights
  // correctly even though they all share the /organization route.
  const currentPath = location.pathname + location.search;
  function isActive(key) {
    if (key.includes('?')) return currentPath === key;
    return location.pathname === key;
  }

  return (
    <>
      <div className={`sidebar-overlay ${mobileOpen ? 'show' : ''}`} onClick={closeMobile} />

      <aside className={`sidebar ${mini ? 'mini' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-icon">E</div>
          <div className="logo-text">Esta<span>tiq</span> <span style={{ fontSize: 11, opacity: 0.5 }}>{isPlatform ? 'Admin' : 'Org'}</span></div>
        </div>

        <nav className="sidebar-nav">
          {NAV.map(group => (
            <div key={group.section}>
              <div className="nav-section-title">{group.section}</div>
              {group.items.map(item => (
                <button
                  key={item.key}
                  className={`nav-item ${isActive(item.key) ? 'active' : ''}`}
                  onClick={() => handleNav(item.key)}
                  title={mini ? item.label : ''}
                >
                  <i className={`ti ${item.icon}`}></i>
                  <span className="nav-label">{item.label}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-admin" onClick={() => { navigate('/settings'); closeMobile(); }}>
            <div className="admin-av">{initials(admin?.name)}</div>
            <div>
              <div className="admin-name">{admin?.name || 'Admin'}</div>
              <div className="admin-role">{ROLE_LABELS[admin?.role] || admin?.role || 'Admin'}</div>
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
