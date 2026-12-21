import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { gql } from '../lib/api.js';
import { PROJECTS_LIST, CREATE_PROJECT, BRANCHES_LIST, TEAM_MEMBERS } from '../lib/queries.js';
import { ProjectFormModal, PROJECT_STATUSES, STATUS_BADGE, pretty } from './ProjectManagement.jsx';
import { CompanyProfileTab, BranchesTab, RolesTab, TeamTab, CITIES } from './OrgManagement.jsx';
export { CompanyProfileTab, BranchesTab, RolesTab, TeamTab, CITIES };
import { useToast, useAuth } from '../context/AppContext.jsx';

export const STAGE_BADGE = { PLANNING:'badge-navy', FOUNDATION:'badge-warning', PLINTH:'badge-warning', STRUCTURE:'badge-warning', BRICK_WORK:'badge-warning', ELECTRICAL:'badge-warning', PLASTER:'badge-warning', PAINTING:'badge-warning', POSSESSION:'badge-success', COMPLETED:'badge-success' };

export const ORG_TABS = [
  { key:'profile',  label:'Company Profile',   icon:'ti-building-store' },
  { key:'branches', label:'Branches',           icon:'ti-building-bank' },
  { key:'projects', label:'Projects',           icon:'ti-building-skyscraper' },
  { key:'roles',    label:'Roles & Permissions',icon:'ti-shield' },
  { key:'team',     label:'Team',               icon:'ti-users' },
];

/* ── Projects ── */
export function ProjectsTab({ tenantId }) {
  const toast = useToast();
  const { can } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [branches, setBranches] = useState([]);
  const [managers, setManagers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [q, setQ] = useState(''); const [status, setStatus] = useState(''); const [branchId, setBranchId] = useState(''); const [managerId, setManagerId] = useState('');
  const [sortBy, setSortBy] = useState('NEWEST');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const filter = { sortBy, ...(q ? { search: q } : {}), ...(status ? { status } : {}), ...(branchId ? { branchId } : {}), ...(managerId ? { managerId } : {}) };
      const [p, b, t] = await Promise.all([
        gql(PROJECTS_LIST, { tenantId, filter, pagination: { page:1, pageSize:100 } }),
        gql(BRANCHES_LIST, { tenantId }),
        can('users.view') ? gql(TEAM_MEMBERS, { tenantId, status: 'active', pagination: { page:1, pageSize:100 } }) : { teamMembers: { items: [] } },
      ]);
      setItems(p.projects.items); setBranches(b.branches.filter((x) => x.isActive)); setManagers(t.teamMembers.items);
    } catch (err) { toast(err.message, 'danger'); }
    finally { setLoading(false); }
  }, [tenantId, q, status, branchId, managerId, sortBy, can]);

  useEffect(() => { const h = setTimeout(load, q ? 300 : 0); return () => clearTimeout(h); }, [load]);

  async function createProject(input) {
    try {
      const data = await gql(CREATE_PROJECT, { tenantId, input });
      toast('Project created');
      setModal(false);
      navigate(`/projects/${data.createProject.id}`);
    } catch (err) { toast(err.message, 'danger'); }
  }

  return (
    <div>
      {modal && <ProjectFormModal branches={branches} managers={managers} cities={CITIES} onClose={()=>setModal(false)} onSave={createProject}/>}
      <div style={{display:'flex',gap:10,marginBottom:14,flexWrap:'wrap',alignItems:'center'}}>
        <input className="form-control" style={{maxWidth:240}} placeholder="Search name, code, locality, RERA…" value={q} onChange={e=>setQ(e.target.value)}/>
        <select className="form-control" style={{maxWidth:150}} value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{PROJECT_STATUSES.map(s=><option key={s} value={s}>{pretty(s)}</option>)}</select>
        <select className="form-control" style={{maxWidth:170}} value={branchId} onChange={e=>setBranchId(e.target.value)}><option value="">All branches</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
        {managers.length>0 && <select className="form-control" style={{maxWidth:170}} value={managerId} onChange={e=>setManagerId(e.target.value)}><option value="">Any manager</option>{managers.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select>}
        <select className="form-control" style={{maxWidth:170}} value={sortBy} onChange={e=>setSortBy(e.target.value)}><option value="NEWEST">Newest first</option><option value="NAME">Name</option><option value="START_DATE">Start date</option><option value="COMPLETION_DATE">Completion date</option></select>
        <div style={{flex:1}}/>
        {can('projects.create') && <button className="btn btn-primary btn-sm" onClick={()=>setModal(true)}><i className="ti ti-plus"></i> New Project</button>}
      </div>
      {loading && <div className="empty-state" style={{padding:32}}><i className="ti ti-loader-2" style={{animation:'spin 1s linear infinite'}}></i><p>Loading…</p></div>}
      {!loading && items.length===0 && <div className="empty-state" style={{padding:32}}><i className="ti ti-building-skyscraper"></i><p>No projects match</p></div>}
      {!loading && items.length > 0 && (
        <div className="card"><div className="table-wrap"><table className="data-table">
          <thead><tr><th>Project</th><th>Branch / Manager</th><th>Location</th><th>Status</th><th>Construction</th><th>Completion</th><th>Towers</th><th>Units</th><th></th></tr></thead>
          <tbody>
            {items.map(p => (
              <tr key={p.id} style={{cursor:'pointer'}} onClick={()=>navigate(`/projects/${p.id}`)}>
                <td className="fw">{p.name}<div style={{fontSize:11,color:'var(--text3)'}}>{p.code}{p.reraNumber ? ` · ${p.reraNumber}` : ''}</div></td>
                <td>{p.branch?.name || <span className="text-muted">Unassigned</span>}<div style={{fontSize:11,color:'var(--text3)'}}>{p.manager?.name || 'No manager'}</div></td>
                <td>{p.locality ? `${p.locality}, ` : ''}{p.city}</td>
                <td><span className={`badge ${STATUS_BADGE[p.status]||'badge-navy'}`}>{pretty(p.status)}</span> <span className={`badge ${p.isPublished?'badge-success':'badge-navy'}`}>{p.isPublished?'Live':'Draft'}</span></td>
                <td><span className={`badge ${STAGE_BADGE[p.constructionStage]||'badge-navy'}`}>{p.constructionStage.replace('_',' ')}</span> <span style={{fontSize:11}}>{p.constructionProgressPct}%</span></td>
                <td style={{fontSize:12}}>{p.expectedCompletionDate || '—'}</td>
                <td>{p.towerCount}</td><td>{p.unitCount} <span className="text-muted" style={{fontSize:11}}>({p.availableUnitCount} avail)</span></td>
                <td><i className="ti ti-chevron-right" style={{color:'var(--text3)'}}></i></td>
              </tr>
            ))}
          </tbody>
        </table></div></div>
      )}
    </div>
  );
}
