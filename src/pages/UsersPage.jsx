import { useState, useEffect, useCallback } from 'react';
import { gql } from '../lib/api.js';
import { USERS_LIST, SET_USER_STATUS, ADMIN_CREATE_USER, ADMIN_UPDATE_USER, DELETE_USER } from '../lib/queries.js';
import { useToast } from '../context/AppContext.jsx';

const ROLE_BADGE = { CUSTOMER:'badge-navy', FRANCHISE_OWNER:'badge-warning', FRANCHISE_STAFF:'badge-warning', SUPER_ADMIN:'badge-danger', SUPPORT_AGENT:'badge-danger' };
const ROLES = ['CUSTOMER','FRANCHISE_OWNER','FRANCHISE_STAFF','SUPER_ADMIN','SUPPORT_AGENT'];
const CITIES = ['Bengaluru','Mumbai','Delhi','Pune','Hyderabad','Chennai','Ahmedabad'];

function UserModal({ user, onClose, onSave }) {
  const [form, setForm] = useState({
    name: user?.name || '', email: user?.email || '', phone: user?.phone || '', city: user?.city || 'Bengaluru',
    role: user?.role || 'CUSTOMER', tenantId: user?.tenant?.id || '', password: '',
  });
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  const needsTenant = ['FRANCHISE_OWNER','FRANCHISE_STAFF'].includes(form.role);
  return (
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">{user ? 'Edit User' : 'Add User'}</span>
          <button className="modal-close" onClick={onClose}><i className="ti ti-x"></i></button>
        </div>
        <div className="modal-body">
          <div className="grid-2" style={{gap:14}}>
            <div className="form-group"><label className="form-label">Full Name</label><input className="form-control" value={form.name} onChange={e=>set('name',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Email</label><input className="form-control" type="email" value={form.email} onChange={e=>set('email',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Phone</label><input className="form-control" value={form.phone} onChange={e=>set('phone',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">City</label><select className="form-control" value={form.city} onChange={e=>set('city',e.target.value)}>{CITIES.map(c=><option key={c}>{c}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Role</label>
              <select className="form-control" value={form.role} onChange={e=>set('role',e.target.value)}>
                {ROLES.map(r=><option key={r} value={r}>{r.replace('_',' ')}</option>)}
              </select>
            </div>
            {needsTenant && <div className="form-group"><label className="form-label">Tenant ID (franchise)</label><input className="form-control" value={form.tenantId} onChange={e=>set('tenantId',e.target.value)} placeholder="UUID from Franchises page"/></div>}
            {!user && <div className="form-group" style={{gridColumn:'1/-1'}}><label className="form-label">Temporary Password</label><input className="form-control" value={form.password} onChange={e=>set('password',e.target.value)} placeholder="Min 8 chars, 1 upper, 1 number, 1 symbol"/></div>}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!form.name || !form.email || (!user && !form.password)} onClick={()=>onSave(form)}>{user ? 'Save Changes' : 'Create User'}</button>
        </div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null); // {} new, user obj edit, null closed
  const pageSize = 20;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await gql(USERS_LIST, {
        pagination: { page, pageSize },
        search: search || undefined,
        role: filterRole !== 'all' ? filterRole : undefined,
        status: filterStatus !== 'all' ? filterStatus : undefined,
      });
      setItems(data.users.items);
      setTotalCount(data.users.pageInfo.totalCount);
    } catch (err) {
      toast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  }, [search, filterRole, filterStatus, page]);

  useEffect(() => { load(); }, [load]);

  async function toggleActive(u) {
    try {
      await gql(SET_USER_STATUS, { userId: u.id, isActive: !u.isActive });
      toast(`User ${u.isActive ? 'suspended' : 'activated'}`, u.isActive ? 'danger' : 'success');
      load();
    } catch (err) { toast(err.message, 'danger'); }
  }

  async function saveUser(form) {
    try {
      if (modal?.id) {
        await gql(ADMIN_UPDATE_USER, { id: modal.id, input: {
          name: form.name, email: form.email, phone: form.phone, city: form.city, role: form.role,
          tenantId: form.tenantId || null,
        }});
        toast('User updated');
      } else {
        await gql(ADMIN_CREATE_USER, { input: {
          role: form.role, name: form.name, email: form.email, password: form.password,
          phone: form.phone, city: form.city, tenantId: form.tenantId || undefined,
        }});
        toast('User created');
      }
      setModal(null);
      load();
    } catch (err) { toast(err.message, 'danger'); }
  }

  async function removeUser(id) {
    if (!confirm('Delete this user? This cannot be undone.')) return;
    try { await gql(DELETE_USER, { id }); toast('User deleted', 'danger'); load(); }
    catch (err) { toast(err.message, 'danger'); }
  }

  return (
    <div>
      {modal !== null && <UserModal user={modal.id ? modal : null} onClose={()=>setModal(null)} onSave={saveUser}/>}
      <div className="page-header">
        <div><h1>Users</h1><p>Manage customers, franchise staff, and platform admins</p></div>
        <div className="page-header-actions">
          <button className="btn btn-primary" onClick={()=>setModal({})}><i className="ti ti-user-plus"></i> Add User</button>
        </div>
      </div>

      <div className="grid-4 mb-20">
        <div className="card" style={{padding:'16px 20px'}}><div className="stat-num" style={{fontSize:22}}>{totalCount}</div><div className="stat-label">Total Users (filtered)</div></div>
        <div className="card" style={{padding:'16px 20px'}}><div className="stat-num" style={{fontSize:22}}>{items.filter(u=>u.role==='CUSTOMER').length}</div><div className="stat-label">Customers (page)</div></div>
        <div className="card" style={{padding:'16px 20px'}}><div className="stat-num" style={{fontSize:22}}>{items.filter(u=>u.role.startsWith('FRANCHISE')).length}</div><div className="stat-label">Franchise (page)</div></div>
        <div className="card" style={{padding:'16px 20px'}}><div className="stat-num" style={{fontSize:22}}>{items.filter(u=>!u.isActive).length}</div><div className="stat-label">Suspended (page)</div></div>
      </div>

      <div className="card mb-16"><div className="card-body" style={{padding:'14px 16px'}}>
        <div className="search-filter-bar">
          <div className="input-icon-wrap" style={{flex:1,maxWidth:280}}><i className="ti ti-search"></i><input className="form-control" placeholder="Search name, email…" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/></div>
          <select className="form-control" style={{width:170}} value={filterRole} onChange={e=>{setFilterRole(e.target.value);setPage(1);}}>
            <option value="all">All Roles</option>
            {ROLES.map(r=><option key={r} value={r}>{r.replace('_',' ')}</option>)}
          </select>
          <select className="form-control" style={{width:130}} value={filterStatus} onChange={e=>{setFilterStatus(e.target.value);setPage(1);}}>
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Suspended</option>
          </select>
          <button className="btn btn-ghost btn-sm" onClick={()=>{setSearch('');setFilterRole('all');setFilterStatus('all');setPage(1);}}><i className="ti ti-x"></i> Clear</button>
        </div>
      </div></div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr>
              <th>User</th><th>Phone</th><th>City</th><th>Role</th><th>Franchise</th><th>Status</th><th>Joined</th><th>Actions</th>
            </tr></thead>
            <tbody>
              {loading && <tr><td colSpan={8}><div className="empty-state" style={{padding:32}}><i className="ti ti-loader-2" style={{animation:'spin 1s linear infinite'}}></i><p>Loading…</p></div></td></tr>}
              {!loading && items.length===0
                ? <tr><td colSpan={8}><div className="empty-state" style={{padding:32}}><i className="ti ti-users"></i><p>No users found</p></div></td></tr>
                : items.map(u=>(
                  <tr key={u.id}>
                    <td>
                      <div style={{display:'flex',alignItems:'center',gap:10}}>
                        <div className="avatar avatar-sm av-navy">{u.name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase()}</div>
                        <div><div className="fw">{u.name}</div><div className="text-muted">{u.email}</div></div>
                      </div>
                    </td>
                    <td>{u.phone || '—'}</td>
                    <td>{u.city || '—'}</td>
                    <td><span className={`badge ${ROLE_BADGE[u.role]||'badge-navy'}`}>{u.role.replace('_',' ')}</span></td>
                    <td>{u.tenant?.name || '—'}</td>
                    <td><span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}>{u.isActive ? 'Active' : 'Suspended'}</span></td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div style={{display:'flex',gap:4}}>
                        {u.isActive
                          ? <button className="btn btn-outline btn-sm" style={{fontSize:11}} onClick={()=>toggleActive(u)}>Suspend</button>
                          : <button className="btn btn-success btn-sm" style={{fontSize:11}} onClick={()=>toggleActive(u)}>Activate</button>
                        }
                        <button className="btn btn-outline btn-sm btn-icon" onClick={()=>setModal(u)}><i className="ti ti-edit"></i></button>
                        <button className="btn btn-danger btn-sm btn-icon" onClick={()=>removeUser(u.id)}><i className="ti ti-trash"></i></button>
                      </div>
                    </td>
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>
        <div className="card-footer" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <span className="text-muted">Showing {items.length} of {totalCount} users</span>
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
