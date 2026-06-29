import { useState, useMemo } from 'react';
import { FRANCHISES } from '../data/data.js';
import { useToast } from '../context/AppContext.jsx';

function FranchiseModal({ f, onClose, onSave }) {
  const [form, setForm] = useState({...f});
  const set = (k,v) => setForm(x=>({...x,[k]:v}));
  return (
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{f.id?'Edit Franchise':'Add Franchise'}</span>
          <button className="modal-close" onClick={onClose}><i className="ti ti-x"></i></button>
        </div>
        <div className="modal-body">
          <div className="grid-2" style={{gap:14}}>
            <div className="form-group" style={{gridColumn:'1/-1'}}><label className="form-label">Business Name</label><input className="form-control" value={form.name} onChange={e=>set('name',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Owner Name</label><input className="form-control" value={form.owner} onChange={e=>set('owner',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">City</label><select className="form-control" value={form.city} onChange={e=>set('city',e.target.value)}>{['Bengaluru','Mumbai','Delhi','Pune','Hyderabad','Chennai','Ahmedabad'].map(c=><option key={c}>{c}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Email</label><input className="form-control" type="email" value={form.email} onChange={e=>set('email',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Phone</label><input className="form-control" value={form.phone} onChange={e=>set('phone',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">GSTIN</label><input className="form-control" value={form.gstin} onChange={e=>set('gstin',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Commission %</label><input className="form-control" value={form.commission} onChange={e=>set('commission',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Status</label><select className="form-control" value={form.status} onChange={e=>set('status',e.target.value)}><option value="active">Active</option><option value="pending">Pending</option><option value="inactive">Inactive</option></select></div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={()=>onSave(form)}>Save Franchise</button>
        </div>
      </div>
    </div>
  );
}

export default function FranchisesPage() {
  const toast = useToast();
  const [data, setData] = useState(FRANCHISES);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [modal, setModal] = useState(null);
  const [expand, setExpand] = useState(null);

  const filtered = useMemo(() => {
    let list = [...data];
    if (search) list = list.filter(f => f.name.toLowerCase().includes(search.toLowerCase()) || f.owner.toLowerCase().includes(search.toLowerCase()));
    if (filterStatus !== 'all') list = list.filter(f => f.status === filterStatus);
    return list;
  }, [data, search, filterStatus]);

  const updateStatus = (id,status) => { setData(d=>d.map(f=>f.id===id?{...f,status}:f)); toast(`Franchise ${status}`,'success'); };
  const saveModal = form => {
    if (form.id) { setData(d=>d.map(f=>f.id===form.id?{...f,...form}:f)); toast('Franchise updated','success'); }
    else { setData(d=>[{...form,id:Date.now(),listings:0,leads:0,revenue:'₹0',joined:new Date().toISOString().split('T')[0]},...d]); toast('Franchise added','success'); }
    setModal(null);
  };

  const statusBadge = {active:'badge-success',pending:'badge-warning',inactive:'badge-navy'};

  return (
    <div>
      {modal && <FranchiseModal f={modal} onClose={()=>setModal(null)} onSave={saveModal}/>}
      <div className="page-header">
        <div><h1>Franchises</h1><p>Manage franchise partners and their performance</p></div>
        <div className="page-header-actions">
          <button className="btn btn-outline btn-sm"><i className="ti ti-download"></i> Export</button>
          <button className="btn btn-primary" onClick={()=>setModal({name:'',owner:'',city:'Mumbai',email:'',phone:'',gstin:'',commission:'4%',status:'pending'})}><i className="ti ti-plus"></i> Add Franchise</button>
        </div>
      </div>

      <div className="grid-4 mb-20">
        {[{l:'Total',v:data.length},{l:'Active',v:data.filter(f=>f.status==='active').length},{l:'Pending',v:data.filter(f=>f.status==='pending').length},{l:'Total Revenue',v:'₹1.04Cr'}].map(s=>(
          <div className="card" key={s.l} style={{padding:'16px 20px'}}><div className="stat-num" style={{fontSize:22}}>{s.v}</div><div className="stat-label">{s.l}</div></div>
        ))}
      </div>

      <div className="card mb-16"><div className="card-body" style={{padding:'14px 16px'}}>
        <div className="search-filter-bar">
          <div className="input-icon-wrap" style={{flex:1,maxWidth:280}}><i className="ti ti-search"></i><input className="form-control" placeholder="Search franchises…" value={search} onChange={e=>setSearch(e.target.value)}/></div>
          <select className="form-control" style={{width:140}} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}><option value="all">All Status</option><option value="active">Active</option><option value="pending">Pending</option><option value="inactive">Inactive</option></select>
          <button className="btn btn-ghost btn-sm" onClick={()=>{setSearch('');setFilterStatus('all');}}><i className="ti ti-x"></i> Clear</button>
        </div>
      </div></div>

      <div style={{display:'flex',flexDirection:'column',gap:12}}>
        {filtered.length===0
          ? <div className="card"><div className="empty-state"><i className="ti ti-building-store"></i><p>No franchises found</p></div></div>
          : filtered.map(f=>(
            <div className="card" key={f.id}>
              <div style={{padding:'16px 20px',display:'flex',alignItems:'center',gap:14,flexWrap:'wrap',cursor:'pointer'}} onClick={()=>setExpand(expand===f.id?null:f.id)}>
                <div className="avatar avatar-md av-gold">{f.owner.split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontWeight:700,fontSize:14,color:'var(--text1)'}}>{f.name}</div>
                  <div style={{fontSize:12,color:'var(--text3)'}}>{f.owner} · {f.city} · {f.email}</div>
                </div>
                <div style={{display:'flex',gap:16,flexWrap:'wrap',alignItems:'center'}}>
                  <div style={{textAlign:'center'}}><div style={{fontWeight:700,fontSize:16}}>{f.listings}</div><div style={{fontSize:11,color:'var(--text3)'}}>Listings</div></div>
                  <div style={{textAlign:'center'}}><div style={{fontWeight:700,fontSize:16}}>{f.leads}</div><div style={{fontSize:11,color:'var(--text3)'}}>Leads</div></div>
                  <div style={{textAlign:'center'}}><div style={{fontWeight:700,fontSize:16,color:'var(--gold)'}}>{f.revenue}</div><div style={{fontSize:11,color:'var(--text3)'}}>Revenue</div></div>
                  <span className={`badge ${statusBadge[f.status]||'badge-navy'}`}>{f.status}</span>
                  <i className={`ti ${expand===f.id?'ti-chevron-up':'ti-chevron-down'}`} style={{fontSize:16,color:'var(--text3)'}}></i>
                </div>
              </div>
              {expand===f.id && (
                <div style={{padding:'0 20px 20px',borderTop:'1px solid var(--border)'}}>
                  <div className="grid-2" style={{gap:16,marginTop:16}}>
                    <div>
                      <div className="text-muted mb-8">Business Details</div>
                      <div style={{display:'flex',flexDirection:'column',gap:6}}>
                        {[['GSTIN',f.gstin],['Commission',f.commission],['Phone',f.phone],['Joined',f.joined]].map(([k,v])=>(
                          <div key={k} style={{display:'flex',gap:8,fontSize:13}}><span style={{color:'var(--text3)',minWidth:100}}>{k}</span><span style={{fontWeight:500}}>{v}</span></div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted mb-8">Performance</div>
                      {[['Listings',f.listings,100],['Leads',f.leads,300],['Revenue',f.revenue,null]].map(([k,v,max])=>(
                        <div key={k} style={{marginBottom:10}}>
                          <div style={{display:'flex',justifyContent:'space-between',fontSize:12,marginBottom:3}}>
                            <span style={{color:'var(--text3)'}}>{k}</span><span style={{fontWeight:700}}>{v}</span>
                          </div>
                          {max && <div className="progress"><div className="progress-fill" style={{width:`${Math.min((v/max)*100,100)}%`,background:'var(--navy)'}}></div></div>}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div style={{display:'flex',gap:8,marginTop:16}}>
                    {f.status==='pending'
                      ? <button className="btn btn-success btn-sm" onClick={()=>updateStatus(f.id,'active')}><i className="ti ti-check"></i> Approve</button>
                      : f.status==='active'
                        ? <button className="btn btn-outline btn-sm" onClick={()=>updateStatus(f.id,'inactive')}>Deactivate</button>
                        : <button className="btn btn-primary btn-sm" onClick={()=>updateStatus(f.id,'active')}>Reactivate</button>
                    }
                    <button className="btn btn-outline btn-sm" onClick={()=>setModal({...f})}><i className="ti ti-edit"></i> Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={()=>{setData(d=>d.filter(x=>x.id!==f.id));toast('Franchise removed','danger');}}><i className="ti ti-trash"></i> Remove</button>
                  </div>
                </div>
              )}
            </div>
          ))
        }
      </div>
    </div>
  );
}
