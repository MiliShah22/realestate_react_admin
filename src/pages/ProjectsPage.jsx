import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { gql } from '../lib/api.js';
import { PROJECTS_LIST } from '../lib/queries.js';
import { useToast } from '../context/AppContext.jsx';

const STAGE_BADGE = { PLANNING:'badge-navy', FOUNDATION:'badge-warning', PLINTH:'badge-warning', STRUCTURE:'badge-warning', BRICK_WORK:'badge-warning', ELECTRICAL:'badge-warning', PLASTER:'badge-warning', PAINTING:'badge-warning', POSSESSION:'badge-success', COMPLETED:'badge-success' };

/**
 * Cross-organization "all projects" browse view for platform admin.
 * Creation deliberately lives under Franchises → Manage Organization →
 * Projects instead of here — every project must belong to a specific
 * branch/franchise within one organization, so it needs that context to
 * create correctly. This page is read-only navigation into project detail.
 */
export default function ProjectsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await gql(PROJECTS_LIST, { filter: { ...(search ? { search } : {}), ...(status ? { status } : {}) }, pagination: { page:1, pageSize: 50 } });
      setItems(data.projects.items);
      setTotalCount(data.projects.pageInfo.totalCount);
    } catch (err) {
      toast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <div className="page-header">
        <div><h1>Projects</h1><p>All projects across every organization — click into one to manage its towers &amp; units</p></div>
        <div className="page-header-actions">
          <button className="btn btn-outline" onClick={()=>navigate('/franchises')}><i className="ti ti-building-store"></i> Create via Organization</button>
        </div>
      </div>

      <div className="grid-4 mb-20">
        <div className="card" style={{padding:'16px 20px'}}><div className="stat-num" style={{fontSize:22}}>{totalCount}</div><div className="stat-label">Total Projects</div></div>
        <div className="card" style={{padding:'16px 20px'}}><div className="stat-num" style={{fontSize:22}}>{items.filter(p=>p.isPublished).length}</div><div className="stat-label">Published</div></div>
        <div className="card" style={{padding:'16px 20px'}}><div className="stat-num" style={{fontSize:22}}>{items.reduce((s,p)=>s+p.unitCount,0)}</div><div className="stat-label">Total Units</div></div>
        <div className="card" style={{padding:'16px 20px'}}><div className="stat-num" style={{fontSize:22}}>{items.reduce((s,p)=>s+p.availableUnitCount,0)}</div><div className="stat-label">Available Units</div></div>
      </div>

      <div className="search-filter-bar">
        <div className="input-icon-wrap" style={{flex:1,maxWidth:320}}>
          <i className="ti ti-search"></i>
          <input className="form-control" placeholder="Search name, code, RERA…" value={search} onChange={e=>setSearch(e.target.value)}/>
        </div>
        <select className="form-control" style={{maxWidth:170}} value={status} onChange={e=>setStatus(e.target.value)}>
          <option value="">All statuses</option>{['PLANNING','UPCOMING','ONGOING','ON_HOLD','COMPLETED','CANCELLED'].map(s=><option key={s} value={s}>{s.replace('_',' ')}</option>)}
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Project</th><th>Organization</th><th>Branch</th><th>Location</th><th>Construction</th><th>Units</th><th>Available</th><th>Sold</th><th>Published</th><th></th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={10}><div className="empty-state"><i className="ti ti-loader-2" style={{animation:'spin 1s linear infinite'}}></i><p>Loading…</p></div></td></tr>}
              {!loading && items.length===0 && <tr><td colSpan={10}><div className="empty-state"><i className="ti ti-building-skyscraper"></i><p>No projects yet — create one from an organization's page</p></div></td></tr>}
              {!loading && items.map(p=>(
                <tr key={p.id} style={{cursor:'pointer'}} onClick={()=>navigate(`/projects/${p.id}`)}>
                  <td className="fw">{p.name}<div style={{fontSize:11,color:'var(--text3)'}}>{p.code}</div></td>
                  <td>{p.tenant?.name || '—'}</td>
                  <td>{p.branch?.name || <span className="text-muted">Unassigned</span>}</td>
                  <td>{p.locality ? `${p.locality}, ` : ''}{p.city}</td>
                  <td>
                    <span className={`badge ${STAGE_BADGE[p.constructionStage]||'badge-navy'}`}>{p.constructionStage.replace('_',' ')}</span>
                    <div className="progress" style={{marginTop:4,width:100}}><div className="progress-fill" style={{width:`${p.constructionProgressPct}%`,background:'var(--primary)'}}></div></div>
                  </td>
                  <td>{p.unitCount}</td>
                  <td>{p.availableUnitCount}</td>
                  <td>{p.soldUnitCount}</td>
                  <td><span className={`badge ${p.isPublished?'badge-success':'badge-navy'}`}>{p.isPublished?'Published':'Draft'}</span></td>
                  <td><i className="ti ti-chevron-right" style={{color:'var(--text3)'}}></i></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
