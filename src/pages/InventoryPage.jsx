import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { gql } from '../lib/api.js';
import { PROJECTS_LIST } from '../lib/queries.js';
import { useAuth, useToast } from '../context/AppContext.jsx';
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

  useEffect(() => {
    gql(PROJECTS_LIST, { tenantId: admin?.tenant?.id, filter: { sortBy: 'NAME' }, pagination: { page: 1, pageSize: 100 } })
      .then((d) => {
        setProjects(d.projects.items);
        if (!params.get('project') && d.projects.items.length) setParams({ project: d.projects.items[0].id }, { replace: true });
      })
      .catch((e) => { toast(e.message, 'danger'); setProjects([]); });
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  if (!projects) return <Spinner />;
  return (
    <div>
      <div className="page-header">
        <div><h1>Inventory</h1><p>Unit availability, pricing and status across {admin?.tenant?.name || 'your company'}'s projects</p></div>
        <div className="page-header-actions" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select className="form-control" style={{ minWidth: 240 }} value={projectId} onChange={(e) => setParams({ project: e.target.value })}>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.name}{p.code ? ` (${p.code})` : ''}</option>)}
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
