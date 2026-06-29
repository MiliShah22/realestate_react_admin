import { useState, useMemo } from 'react';
import { PROPERTIES } from '../data/data.js';
import { useToast } from '../context/AppContext.jsx';

function Modal({ prop, onClose, onSave }) {
  const [form, setForm] = useState({ ...prop });
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{prop.id ? 'Edit Property' : 'Add Property'}</span>
          <button className="modal-close" onClick={onClose}><i className="ti ti-x"></i></button>
        </div>
        <div className="modal-body">
          <div className="grid-2" style={{gap:14}}>
            <div className="form-group"><label className="form-label">Property Name</label><input className="form-control" value={form.name} onChange={e=>set('name',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">City</label><select className="form-control" value={form.city} onChange={e=>set('city',e.target.value)}>{['Bengaluru','Mumbai','Gurugram','Pune','Hyderabad','Delhi','Chennai'].map(c=><option key={c}>{c}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Type</label><select className="form-control" value={form.type} onChange={e=>set('type',e.target.value)}>{['Apartment','Villa','Plot','Commercial'].map(t=><option key={t}>{t}</option>)}</select></div>
            <div className="form-group"><label className="form-label">BHK</label><select className="form-control" value={form.bhk} onChange={e=>set('bhk',e.target.value)}>{['1 BHK','2 BHK','3 BHK','4 BHK','5+ BHK'].map(b=><option key={b}>{b}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Price</label><input className="form-control" value={form.price} onChange={e=>set('price',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Owner / Builder</label><input className="form-control" value={form.owner} onChange={e=>set('owner',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Status</label><select className="form-control" value={form.status} onChange={e=>set('status',e.target.value)}>{['active','pending','inactive'].map(s=><option key={s}>{s}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Badge</label><select className="form-control" value={form.badge} onChange={e=>set('badge',e.target.value)}><option value="">None</option><option value="featured">Featured</option><option value="verified">Verified</option></select></div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={()=>onSave(form)}>Save Property</button>
        </div>
      </div>
    </div>
  );
}

export default function PropertiesPage() {
  const toast = useToast();
  const [data, setData] = useState(PROPERTIES);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [filterCity, setFilterCity] = useState('all');
  const [selected, setSelected] = useState([]);
  const [modal, setModal] = useState(null);
  const [tab, setTab] = useState('all');

  const filtered = useMemo(() => {
    let list = [...data];
    if (search) list = list.filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.owner.toLowerCase().includes(search.toLowerCase()));
    if (filterStatus !== 'all') list = list.filter(p => p.status === filterStatus);
    if (filterType   !== 'all') list = list.filter(p => p.type === filterType);
    if (filterCity   !== 'all') list = list.filter(p => p.city === filterCity);
    if (tab === 'pending')  list = list.filter(p => p.status === 'pending');
    if (tab === 'featured') list = list.filter(p => p.badge === 'featured');
    return list;
  }, [data, search, filterStatus, filterType, filterCity, tab]);

  const toggleSelect = id => setSelected(s => s.includes(id) ? s.filter(x=>x!==id) : [...s,id]);
  const toggleAll = () => setSelected(s => s.length===filtered.length ? [] : filtered.map(p=>p.id));
  const updateStatus = (id, status) => { setData(d => d.map(p => p.id===id ? {...p,status} : p)); toast(`Property ${status}`, 'success'); };
  const deleteItem = id => { setData(d => d.filter(x=>x.id!==id)); toast('Deleted', 'danger'); };
  const deleteSelected = () => { setData(d => d.filter(p=>!selected.includes(p.id))); setSelected([]); toast(`${selected.length} deleted`, 'danger'); };
  const saveModal = form => {
    if (form.id) { setData(d=>d.map(p=>p.id===form.id?{...p,...form}:p)); toast('Property updated','success'); }
    else { setData(d=>[{...form,id:Date.now(),views:0,leads:0,date:new Date().toISOString().split('T')[0]},...d]); toast('Property added','success'); }
    setModal(null);
  };

  const counts = { all:data.length, pending:data.filter(p=>p.status==='pending').length, featured:data.filter(p=>p.badge==='featured').length };

  return (
    <div>
      {modal && <Modal prop={modal} onClose={()=>setModal(null)} onSave={saveModal}/>}
      <div className="page-header">
        <div><h1>Properties</h1><p>Manage all property listings across cities</p></div>
        <div className="page-header-actions">
          {selected.length>0 && <button className="btn btn-danger btn-sm" onClick={deleteSelected}><i className="ti ti-trash"></i> Delete ({selected.length})</button>}
          <button className="btn btn-outline btn-sm"><i className="ti ti-download"></i> Export</button>
          <button className="btn btn-primary" onClick={()=>setModal({name:'',city:'Bengaluru',type:'Apartment',bhk:'2 BHK',price:'',owner:'',status:'pending',badge:''})}><i className="ti ti-plus"></i> Add Property</button>
        </div>
      </div>

      <div className="grid-4 mb-20">
        {[{l:'Total',v:data.length},{l:'Active',v:data.filter(p=>p.status==='active').length},{l:'Pending',v:data.filter(p=>p.status==='pending').length},{l:'Inactive',v:data.filter(p=>p.status==='inactive').length}].map(s=>(
          <div className="card" key={s.l} style={{padding:'16px 20px'}}><div className="stat-num" style={{fontSize:22}}>{s.v}</div><div className="stat-label">{s.l} Properties</div></div>
        ))}
      </div>

      <div className="tab-bar">
        {[['all','All Listings',counts.all],['pending','Pending Review',counts.pending],['featured','Featured',counts.featured]].map(([k,l,c])=>(
          <button key={k} className={`tab-item ${tab===k?'active':''}`} onClick={()=>setTab(k)}>
            {l} <span style={{marginLeft:4,background:'var(--border)',borderRadius:10,padding:'1px 7px',fontSize:11}}>{c}</span>
          </button>
        ))}
      </div>

      <div className="card mb-16"><div className="card-body" style={{padding:'14px 16px'}}>
        <div className="search-filter-bar">
          <div className="input-icon-wrap" style={{flex:1,maxWidth:280}}><i className="ti ti-search"></i><input className="form-control" placeholder="Search…" value={search} onChange={e=>setSearch(e.target.value)}/></div>
          <select className="form-control" style={{width:130}} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}><option value="all">All Status</option><option value="active">Active</option><option value="pending">Pending</option><option value="inactive">Inactive</option></select>
          <select className="form-control" style={{width:130}} value={filterType} onChange={e=>setFilterType(e.target.value)}><option value="all">All Types</option><option value="Apartment">Apartment</option><option value="Villa">Villa</option><option value="Plot">Plot</option><option value="Commercial">Commercial</option></select>
          <select className="form-control" style={{width:130}} value={filterCity} onChange={e=>setFilterCity(e.target.value)}><option value="all">All Cities</option>{['Bengaluru','Mumbai','Gurugram','Pune','Hyderabad'].map(c=><option key={c}>{c}</option>)}</select>
          <button className="btn btn-ghost btn-sm" onClick={()=>{setSearch('');setFilterStatus('all');setFilterType('all');setFilterCity('all');}}><i className="ti ti-x"></i> Clear</button>
        </div>
      </div></div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr>
              <th><input type="checkbox" checked={selected.length===filtered.length&&filtered.length>0} onChange={toggleAll}/></th>
              <th>Property</th><th>City</th><th>Type</th><th>Price</th><th>Views</th><th>Leads</th><th>Status</th><th>Badge</th><th>Actions</th>
            </tr></thead>
            <tbody>
              {filtered.length===0
                ? <tr><td colSpan={10}><div className="empty-state" style={{padding:32}}><i className="ti ti-building"></i><p>No properties found</p></div></td></tr>
                : filtered.map(p=>(
                  <tr key={p.id}>
                    <td><input type="checkbox" checked={selected.includes(p.id)} onChange={()=>toggleSelect(p.id)}/></td>
                    <td><div className="fw">{p.name}</div><div className="text-muted">{p.owner}</div></td>
                    <td>{p.city}</td>
                    <td>{p.type} · {p.bhk}</td>
                    <td style={{fontWeight:700}}>{p.price}</td>
                    <td>{p.views.toLocaleString()}</td>
                    <td>{p.leads}</td>
                    <td><span className={`badge badge-${p.status==='active'?'success':p.status==='pending'?'warning':'navy'}`}>{p.status}</span></td>
                    <td>{p.badge?<span className={`badge badge-${p.badge==='featured'?'warning':'success'}`}>{p.badge}</span>:<span style={{color:'var(--text3)'}}>—</span>}</td>
                    <td>
                      <div style={{display:'flex',gap:4}}>
                        {p.status==='pending'&&<button className="btn btn-success btn-sm btn-icon" title="Approve" onClick={()=>updateStatus(p.id,'active')}><i className="ti ti-check"></i></button>}
                        <button className="btn btn-outline btn-sm btn-icon" title="Edit" onClick={()=>setModal({...p})}><i className="ti ti-edit"></i></button>
                        <button className="btn btn-danger btn-sm btn-icon" title="Delete" onClick={()=>deleteItem(p.id)}><i className="ti ti-trash"></i></button>
                      </div>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
        <div className="card-footer"><span className="text-muted">Showing {filtered.length} of {data.length} properties</span></div>
      </div>
    </div>
  );
}
