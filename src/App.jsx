import CrmPage from './pages/CrmPage.jsx';
import KycPage, { KycReviewsPage } from './pages/KycPage.jsx';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, ToastProvider, SidebarProvider, useAuth, PLATFORM_ROLES, ORGANIZATION_ROLES } from './context/AppContext.jsx';
import Layout from './components/Layout.jsx';
import LoginPage       from './pages/LoginPage.jsx';
import TeamLinkLoginPage from './pages/TeamLinkLoginPage.jsx';
import InvitePage from './pages/InvitePage.jsx';
import DashboardPage   from './pages/DashboardPage.jsx';
import PropertiesPage  from './pages/PropertiesPage.jsx';
import ProjectsPage     from './pages/ProjectsPage.jsx';
import ProjectDetailPage from './pages/ProjectDetailPage.jsx';
import OrganizationPage  from './pages/OrganizationPage.jsx';
import MyOrganizationPage from './pages/MyOrganizationPage.jsx';
import OrgProjectsPage from './pages/OrgProjectsPage.jsx';
import InventoryPage from './pages/InventoryPage.jsx';
import UsersPage       from './pages/UsersPage.jsx';
import FranchisesPage  from './pages/FranchisesPage.jsx';
import LeadsPage       from './pages/LeadsPage.jsx';
import ReviewsPage     from './pages/ReviewsPage.jsx';
import ReportsPage     from './pages/ReportsPage.jsx';
import SettingsPage    from './pages/SettingsPage.jsx';

/**
 * `roles`, when passed, restricts this route to those account roles —
 * anyone else logged in gets bounced to their own default landing page
 * instead of a broken screen full of FORBIDDEN errors from the API.
 * Server-side requireRole() is still the actual security boundary; this
 * is purely a UX guard so the wrong role never even sees the page.
 */
function Guard({ children, roles }) {
  const { admin, loading } = useAuth();
  if (loading) return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)' }}>
      <div style={{ textAlign:'center', color:'var(--text3)' }}>
        <i className="ti ti-loader-2" style={{ fontSize:32, display:'block', marginBottom:8, animation:'spin 1s linear infinite', color:'var(--primary)' }}></i>
        <p style={{ fontSize:13 }}>Loading…</p>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
  if (!admin) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(admin.role)) return <Navigate to="/dashboard" replace />;
  return children;
}

function ProjectsRoute() {
  const { admin } = useAuth();
  return PLATFORM_ROLES.includes(admin.role) ? <ProjectsPage /> : <OrgProjectsPage />;
}

function AdminRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/t/:slug" element={<TeamLinkLoginPage />} />
      <Route path="/invite/:token" element={<InvitePage />} />
      <Route path="/dashboard"  element={<Guard><Layout><DashboardPage  /></Layout></Guard>} />
      <Route path="/settings"   element={<Guard><Layout><SettingsPage   /></Layout></Guard>} />

      {/* Platform-admin only */}
      <Route path="/franchises" element={<Guard roles={PLATFORM_ROLES}><Layout><FranchisesPage /></Layout></Guard>} />
      <Route path="/franchises/:id/organization" element={<Guard roles={PLATFORM_ROLES}><Layout><OrganizationPage /></Layout></Guard>} />
      <Route path="/users"      element={<Guard roles={PLATFORM_ROLES}><Layout><UsersPage      /></Layout></Guard>} />
      <Route path="/reviews"    element={<Guard roles={PLATFORM_ROLES}><Layout><ReviewsPage    /></Layout></Guard>} />

      {/* Shared by platform staff and organizations: the API scopes every query to the caller's company
          (row-level security) and enforces the permission, so an organization only ever sees its own data. */}
      <Route path="/kyc" element={<Guard roles={['FRANCHISE_OWNER']}><Layout><KycPage /></Layout></Guard>} />
      <Route path="/kyc-reviews" element={<Guard roles={PLATFORM_ROLES}><Layout><KycReviewsPage /></Layout></Guard>} />
      <Route path="/properties" element={<Guard><Layout><PropertiesPage /></Layout></Guard>} />
      <Route path="/leads"      element={<Guard><Layout><CrmPage /></Layout></Guard>} />
      <Route path="/reports"    element={<Guard><Layout><ReportsPage    /></Layout></Guard>} />
      <Route path="/projects"   element={<Guard><Layout><ProjectsRoute /></Layout></Guard>} />

      {/* Organization workspace */}
      <Route path="/inventory"  element={<Guard><Layout><InventoryPage /></Layout></Guard>} />

      {/* Organization (franchise) self-service */}
      <Route path="/organization" element={<Guard><Layout><MyOrganizationPage /></Layout></Guard>} />

      {/* Shared: a project's own RLS scoping means both platform admin and
          the owning organization can open it — no role restriction needed. */}
      <Route path="/projects/:id" element={<Guard><Layout><ProjectDetailPage /></Layout></Guard>} />

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <SidebarProvider>
          <AdminRoutes />
        </SidebarProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
