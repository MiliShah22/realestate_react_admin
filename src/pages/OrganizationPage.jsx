import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ORG_TABS, CompanyProfileTab, BranchesTab, ProjectsTab, RolesTab, TeamTab } from '../components/OrganizationTabs.jsx';

/**
 * Platform-admin view: manage a SPECIFIC organization's profile, branches,
 * projects, roles, and team on its behalf. Reached via
 * Franchises -> "Manage Organization". For the organization's own
 * self-service equivalent (no :id, uses the logged-in user's own tenant),
 * see MyOrganizationPage.jsx — both share the same tab components.
 */
export default function OrganizationPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('profile');

  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={()=>navigate('/franchises')} style={{marginBottom:8}}><i className="ti ti-arrow-left"></i> Back to Franchises</button>
          <h1>Organization</h1>
          <p>Company profile, branches, projects, roles, and team structure</p>
        </div>
      </div>

      <div className="tab-bar">
        {ORG_TABS.map(t => (
          <button key={t.key} className={`tab-item ${tab===t.key?'active':''}`} onClick={()=>setTab(t.key)}>
            <i className={`ti ${t.icon}`}></i> {t.label}
          </button>
        ))}
      </div>

      {tab==='profile'  && <CompanyProfileTab tenantId={id}/>}
      {tab==='branches' && <BranchesTab tenantId={id}/>}
      {tab==='projects' && <ProjectsTab tenantId={id}/>}
      {tab==='roles'    && <RolesTab tenantId={id}/>}
      {tab==='team'     && <TeamTab tenantId={id}/>}
    </div>
  );
}
