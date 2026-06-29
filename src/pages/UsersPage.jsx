import { useState, useMemo } from 'react';
import { USERS } from '../data/data.js';
import { useToast } from '../context/AppContext.jsx';

function UserModal({ user, onClose, onSave }) {
  const [form, setForm] = useState({ ...user });
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  return (
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{user.id ? 'Edit User' : 'Add User'}</span>
          <button className="modal-close" onClick={onClose}><i className="ti ti-x"></i></button>
        </div>
        <div className="modal-body">
          <div className="grid-2" style={{gap:14}}>
            <div className="form-group"><label className="form-label">Full Name</label><input className="form-control" value={form.name} onChange={e=>set('name',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Email</label><input className="form-control" type="email" value={form.email} onChange={e=>set('email',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Phone</label><input className="form-control" value={form.phone} onChange={e=>set('phone',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">City</label><select className="form-control" value={form.city} onChange={e=>set('city',e.target.value)}>{['Bengaluru','Mumbai','Delhi','Pune','Hyderabad','Chennai','Ahmedabad'].map(c=><option key={c}>{c}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Role</label><select className="form-control" value={form.role} onChange={e=>set('role',e.target.value)}><option value="customer">Customer</option><option value="franchise">Franchise</option></select></div>
            <div className="form-group"><label className="form-label">Status</label><select className="form-control" value={form.status} onChange={e=>set('status',e.target.value)}><option value="active">Active</option><option value="inactive">Inactive</option><option value="suspended">Suspended</option><option value="pending">Pending</option></select></div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={()=>onSave(form)}>Save User</button>
        </div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const toast = useToast();
  const [data, setData] = useState(USERS);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selected, setSelected] = useState([]);
  const [modal, setModal] = useState(null);
  const [tab, setTab] = useState('all');

  const filtered = useMemo(() => {
    let list = [...data];
    if (search) list = list.filter(u => u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()));
    if (filterRole !== 'all') list = list.filter(u => u.role === filterRole);
    if (filterStatus !== 'all') list = list.filter(u => u.status === filterStatus);
    if (tab === 'franchise') list = list.filter(u => u.role === 'franchise');
    if (tab === 'suspended') list = list.filter(u => u.status === 'suspended');
    return list;
  }, [data, search, filterRole, filterStatus, tab]);

  const toggleSelect = id => setSelected(s => s.includes(id)?s.filter(x=>x!==id):[...s,id]);
  const toggleAll = () => setSelected(s => s.length===filtered.length?[]:filtered.map(u=>u.id));
  const updateStatus = (id, status) => { setData(d=>d.map(u=>u.id===id?{...u,status}:u)); toast(`User ${status}`,'success'); };
  const deleteItem = id => { setData(d=>d.filter(x=>x.id!==id)); toast('User removed','danger'); };
  const saveModal = form => {
    if (form.id) { setData(d=>d.map(u=>u.id===form.id?{...u,...form}:u)); toast('User updated','success'); }
    else { setData(d=>[{...form,id:Date.now(),joined:new Date().toISOString().split('T')[0],saved:0,enquiries:0},...d]); toast('User added','success'); }
    setModal(null);
  };

  const avatarColors = { customer:'av-navy', franchise:'av-gold' };
  const statusBadge = { active:'badge-success', inactive:'badge-navy', suspended:'badge-danger', pending:'badge-warning' };

  return (
    <div>
      {modal && <UserModal user={modal} onClose={()=>setModal(null)} onSave={saveModal}/>}
      <div className="page-header">
        <div><h1>Users</h1><p>Manage customers and franchise partners</p></div>
        <div className="page-header-actions">
          {selected.length>0 && <button className="btn btn-danger btn-sm" onClick={()=>{setData(d=>d.filter(u=>!selected.includes(u.id)));setSelected([]);toast(`${selected.length} deleted`,'danger');}}><i className="ti ti-trash"></i> Delete ({selected.length})</button>}
          <button className="btn btn-outline btn-sm"><i className="ti ti-download"></i> Export</button>
          <button className="btn btn-primary" onClick={()=>setModal({name:'',email:'',phone:'',city:'Bengaluru',role:'customer',status:'active'})}><i className="ti ti-user-plus"></i> Add User</button>
        </div>
      </div>

      <div className="grid-4 mb-20">
        {[{l:'Total Users',v:data.length},{l:'Customers',v:data.filter(u=>u.role==='customer').length},{l:'Franchises',v:data.filter(u=>u.role==='franchise').length},{l:'Suspended',v:data.filter(u=>u.status==='suspended').length}].map(s=>(
          <div className="card" key={s.l} style={{padding:'16px 20px'}}><div className="stat-num" style={{fontSize:22}}>{s.v}</div><div className="stat-label">{s.l}</div></div>
        ))}
      </div>

      <div className="tab-bar">
        {[['all','All Users',data.length],['franchise','Franchises',data.filter(u=>u.role==='franchise').length],['suspended','Suspended',data.filter(u=>u.status==='suspended').length]].map(([k,l,c])=>(
          <button key={k} className={`tab-item ${tab===k?'active':''}`} onClick={()=>setTab(k)}>{l} <span style={{marginLeft:4,background:'var(--border)',borderRadius:10,padding:'1px 7px',fontSize:11}}>{c}</span></button>
        ))}
      </div>

      <div className="card mb-16"><div className="card-body" style={{padding:'14px 16px'}}>
        <div className="search-filter-bar">
          <div className="input-icon-wrap" style={{flex:1,maxWidth:280}}><i className="ti ti-search"></i><input className="form-control" placeholder="Search users…" value={search} onChange={e=>setSearch(e.target.value)}/></div>
          <select className="form-control" style={{width:130}} value={filterRole} onChange={e=>setFilterRole(e.target.value)}><option value="all">All Roles</option><option value="customer">Customer</option><option value="franchise">Franchise</option></select>
          <select className="form-control" style={{width:130}} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}><option value="all">All Status</option><option value="active">Active</option><option value="inactive">Inactive</option><option value="suspended">Suspended</option></select>
          <button className="btn btn-ghost btn-sm" onClick={()=>{setSearch('');setFilterRole('all');setFilterStatus('all');}}><i className="ti ti-x"></i> Clear</button>
        </div>
      </div></div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr>
              <th><input type="checkbox" checked={selected.length===filtered.length&&filtered.length>0} onChange={toggleAll}/></th>
              <th>User</th><th>Phone</th><th>City</th><th>Role</th><th>Status</th><th>Joined</th><th>Saved</th><th>Enquiries</th><th>Actions</th>
            </tr></thead>
            <tbody>
              {filtered.length===0
                ? <tr><td colSpan={10}><div className="empty-state" style={{padding:32}}><i className="ti ti-users"></i><p>No users found</p></div></td></tr>
                : filtered.map(u=>(
                  <tr key={u.id}>
                    <td><input type="checkbox" checked={selected.includes(u.id)} onChange={()=>toggleSelect(u.id)}/></td>
                    <td>
                      <div style={{display:'flex',alignItems:'center',gap:10}}>
                        <div className={`avatar avatar-sm ${avatarColors[u.role]||'av-navy'}`}>{u.name.split(' ').map(n=>n[0]).join('').slice(0,2)}</div>
                        <div><div className="fw">{u.name}</div><div className="text-muted">{u.email}</div></div>
                      </div>
                    </td>
                    <td>{u.phone}</td>
                    <td>{u.city}</td>
                    <td><span className={`badge ${u.role==='franchise'?'badge-warning':'badge-navy'}`}>{u.role}</span></td>
                    <td><span className={`badge ${statusBadge[u.status]||'badge-navy'}`}>{u.status}</span></td>
                    <td>{u.joined}</td>
                    <td>{u.saved}</td>
                    <td>{u.enquiries}</td>
                    <td>
                      <div style={{display:'flex',gap:4}}>
                        {u.status==='active'
                          ? <button className="btn btn-outline btn-sm" style={{fontSize:11}} onClick={()=>updateStatus(u.id,'suspended')}>Suspend</button>
                          : <button className="btn btn-success btn-sm" style={{fontSize:11}} onClick={()=>updateStatus(u.id,'active')}>Activate</button>
                        }
                        <button className="btn btn-outline btn-sm btn-icon" onClick={()=>setModal({...u})}><i className="ti ti-edit"></i></button>
                        <button className="btn btn-danger btn-sm btn-icon" onClick={()=>deleteItem(u.id)}><i className="ti ti-trash"></i></button>
                      </div>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
        <div className="card-footer"><span className="text-muted">Showing {filtered.length} of {data.length} users</span></div>
      </div>
    </div>
  );
}
