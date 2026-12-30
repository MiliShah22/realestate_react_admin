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
  { section: 'MAIN', items: [{ key: '/dashboard', label: 'Dashboard', icon: 'ti-layout-dashboard' }] },
  {
    section: 'PLATFORM',
    items: [
      { key: '/franchises', label: 'Organization Management', icon: 'ti-building-community' },
      { key: '/kyc-reviews', label: 'KYC Reviews',            icon: 'ti-shield-check' },
      { key: '/users',      label: 'Users',                   icon: 'ti-users' },
      { key: '/reviews',    label: 'Reviews',                 icon: 'ti-message-star' },
    ],
  },
  {
    section: 'REAL ESTATE',
    items: [
      { key: '/projects',   label: 'Projects',          icon: 'ti-building-skyscraper', perm: 'projects.view' },
      { key: '/inventory',  label: 'Unit Inventory',    icon: 'ti-layout-grid',         perm: 'inventory.view' },
      { key: '/leads',      label: 'CRM',               icon: 'ti-users-group',         perm: 'leads.view' },
      { key: '/properties', label: 'Property Listings', icon: 'ti-home',                perm: 'properties.view' },
      { key: '/reports',    label: 'Reports',           icon: 'ti-chart-bar',           perm: 'reports.view' },
    ],
  },
  { section: 'SYSTEM', items: [{ key: '/settings', label: 'Settings', icon: 'ti-settings' }] },
];

// Organization (franchise) accounts manage everything for THEIR company from here. Items are
// hidden when the account's role lacks the module's `view` permission (the API enforces it anyway).
const ORG_NAV = [
  { section: 'MAIN', items: [{ key: '/dashboard', label: 'Dashboard', icon: 'ti-layout-dashboard' }] },
  {
    section: 'REAL ESTATE',
    items: [
      { key: '/projects',   label: 'Projects',          icon: 'ti-building-skyscraper', perm: 'projects.view' },
      { key: '/inventory',  label: 'Unit Inventory',    icon: 'ti-layout-grid',         perm: 'inventory.view' },
      { key: '/leads',      label: 'CRM',               icon: 'ti-users-group',         perm: 'leads.view' },
      { key: '/properties', label: 'Property Listings', icon: 'ti-home',                perm: 'properties.view' },
      { key: '/reports',    label: 'Reports',           icon: 'ti-chart-bar',           perm: 'reports.view' },
    ],
  },
  {
    section: 'ORGANIZATION',
    items: [
      { key: '/kyc', label: 'KYC Verification', icon: 'ti-shield-check', ownerOnly: true },
      { key: '/organization?tab=profile',  label: 'Company Profile',     icon: 'ti-building-store', perm: 'company.view' },
      { key: '/organization?tab=branches', label: 'Cities',            icon: 'ti-building-bank',  perm: 'branches.view' },
      { key: '/organization?tab=roles',    label: 'Roles & Permissions', icon: 'ti-shield',         perm: 'roles.view' },
      { key: '/organization?tab=team',     label: 'Team',                icon: 'ti-users',          perm: 'users.view' },
    ],
  },
  { section: 'SYSTEM', items: [{ key: '/settings', label: 'Settings', icon: 'ti-settings' }] },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { admin, logout, can } = useAuth();
  const { mini, mobileOpen, closeMobile } = useSidebar();

  const isPlatform = admin && PLATFORM_ROLES.includes(admin.role);
  const NAV = (isPlatform ? PLATFORM_NAV : ORG_NAV)
    .map((g) => ({ ...g, items: g.items.filter((i) => (!i.perm || can(i.perm)) && (!i.ownerOnly || admin?.role === 'FRANCHISE_OWNER')) }))
    .filter((g) => g.items.length);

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
        {!isPlatform && admin?.tenant?.name && !mini && (
          <div style={{ padding: '8px 16px 4px', fontSize: 12, color: 'rgba(255,255,255,.75)' }} title="Signed in to organization">
            <i className="ti ti-building-community" style={{ marginRight: 6 }}></i>{admin.tenant.name}
          </div>
        )}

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
