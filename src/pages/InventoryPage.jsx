import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { gql } from '../lib/api.js';
import { PROJECTS_LIST, TENANTS_LIST } from '../lib/queries.js';
import { useAuth, useToast, PLATFORM_ROLES } from '../context/AppContext.jsx';
import { InventoryPanel } from '../components/Inventory.jsx';
import { Spinner } from '../components/ProjectManagement.jsx';

/** Company-wide entry to the unit inventory: pick one of your projects, then work the visual inventory. */
export default function InventoryPage() {
  const { admin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [projects, setProjects] = useState(null);
  const projectId = params.get('project') || '';
  const isPlatform = PLATFORM_ROLES.includes(admin?.role);
  const [companies, setCompanies] = useState([]);
  const companyId = isPlatform ? (params.get('company') || '') : admin?.tenant?.id;

  useEffect(() => {
    if (isPlatform) gql(TENANTS_LIST, { pagination: { page: 1, pageSize: 100 } }).then((d) => setCompanies(d.tenants.items)).catch(() => {});
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setProjects(null);
    gql(PROJECTS_LIST, { tenantId: companyId || undefined, filter: { sortBy: 'NAME' }, pagination: { page: 1, pageSize: 100 } })
      .then((d) => {
        setProjects(d.projects.items);
        const cur = params.get('project');
        if (!d.projects.items.some((p) => p.id === cur)) {
          const next = new URLSearchParams(params);
          if (d.projects.items.length) next.set('project', d.projects.items[0].id); else next.delete('project');
          setParams(next, { replace: true });
        }
      })
      .catch((e) => { toast(e.message, 'danger'); setProjects([]); });
  }, [companyId]);   // eslint-disable-line react-hooks/exhaustive-deps

  if (!projects) return <Spinner />;
  return (
    <div>
      <div className="page-header">
        <div><h1>Inventory</h1><p>Unit availability, pricing and status across {isPlatform ? 'all companies' : `${admin?.tenant?.name || 'your company'}'s projects`}</p></div>
        <div className="page-header-actions" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {isPlatform && (
            <select className="form-control" style={{ minWidth: 200 }} value={companyId} onChange={(e) => { const n = new URLSearchParams(); if (e.target.value) n.set('company', e.target.value); setParams(n); }}>
              <option value="">All companies</option>
              {companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          )}
          <select className="form-control" style={{ minWidth: 240 }} value={projectId} onChange={(e) => { const n = new URLSearchParams(params); n.set('project', e.target.value); setParams(n); }}>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}{p.code ? ` (${p.code})` : ''}{isPlatform && !companyId && p.tenant ? ` — ${p.tenant.name}` : ''}</option>)}
          </select>
          {projectId && <button className="btn btn-outline btn-sm" onClick={() => navigate(`/projects/${projectId}`)}><i className="ti ti-building-skyscraper"></i> Project</button>}
        </div>
      </div>
      {projects.length === 0 && <div className="empty-state"><i className="ti ti-building-skyscraper"></i><p>No projects yet. Create a project first, then add towers, floors and units.</p>
        <button className="btn btn-primary btn-sm" onClick={() => navigate('/projects')}>Go to projects</button></div>}
      {projectId && <InventoryPanel key={projectId} projectId={projectId} />}
    </div>
  );
}
