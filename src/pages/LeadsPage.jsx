import { useState, useEffect, useCallback } from 'react';
import { gql } from '../lib/api.js';
import { LEADS_LIST, LEAD_STATS, UPDATE_LEAD_STATUS, DELETE_LEAD } from '../lib/queries.js';
import { useToast } from '../context/AppContext.jsx';

const STATUS_BADGE = { NEW:'badge-info', CONTACTED:'badge-warning', FOLLOW_UP:'badge-warning', CONVERTED:'badge-success', LOST:'badge-danger' };
const STATUS_OPTS = ['NEW','CONTACTED','FOLLOW_UP','CONVERTED','LOST'];

export default function LeadsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState({ total:0, new:0, contacted:0, followUp:0, converted:0, lost:0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusF, setStatusF] = useState('all');
  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const filter = {};
      if (search) filter.search = search;
      const effectiveStatus = tab !== 'all' ? tab : (statusF !== 'all' ? statusF : undefined);
      if (effectiveStatus) filter.status = effectiveStatus;

      const [list, s] = await Promise.all([
        gql(LEADS_LIST, { filter, pagination: { page, pageSize } }),
        gql(LEAD_STATS),
      ]);
      setItems(list.leads.items);
      setTotalCount(list.leads.pageInfo.totalCount);
      setStats(s.leadStats);
    } catch (err) {
      toast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  }, [search, statusF, tab, page]);

  useEffect(() => { load(); }, [load]);

  async function changeStatus(id, status) {
    try { await gql(UPDATE_LEAD_STATUS, { id, status }); toast(`Lead status → ${status}`); load(); }
    catch (err) { toast(err.message, 'danger'); }
  }
  async function del(id) {
    if (!confirm('Delete this lead?')) return;
    try { await gql(DELETE_LEAD, { id }); toast('Lead deleted', 'danger'); load(); }
    catch (err) { toast(err.message, 'danger'); }
  }

  const counts = { all: stats.total, NEW: stats.new, CONTACTED: stats.contacted, FOLLOW_UP: stats.followUp, CONVERTED: stats.converted, LOST: stats.lost };

  return (
    <div>
      <div className="page-header">
        <div><h1>Leads</h1><p>{stats.total} total leads across all franchises</p></div>
      </div>

      <div className="tab-bar">
        {Object.entries(counts).map(([k,v]) => (
          <button key={k} className={`tab-item ${tab===k?'active':''}`} onClick={()=>{setTab(k);setPage(1);}}>
            {k.charAt(0)+k.slice(1).toLowerCase().replace('_',' ')} <span style={{marginLeft:4,background:'var(--bg)',padding:'1px 6px',borderRadius:10,fontSize:11}}>{v}</span>
          </button>
        ))}
      </div>

      <div className="grid-4 mb-20" style={{gridTemplateColumns:'repeat(5,1fr)'}}>
        {[
          {label:'Total Leads',    val:stats.total,                      color:'si-primary'},
          {label:'New',            val:stats.new,                        color:'si-blue'},
          {label:'In Progress',    val:stats.contacted + stats.followUp, color:'si-gold'},
          {label:'Converted',      val:stats.converted,                  color:'si-green'},
          {label:'Lost',           val:stats.lost,                       color:'si-red'},
        ].map(s => (
          <div className="stat-card" key={s.label} style={{padding:'14px 16px'}}>
            <div className="stat-num" style={{fontSize:22}}>{s.val}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="search-filter-bar">
        <div className="input-icon-wrap" style={{flex:1,maxWidth:320}}>
          <i className="ti ti-search"></i>
          <input className="form-control" placeholder="Search by name, email…" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/>
        </div>
        <select className="form-control" style={{width:160}} value={statusF} onChange={e=>{setStatusF(e.target.value);setPage(1);}}>
          <option value="all">All Statuses</option>
          {STATUS_OPTS.map(s=><option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Customer</th><th>Property</th><th>Budget</th><th>Agent</th><th>Source</th><th>Date</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={8}><div className="empty-state"><i className="ti ti-loader-2" style={{animation:'spin 1s linear infinite'}}></i><p>Loading…</p></div></td></tr>}
              {!loading && items.length === 0 && (
                <tr><td colSpan={8}><div className="empty-state"><i className="ti ti-user-search"></i><p>No leads found</p></div></td></tr>
              )}
              {!loading && items.map(l => (
                <tr key={l.id}>
                  <td>
                    <div style={{display:'flex',alignItems:'center',gap:8}}>
                      <div className="avatar avatar-sm av-primary">{l.contactName.charAt(0)}</div>
                      <div>
                        <div className="fw">{l.contactName}</div>
                        <div className="text-muted">{l.contactEmail || l.contactPhone}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="fw">{l.property?.title || '—'}</div>
                    <div className="text-muted">{l.city}</div>
                  </td>
                  <td style={{fontWeight:700}}>{l.budgetLabel || '—'}</td>
                  <td>{l.assignedAgent?.name || '—'}</td>
                  <td><span className="badge badge-navy">{l.source}</span></td>
                  <td className="text-muted">{new Date(l.createdAt).toLocaleDateString()}</td>
                  <td>
                    <select className={`badge ${STATUS_BADGE[l.status]}`} value={l.status}
                      onChange={e=>changeStatus(l.id,e.target.value)}
                      style={{border:'none',cursor:'pointer',fontWeight:600,fontSize:11,background:'transparent',padding:'3px 6px'}}>
                      {STATUS_OPTS.map(s=><option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td>
                    <button className="btn btn-ghost btn-sm btn-icon" style={{color:'var(--danger)'}} onClick={()=>del(l.id)} title="Delete"><i className="ti ti-trash"></i></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card-footer" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <span className="text-muted">Showing {items.length} of {totalCount} leads</span>
          <div style={{display:'flex',gap:6}}>
            <button className="btn btn-outline btn-sm" disabled={page===1} onClick={()=>setPage(p=>p-1)}>← Prev</button>
            <button className="btn btn-primary btn-sm">{page}</button>
            <button className="btn btn-outline btn-sm" disabled={page*pageSize>=totalCount} onClick={()=>setPage(p=>p+1)}>Next →</button>
          </div>
        </div>
      </div>
    </div>
  );
}
