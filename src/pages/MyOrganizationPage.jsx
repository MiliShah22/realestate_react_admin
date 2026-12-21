import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AppContext.jsx';
import { ORG_TABS, CompanyProfileTab, BranchesTab, ProjectsTab, RolesTab, TeamTab } from '../components/OrganizationTabs.jsx';

/**
 * Self-service view for a Franchise Owner/Staff logging into their own
 * organization — same tabs as OrganizationPage.jsx (the platform-admin
 * "manage on behalf of" view), just scoped to admin.tenant.id instead of
 * a route param, and with no "back to Franchises" (a franchise account
 * can't see that page). Sidebar links directly to a specific tab via
 * ?tab=branches etc., so this reads/writes that query param instead of
 * plain local state.
 */
export default function MyOrganizationPage() {
  const { admin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') || 'profile');
  const tenantId = admin?.tenant?.id;

  useEffect(() => {
    const fromUrl = searchParams.get('tab');
    if (fromUrl && fromUrl !== tab) setTab(fromUrl);
  }, [searchParams]);

  function changeTab(key) {
    setTab(key);
    setSearchParams({ tab: key });
  }

  if (!tenantId) {
    return (
      <div className="empty-state" style={{padding:60}}>
        <i className="ti ti-alert-circle"></i>
        <p>No organization is linked to this account.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{admin.tenant.name}</h1>
          <p>Company profile, branches, projects, roles, and team structure</p>
        </div>
      </div>

      <div className="tab-bar">
        {ORG_TABS.map(t => (
          <button key={t.key} className={`tab-item ${tab===t.key?'active':''}`} onClick={()=>changeTab(t.key)}>
            <i className={`ti ${t.icon}`}></i> {t.label}
          </button>
        ))}
      </div>

      {tab==='profile'  && <CompanyProfileTab tenantId={tenantId}/>}
      {tab==='branches' && <BranchesTab tenantId={tenantId}/>}
      {tab==='projects' && <ProjectsTab tenantId={tenantId}/>}
      {tab==='roles'    && <RolesTab tenantId={tenantId}/>}
      {tab==='team'     && <TeamTab tenantId={tenantId}/>}
    </div>
  );
}
