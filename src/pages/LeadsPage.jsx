import { useState, useMemo } from 'react';
import { LEADS } from '../data/data.js';
import { useToast } from '../context/AppContext.jsx';

const STATUS_BADGE = { new:'badge-info', contacted:'badge-warning', 'follow-up':'badge-warning', converted:'badge-success', lost:'badge-danger' };
const STATUS_OPTS = ['new','contacted','follow-up','converted','lost'];

function LeadModal({ lead, onClose, onSave }) {
  const [form, setForm] = useState({ ...lead });
  const set = (k,v) => setForm(f => ({...f,[k]:v}));
  return (
    <div className="modal-overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{lead.id ? 'Edit Lead' : 'Add Lead'}</span>
          <button className="modal-close" onClick={onClose}><i className="ti ti-x"></i></button>
        </div>
        <div className="modal-body">
          <div className="grid-2" style={{gap:14}}>
            <div className="form-group"><label className="form-label">Customer Name</label><input className="form-control" value={form.name||''} onChange={e=>set('name',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Email</label><input className="form-control" type="email" value={form.email||''} onChange={e=>set('email',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Phone</label><input className="form-control" value={form.phone||''} onChange={e=>set('phone',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">City</label><select className="form-control" value={form.city||''} onChange={e=>set('city',e.target.value)}>{['Bengaluru','Mumbai','Delhi','Pune','Hyderabad','Chennai','Gurugram'].map(c=><option key={c}>{c}</option>)}</select></div>
            <div className="form-group" style={{gridColumn:'1/-1'}}><label className="form-label">Property Interest</label><input className="form-control" value={form.property||''} onChange={e=>set('property',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Budget</label><input className="form-control" value={form.budget||''} onChange={e=>set('budget',e.target.value)} placeholder="e.g. ₹1.2Cr"/></div>
            <div className="form-group"><label className="form-label">Status</label><select className="form-control" value={form.status||'new'} onChange={e=>set('status',e.target.value)}>{STATUS_OPTS.map(s=><option key={s}>{s}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Assigned Agent</label><input className="form-control" value={form.agent||''} onChange={e=>set('agent',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Source</label><select className="form-control" value={form.source||'Search'} onChange={e=>set('source',e.target.value)}>{['Search','Direct','Referral','Ad','Social'].map(s=><option key={s}>{s}</option>)}</select></div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={() => onSave(form)}>Save Lead</button>
        </div>
      </div>
    </div>
  );
}

export default function LeadsPage() {
  const toast = useToast();
  const [leads, setLeads] = useState(LEADS);
  const [search, setSearch] = useState('');
  const [statusF, setStatusF] = useState('all');
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState([]);
  const [tab, setTab] = useState('all');

  const filtered = useMemo(() => leads.filter(l => {
    const q = search.toLowerCase();
    const matchQ = !q || l.name.toLowerCase().includes(q) || l.property.toLowerCase().includes(q) || l.email.toLowerCase().includes(q);
    const matchS = statusF === 'all' || l.status === statusF;
    const matchT = tab === 'all' || l.status === tab;
    return matchQ && matchS && matchT;
  }), [leads, search, statusF, tab]);

  function save(form) {
    if (form.id) {
      setLeads(l => l.map(x => x.id===form.id ? form : x));
      toast('Lead updated successfully');
    } else {
      setLeads(l => [...l, { ...form, id: Date.now(), date: new Date().toLocaleDateString() }]);
      toast('Lead added successfully');
    }
    setModal(null);
  }

  function del(id) {
    if (!confirm('Delete this lead?')) return;
    setLeads(l => l.filter(x => x.id !== id));
    toast('Lead deleted', 'danger');
  }

  function bulkDelete() {
    if (!confirm(`Delete ${selected.length} leads?`)) return;
    setLeads(l => l.filter(x => !selected.includes(x.id)));
    setSelected([]);
    toast(`${selected.length} leads deleted`, 'danger');
  }

  function changeStatus(id, status) {
    setLeads(l => l.map(x => x.id===id ? {...x, status} : x));
    toast(`Lead status → ${status}`);
  }

  function toggleSelect(id) {
    setSelected(s => s.includes(id) ? s.filter(x=>x!==id) : [...s, id]);
  }

  const counts = { all:leads.length, new:leads.filter(l=>l.status==='new').length, contacted:leads.filter(l=>l.status==='contacted').length, 'follow-up':leads.filter(l=>l.status==='follow-up').length, converted:leads.filter(l=>l.status==='converted').length, lost:leads.filter(l=>l.status==='lost').length };

  return (
    <div>
      <div className="page-header">
        <div><h1>Leads</h1><p>{leads.length} total leads across all agents</p></div>
        <div className="page-header-actions">
          {selected.length > 0 && <button className="btn btn-danger btn-sm" onClick={bulkDelete}><i className="ti ti-trash"></i> Delete ({selected.length})</button>}
          <button className="btn btn-primary" onClick={() => setModal({ name:'',email:'',phone:'',city:'Bengaluru',property:'',budget:'',status:'new',agent:'',source:'Search',date:new Date().toLocaleDateString() })}>
            <i className="ti ti-plus"></i> Add Lead
          </button>
        </div>
      </div>

      {/* Status Tab Bar */}
      <div className="tab-bar">
        {Object.entries(counts).map(([k,v]) => (
          <button key={k} className={`tab-item ${tab===k?'active':''}`} onClick={()=>setTab(k)}>
            {k.charAt(0).toUpperCase()+k.slice(1)} <span style={{marginLeft:4,background:'var(--bg)',padding:'1px 6px',borderRadius:10,fontSize:11}}>{v}</span>
          </button>
        ))}
      </div>

      {/* Stats Row */}
      <div className="grid-4 mb-20" style={{gridTemplateColumns:'repeat(5,1fr)'}}>
        {[
          {label:'Total Leads',    val:leads.length,                             color:'si-primary'},
          {label:'New',            val:counts.new,                               color:'si-blue'},
          {label:'In Progress',    val:counts.contacted + counts['follow-up'],   color:'si-gold'},
          {label:'Converted',      val:counts.converted,                         color:'si-green'},
          {label:'Lost',           val:counts.lost,                              color:'si-red'},
        ].map(s => (
          <div className="stat-card" key={s.label} style={{padding:'14px 16px'}}>
            <div className="stat-num" style={{fontSize:22}}>{s.val}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="search-filter-bar">
        <div className="input-icon-wrap" style={{flex:1,maxWidth:320}}>
          <i className="ti ti-search"></i>
          <input className="form-control" placeholder="Search by name, property, email…" value={search} onChange={e=>setSearch(e.target.value)}/>
        </div>
        <select className="form-control" style={{width:160}} value={statusF} onChange={e=>setStatusF(e.target.value)}>
          <option value="all">All Statuses</option>
          {STATUS_OPTS.map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
        </select>
        <button className="btn btn-outline btn-sm"><i className="ti ti-filter"></i> More Filters</button>
        <button className="btn btn-outline btn-sm"><i className="ti ti-download"></i> Export</button>
      </div>

      {/* Table */}
      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th><input type="checkbox" onChange={e => setSelected(e.target.checked ? filtered.map(l=>l.id) : [])}/></th>
                <th>Customer</th><th>Property</th><th>Budget</th><th>Agent</th><th>Source</th><th>Date</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={9}><div className="empty-state"><i className="ti ti-user-search"></i><p>No leads found</p></div></td></tr>
              )}
              {filtered.map(l => (
                <tr key={l.id}>
                  <td><input type="checkbox" checked={selected.includes(l.id)} onChange={()=>toggleSelect(l.id)}/></td>
                  <td>
                    <div style={{display:'flex',alignItems:'center',gap:8}}>
                      <div className="avatar avatar-sm av-primary">{l.name.charAt(0)}</div>
                      <div>
                        <div className="fw">{l.name}</div>
                        <div className="text-muted">{l.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div className="fw">{l.property}</div>
                    <div className="text-muted">{l.city}</div>
                  </td>
                  <td style={{fontWeight:700}}>{l.budget}</td>
                  <td>{l.agent}</td>
                  <td><span className="badge badge-navy">{l.source}</span></td>
                  <td className="text-muted">{l.date}</td>
                  <td>
                    <select className={`badge ${STATUS_BADGE[l.status]}`} value={l.status}
                      onChange={e=>changeStatus(l.id,e.target.value)}
                      style={{border:'none',cursor:'pointer',fontWeight:600,fontSize:11,background:'transparent',padding:'3px 6px'}}>
                      {STATUS_OPTS.map(s=><option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
                    </select>
                  </td>
                  <td>
                    <div style={{display:'flex',gap:4}}>
                      <button className="btn btn-ghost btn-sm btn-icon" onClick={()=>setModal(l)} title="Edit"><i className="ti ti-edit"></i></button>
                      <button className="btn btn-ghost btn-sm btn-icon" style={{color:'var(--danger)'}} onClick={()=>del(l.id)} title="Delete"><i className="ti ti-trash"></i></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card-footer" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <span className="text-muted">Showing {filtered.length} of {leads.length} leads</span>
          <div style={{display:'flex',gap:6}}>
            <button className="btn btn-outline btn-sm">← Prev</button>
            <button className="btn btn-primary btn-sm">1</button>
            <button className="btn btn-outline btn-sm">Next →</button>
          </div>
        </div>
      </div>

      {modal && <LeadModal lead={modal} onClose={()=>setModal(null)} onSave={save}/>}
    </div>
  );
}
