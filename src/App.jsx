import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, ToastProvider, SidebarProvider, useAuth } from './context/AppContext.jsx';
import Layout from './components/Layout.jsx';
import LoginPage       from './pages/LoginPage.jsx';
import DashboardPage   from './pages/DashboardPage.jsx';
import PropertiesPage  from './pages/PropertiesPage.jsx';
import UsersPage       from './pages/UsersPage.jsx';
import FranchisesPage  from './pages/FranchisesPage.jsx';
import LeadsPage       from './pages/LeadsPage.jsx';
import ReviewsPage     from './pages/ReviewsPage.jsx';
import ReportsPage     from './pages/ReportsPage.jsx';
import SettingsPage    from './pages/SettingsPage.jsx';

function Guard({ children }) {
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
  return children;
}

function AdminRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/dashboard"  element={<Guard><Layout><DashboardPage  /></Layout></Guard>} />
      <Route path="/properties" element={<Guard><Layout><PropertiesPage /></Layout></Guard>} />
      <Route path="/users"      element={<Guard><Layout><UsersPage      /></Layout></Guard>} />
      <Route path="/franchises" element={<Guard><Layout><FranchisesPage /></Layout></Guard>} />
      <Route path="/leads"      element={<Guard><Layout><LeadsPage      /></Layout></Guard>} />
      <Route path="/reviews"    element={<Guard><Layout><ReviewsPage    /></Layout></Guard>} />
      <Route path="/reports"    element={<Guard><Layout><ReportsPage    /></Layout></Guard>} />
      <Route path="/settings"   element={<Guard><Layout><SettingsPage   /></Layout></Guard>} />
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
