import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { gql } from '../lib/api.js';
import { TENANTS_LIST, PLANS_LIST, CREATE_TENANT, UPDATE_TENANT, SUSPEND_TENANT, REACTIVATE_TENANT } from '../lib/queries.js';
import { useToast } from '../context/AppContext.jsx';

const STATUS_BADGE = { ACTIVE:'badge-success', TRIAL:'badge-warning', PAST_DUE:'badge-warning', SUSPENDED:'badge-danger', CANCELLED:'badge-navy' };
const CITIES = ['Bengaluru','Mumbai','Delhi','Pune','Hyderabad','Chennai','Ahmedabad'];

function paiseToInr(paise) {
  const rupees = (paise || 0) / 100;
  if (rupees >= 10000000) return `₹${(rupees / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  if (rupees >= 100000) return `₹${(rupees / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  return `₹${rupees.toLocaleString('en-IN')}`;
}

function CreateModal({ plans, onClose, onSave }) {
  const [form, setForm] = useState({
    name:'', billingEmail:'', phone:'', gstin:'', city:'Mumbai', planId: plans[0]?.id || '',
    ownerName:'', ownerEmail:'', ownerPassword:'', ownerPhone:'',
  });
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  return (
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">Add Organization</span>
          <button className="modal-close" onClick={onClose}><i className="ti ti-x"></i></button>
        </div>
        <div className="modal-body">
          <div className="grid-2" style={{gap:14}}>
            <div className="form-group" style={{gridColumn:'1/-1'}}><label className="form-label">Organization Name</label><input className="form-control" value={form.name} onChange={e=>set('name',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Billing Email</label><input className="form-control" type="email" value={form.billingEmail} onChange={e=>set('billingEmail',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Phone</label><input className="form-control" value={form.phone} onChange={e=>set('phone',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">City</label><select className="form-control" value={form.city} onChange={e=>set('city',e.target.value)}>{CITIES.map(c=><option key={c}>{c}</option>)}</select></div>
            <div className="form-group"><label className="form-label">GSTIN</label><input className="form-control" value={form.gstin} onChange={e=>set('gstin',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Plan</label>
              <select className="form-control" value={form.planId} onChange={e=>set('planId',e.target.value)}>
                {plans.map(p=><option key={p.id} value={p.id}>{p.name} ({p.commissionPercent}% commission)</option>)}
              </select>
            </div>
            <div className="form-group" style={{gridColumn:'1/-1'}}><hr/><div className="text-muted" style={{marginTop:8}}>Owner account (used to log in as this Organization)</div></div>
            <div className="form-group"><label className="form-label">Owner Name</label><input className="form-control" value={form.ownerName} onChange={e=>set('ownerName',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Owner Email</label><input className="form-control" type="email" value={form.ownerEmail} onChange={e=>set('ownerEmail',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Owner Phone</label><input className="form-control" value={form.ownerPhone} onChange={e=>set('ownerPhone',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Temp Password</label><input className="form-control" type="text" value={form.ownerPassword} onChange={e=>set('ownerPassword',e.target.value)} placeholder="Min 8 chars, 1 upper, 1 number, 1 symbol"/></div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={()=>onSave(form)}>Create Organization</button>
        </div>
      </div>
    </div>
  );
}

function EditModal({ org, plans, onClose, onSave }) {
  const [form, setForm] = useState({
    name: org.name || '', phone: org.phone || '', gstin: org.gstin || '', city: org.city || 'Mumbai',
    planId: org.plan?.id || plans[0]?.id || '', commissionRateOverride: org.commissionRateOverride ?? '',
  });
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  return (
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">Edit Organization</span>
          <button className="modal-close" onClick={onClose}><i className="ti ti-x"></i></button>
        </div>
        <div className="modal-body">
          <div className="grid-2" style={{gap:14}}>
            <div className="form-group" style={{gridColumn:'1/-1'}}><label className="form-label">Organization Name</label><input className="form-control" value={form.name} onChange={e=>set('name',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Phone</label><input className="form-control" value={form.phone} onChange={e=>set('phone',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">City</label><select className="form-control" value={form.city} onChange={e=>set('city',e.target.value)}>{CITIES.map(c=><option key={c}>{c}</option>)}</select></div>
            <div className="form-group"><label className="form-label">GSTIN</label><input className="form-control" value={form.gstin} onChange={e=>set('gstin',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Plan</label>
              <select className="form-control" value={form.planId} onChange={e=>set('planId',e.target.value)}>
                {plans.map(p=><option key={p.id} value={p.id}>{p.name} ({p.commissionPercent}% commission)</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">Commission Override %</label><input className="form-control" type="number" step="0.1" value={form.commissionRateOverride} onChange={e=>set('commissionRateOverride',e.target.value)} placeholder={`Plan default: ${plans.find(p=>p.id===form.planId)?.commissionPercent ?? '—'}%`}/></div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!form.name || !form.city} onClick={()=>onSave({
            name: form.name, phone: form.phone, gstin: form.gstin, city: form.city, planId: form.planId,
            commissionRateOverride: form.commissionRateOverride === '' ? null : Number(form.commissionRateOverride),
          })}>Save Changes</button>
        </div>
      </div>
    </div>
  );
}

export default function FranchisesPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [createModal, setCreateModal] = useState(false);
  const [editModal, setEditModal] = useState(null); // org object or null
  const [expand, setExpand] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, planData] = await Promise.all([
        gql(TENANTS_LIST, { pagination: { page:1, pageSize: 50 }, search: search || undefined, status: filterStatus !== 'all' ? filterStatus : undefined }),
        gql(PLANS_LIST),
      ]);
      setItems(list.tenants.items);
      setTotalCount(list.tenants.pageInfo.totalCount);
      setPlans(planData.plans);
    } catch (err) {
      toast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  }, [search, filterStatus]);

  useEffect(() => { load(); }, [load]);

  async function createOrganization(form) {
    try {
      await gql(CREATE_TENANT, { input: form });
      toast('Organization created');
      setCreateModal(false);
      load();
    } catch (err) { toast(err.message, 'danger'); }
  }
  async function saveEdit(input) {
    try {
      await gql(UPDATE_TENANT, { id: editModal.id, input });
      toast('Organization updated');
      setEditModal(null);
      load();
    } catch (err) { toast(err.message, 'danger'); }
  }
  async function suspend(id) {
    const reason = prompt('Reason for suspension?');
    if (!reason) return;
    try { await gql(SUSPEND_TENANT, { id, reason }); toast('Organization suspended', 'danger'); load(); }
    catch (err) { toast(err.message, 'danger'); }
  }
  async function reactivate(id) {
    try { await gql(REACTIVATE_TENANT, { id }); toast('Organization reactivated'); load(); }
    catch (err) { toast(err.message, 'danger'); }
  }

  return (
    <div>
      {createModal && <CreateModal plans={plans} onClose={()=>setCreateModal(false)} onSave={createOrganization}/>}
      {editModal && <EditModal org={editModal} plans={plans} onClose={()=>setEditModal(null)} onSave={saveEdit}/>}
      <div className="page-header">
        <div><h1>Organization Management</h1><p>Manage organizations, plans, and billing</p></div>
        <div className="page-header-actions">
          <button className="btn btn-primary" onClick={()=>setCreateModal(true)}><i className="ti ti-plus"></i> Add Organization</button>
        </div>
      </div>

      <div className="grid-4 mb-20">
        {[
          {l:'Total',v:totalCount},
          {l:'Active',v:items.filter(f=>f.status==='ACTIVE').length},
          {l:'Trial',v:items.filter(f=>f.status==='TRIAL').length},
          {l:'Total Monthly Revenue',v:paiseToInr(items.reduce((s,f)=>s+(f.monthlyRevenuePaise||0),0))},
        ].map(s=>(
          <div className="card" key={s.l} style={{padding:'16px 20px'}}><div className="stat-num" style={{fontSize:22}}>{s.v}</div><div className="stat-label">{s.l}</div></div>
        ))}
      </div>

      <div className="card mb-16"><div className="card-body" style={{padding:'14px 16px'}}>
        <div className="search-filter-bar">
          <div className="input-icon-wrap" style={{flex:1,maxWidth:280}}><i className="ti ti-search"></i><input className="form-control" placeholder="Search organizations…" value={search} onChange={e=>setSearch(e.target.value)}/></div>
          <select className="form-control" style={{width:140}} value={filterStatus} onChange={e=>setFilterStatus(e.target.value)}>
            <option value="all">All Status</option>
            <option value="TRIAL">Trial</option>
            <option value="ACTIVE">Active</option>
            <option value="PAST_DUE">Past Due</option>
            <option value="SUSPENDED">Suspended</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div></div>

      {loading && <div className="card"><div className="empty-state"><i className="ti ti-loader-2" style={{animation:'spin 1s linear infinite'}}></i><p>Loading…</p></div></div>}

      <div style={{display:'flex',flexDirection:'column',gap:12}}>
        {!loading && items.length===0
          ? <div className="card"><div className="empty-state"><i className="ti ti-building-community"></i><p>No organizations found</p></div></div>
          : items.map(f=>(
            <div className="card" key={f.id}>
              <div style={{padding:'16px 20px',display:'flex',alignItems:'center',gap:14,flexWrap:'wrap',cursor:'pointer'}} onClick={()=>setExpand(expand===f.id?null:f.id)}>
                <div className="avatar avatar-md av-gold">{f.name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase()}</div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontWeight:700,fontSize:14,color:'var(--text1)'}}>{f.name}</div>
                  <div style={{fontSize:12,color:'var(--text3)'}}>{f.city} · {f.billingEmail} · {f.plan?.name || 'No plan'}</div>
                </div>
                <div style={{display:'flex',gap:16,flexWrap:'wrap',alignItems:'center'}}>
                  <div style={{textAlign:'center'}}><div style={{fontWeight:700,fontSize:16}}>{f.listingCount}</div><div style={{fontSize:11,color:'var(--text3)'}}>Listings</div></div>
                  <div style={{textAlign:'center'}}><div style={{fontWeight:700,fontSize:16}}>{f.activeLeadCount}</div><div style={{fontSize:11,color:'var(--text3)'}}>Active Leads</div></div>
                  <div style={{textAlign:'center'}}><div style={{fontWeight:700,fontSize:16,color:'var(--gold)'}}>{paiseToInr(f.monthlyRevenuePaise)}</div><div style={{fontSize:11,color:'var(--text3)'}}>Revenue (mo)</div></div>
                  <span className={`badge ${STATUS_BADGE[f.status]||'badge-navy'}`}>{f.status}</span>
                  <i className={`ti ${expand===f.id?'ti-chevron-up':'ti-chevron-down'}`} style={{fontSize:16,color:'var(--text3)'}}></i>
                </div>
              </div>
              {expand===f.id && (
                <div style={{padding:'0 20px 20px',borderTop:'1px solid var(--border)'}}>
                  <div className="grid-2" style={{gap:16,marginTop:16}}>
                    <div>
                      <div className="text-muted mb-8">Business Details</div>
                      <div style={{display:'flex',flexDirection:'column',gap:6}}>
                        {[['GSTIN',f.gstin || '—'],['Commission',`${f.effectiveCommissionRate}%`],['Phone',f.phone || '—'],['Staff',f.staffCount],['Owners',f.ownerCount],['Joined',new Date(f.createdAt).toLocaleDateString()]].map(([k,v])=>(
                          <div key={k} style={{display:'flex',gap:8,fontSize:13}}><span style={{color:'var(--text3)',minWidth:100}}>{k}</span><span style={{fontWeight:500}}>{v}</span></div>
                        ))}
                        {f.status==='SUSPENDED' && f.suspensionReason && (
                          <div style={{display:'flex',gap:8,fontSize:13}}><span style={{color:'var(--text3)',minWidth:100}}>Reason</span><span style={{fontWeight:500,color:'var(--danger)'}}>{f.suspensionReason}</span></div>
                        )}
                      </div>
                    </div>
                  </div>
                  <div style={{display:'flex',gap:8,marginTop:16,flexWrap:'wrap'}}>
                    <button className="btn btn-outline btn-sm" onClick={()=>navigate(`/franchises/${f.id}/organization`)}><i className="ti ti-sitemap"></i> Manage Organization</button>
                    <button className="btn btn-outline btn-sm" onClick={(e)=>{e.stopPropagation();setEditModal(f);}}><i className="ti ti-edit"></i> Edit</button>
                    {f.status==='SUSPENDED'
                      ? <button className="btn btn-primary btn-sm" onClick={()=>reactivate(f.id)}>Reactivate</button>
                      : <button className="btn btn-outline btn-sm" onClick={()=>suspend(f.id)}>Suspend</button>
                    }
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
