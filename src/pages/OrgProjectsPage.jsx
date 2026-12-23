import { useAuth } from '../context/AppContext.jsx';
import { ProjectsTab } from '../components/OrganizationTabs.jsx';

/** An organization's own project list (the platform admin reaches projects via Organization Management). */
export default function OrgProjectsPage() {
  const { admin } = useAuth();
  if (!admin?.tenant?.id) return <div className="empty-state" style={{ padding: 60 }}><p>No organization is linked to this account.</p></div>;
  return (
    <div>
      <div className="page-header"><div><h1>Projects</h1><p>All projects of {admin.tenant.name}</p></div></div>
      <ProjectsTab tenantId={admin.tenant.id} />
    </div>
  );
}
