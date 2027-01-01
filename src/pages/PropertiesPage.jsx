import { useState, useEffect, useCallback } from 'react';
import { gql } from '../lib/api.js';
import { PROPERTIES_LIST, PROPERTY_COUNT_BY_STATUS, UPDATE_PROPERTY, SET_PROPERTY_STATUS, SET_PROPERTY_FEATURED, DELETE_PROPERTY, CREATE_PROPERTY, SUBMIT_PROPERTY, TENANTS_LIST } from '../lib/queries.js';
import { PropertyFormModal } from '../components/PropertyForm.jsx';
import { BuilderSelect, PropertyFaqModal, BrokerageFields, brokerageFromProperty, validateBrokerage, brokerageToInput } from '../components/PropertyExtras.jsx';
import { useToast, useAuth, PLATFORM_ROLES } from '../context/AppContext.jsx';

const CITIES = ['Bengaluru','Mumbai','Gurugram','Pune','Hyderabad','Delhi','Chennai'];
const TYPES = ['APARTMENT','VILLA','PLOT','COMMERCIAL','OFFICE','PG_ROOM'];
const STATUSES = ['DRAFT','PENDING_REVIEW','ACTIVE','INACTIVE','REJECTED','SOLD','ARCHIVED'];
const STATUS_BADGE = { ACTIVE:'badge-success', PENDING_REVIEW:'badge-warning', DRAFT:'badge-navy', INACTIVE:'badge-navy', REJECTED:'badge-danger', SOLD:'badge-success', ARCHIVED:'badge-navy' };

function EditModal({ prop, onClose, onSave, orgNames }) {
  const [form, setForm] = useState({
    title: prop.title, city: prop.city, propertyType: prop.propertyType, bhk: prop.bhk || '',
    pricePaise: prop.pricePaise, builderName: prop.builderName || '', reraNumber: prop.reraNumber || '',
  });
  const [brokerage, setBrokerage] = useState(brokerageFromProperty(prop.brokerage));
  const brokerageErr = validateBrokerage(brokerage);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">Edit Property</span>
          <button className="modal-close" onClick={onClose}><i className="ti ti-x"></i></button>
        </div>
        <div className="modal-body">
          <div className="grid-2" style={{gap:14}}>
            <div className="form-group" style={{gridColumn:'1/-1'}}><label className="form-label">Property Name</label><input className="form-control" value={form.title} onChange={e=>set('title',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">City</label><select className="form-control" value={form.city} onChange={e=>set('city',e.target.value)}>{CITIES.map(c=><option key={c}>{c}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Type</label><select className="form-control" value={form.propertyType} onChange={e=>set('propertyType',e.target.value)}>{TYPES.map(t=><option key={t} value={t}>{t}</option>)}</select></div>
            <div className="form-group"><label className="form-label">BHK</label><input className="form-control" value={form.bhk} onChange={e=>set('bhk',e.target.value)} placeholder="2 BHK"/></div>
            <div className="form-group"><label className="form-label">Price (₹)</label><input className="form-control" type="number" value={form.pricePaise ? Math.round(form.pricePaise/100) : ''} onChange={e=>set('pricePaise', Number(e.target.value)*100)}/></div>
            <div className="form-group" style={{gridColumn:'1/-1'}}><label className="form-label">RERA Number <span className="text-muted">(optional)</span></label><input className="form-control" value={form.reraNumber} maxLength={60} onChange={e=>set('reraNumber',e.target.value)}/></div>
            <BrokerageFields value={brokerage} onChange={setBrokerage} error={brokerageErr} price={form.pricePaise}/>
            <div className="form-group" style={{gridColumn:'1/-1'}}><label className="form-label">Builder / Owner</label><BuilderSelect value={form.builderName} onChange={v=>set('builderName',v)} names={orgNames}/></div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!!brokerageErr} onClick={()=>onSave({ ...form, brokerage: brokerageToInput(brokerage) })}>Save Changes</button>
        </div>
      </div>
    </div>
  );
}

export default function PropertiesPage() {
  const toast = useToast();
  const { admin, can } = useAuth();
  const isPlatform = PLATFORM_ROLES.includes(admin?.role);   // approve / feature are platform moderation actions
  const [items, setItems] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [counts, setCounts] = useState({ all:0, active:0, pending:0, inactive:0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');
  const [filterCity, setFilterCity] = useState('all');
  const [modal, setModal] = useState(null);
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const filter = {};
      if (search) filter.search = search;
      if (filterStatus !== 'all') filter.status = filterStatus;
      if (filterType !== 'all') filter.propertyType = filterType;
      if (filterCity !== 'all') filter.city = filterCity;

      const [list, allC, activeC, pendingC, inactiveC] = await Promise.all([
        gql(PROPERTIES_LIST, { filter, pagination: { page, pageSize } }),
        gql(PROPERTY_COUNT_BY_STATUS, { status: null }),
        gql(PROPERTY_COUNT_BY_STATUS, { status: 'ACTIVE' }),
        gql(PROPERTY_COUNT_BY_STATUS, { status: 'PENDING_REVIEW' }),
        gql(PROPERTY_COUNT_BY_STATUS, { status: 'INACTIVE' }),
      ]);
      setItems(list.properties.items);
      setTotalCount(list.properties.pageInfo.totalCount);
      setCounts({
        all: allC.properties.pageInfo.totalCount,
        active: activeC.properties.pageInfo.totalCount,
        pending: pendingC.properties.pageInfo.totalCount,
        inactive: inactiveC.properties.pageInfo.totalCount,
      });
    } catch (err) {
      toast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  }, [search, filterStatus, filterType, filterCity, page]);

  useEffect(() => { load(); }, [load]);

  async function reject(id) {
    if (!confirm('Reject this listing? It will not appear on the website.')) return;
    try { await gql(SET_PROPERTY_STATUS, { id, status: 'REJECTED' }); toast('Property rejected'); load(); }
    catch (err) { toast(err.message, 'danger'); }
  }
  async function approve(id) {
    try { await gql(SET_PROPERTY_STATUS, { id, status: 'ACTIVE' }); toast('Property approved'); load(); }
    catch (err) { toast(err.message, 'danger'); }
  }
  async function toggleFeatured(p) {
    try { await gql(SET_PROPERTY_FEATURED, { id: p.id, isFeatured: !p.isFeatured }); toast(p.isFeatured ? 'Un-featured' : 'Marked as featured'); load(); }
    catch (err) { toast(err.message, 'danger'); }
  }
  const [companies, setCompanies] = useState([]);
  useEffect(() => { if (isPlatform) gql(TENANTS_LIST, { pagination: { page: 1, pageSize: 100 } }).then(d => setCompanies(d.tenants.items)).catch(() => {}); }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  async function submitForReview(id) {
    if (!confirm('Submit this property for review? It goes live once approved.')) return;
    try { await gql(SUBMIT_PROPERTY, { id }); toast('Submitted for review'); load(); }
    catch (err) { toast(err.message, 'danger'); }
  }
  async function createNew(input, tenantId) {
    await gql(CREATE_PROPERTY, { input, tenantId: isPlatform ? tenantId : undefined });   // errors show inside the form
    toast(isPlatform ? 'Property added and live' : 'Property sent for Super Admin approval');
    setModal(null); setPage(1); setFilterStatus('all'); await load();
  }
  async function del(id) {
    if (!confirm('Delete this property?')) return;
    try { await gql(DELETE_PROPERTY, { id }); toast('Property deleted', 'danger'); load(); }
    catch (err) { toast(err.message, 'danger'); }
  }
  async function saveEdit(form) {
    try {
      await gql(UPDATE_PROPERTY, { id: modal.id, input: {
        title: form.title, listingType: modal.listingType || 'SALE', propertyType: form.propertyType, brokerage: form.brokerage,
        bhk: form.bhk || null, city: form.city, pricePaise: form.pricePaise, builderName: form.builderName, reraNumber: form.reraNumber.trim() || null,
      }});
      toast('Property updated');
      setModal(null);
      load();
    } catch (err) { toast(err.message, 'danger'); }
  }

  return (
    <div>
      {modal === 'new' && <PropertyFormModal companies={isPlatform ? companies : null} ownOrgName={admin?.tenant?.name} onClose={()=>setModal(null)} onSave={createNew}/>}
      {modal?.faq && <PropertyFaqModal property={modal.faq} onClose={()=>setModal(null)}/>}
      {modal && modal !== 'new' && !modal.faq && <EditModal prop={modal} onClose={()=>setModal(null)} onSave={saveEdit} orgNames={isPlatform ? companies.filter(c=>['ACTIVE','TRIAL'].includes(c.status)).map(c=>c.name) : [modal.tenant?.name || admin?.tenant?.name]}/>}
      <div className="page-header">
        <div><h1>Properties</h1><p>{isPlatform ? 'Review, moderate and manage listings of every company, or add one on a company\'s behalf' : 'Add and manage your listings. New listings start as Draft; submit them for review to go live.'}</p></div>
        {can('properties.create') && <button className="btn btn-primary" onClick={()=>setModal('new')}><i className="ti ti-plus"></i> Add Property</button>}
      </div>

      {isPlatform && counts.pending > 0 && <div className="form-alert" style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:10,marginBottom:16}}><span><i className="ti ti-clock"></i> <b>{counts.pending}</b> listing{counts.pending===1?'':'s'} waiting for your approval.</span><button className="btn btn-primary btn-sm" onClick={()=>{setFilterStatus('PENDING_REVIEW');setPage(1);}}>Review now</button></div>}
      <div className="grid-4 mb-20">
        {[{l:'Total',v:counts.all},{l:'Active',v:counts.active},{l:'Pending Review',v:counts.pending},{l:'Inactive',v:counts.inactive}].map(s=>(
          <div className="card" key={s.l} style={{padding:'16px 20px'}}><div className="stat-num" style={{fontSize:22}}>{s.v}</div><div className="stat-label">{s.l}</div></div>
        ))}
      </div>

      <div className="card mb-16"><div className="card-body" style={{padding:'14px 16px'}}>
        <div className="search-filter-bar">
          <div className="input-icon-wrap" style={{flex:1,maxWidth:280}}><i className="ti ti-search"></i><input className="form-control" placeholder="Search title, locality, builder…" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/></div>
          <select className="form-control" style={{width:150}} value={filterStatus} onChange={e=>{setFilterStatus(e.target.value);setPage(1);}}><option value="all">All Status</option>{STATUSES.map(s=><option key={s} value={s}>{s}</option>)}</select>
          <select className="form-control" style={{width:150}} value={filterType} onChange={e=>{setFilterType(e.target.value);setPage(1);}}><option value="all">All Types</option>{TYPES.map(t=><option key={t} value={t}>{t}</option>)}</select>
          <select className="form-control" style={{width:150}} value={filterCity} onChange={e=>{setFilterCity(e.target.value);setPage(1);}}><option value="all">All Cities</option>{CITIES.map(c=><option key={c}>{c}</option>)}</select>
          <button className="btn btn-ghost btn-sm" onClick={()=>{setSearch('');setFilterStatus('all');setFilterType('all');setFilterCity('all');setPage(1);}}><i className="ti ti-x"></i> Clear</button>
        </div>
      </div></div>

      <div className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr>
              <th>Property</th><th>Franchise</th><th>City</th><th>Type</th><th>Price</th><th>Views</th><th>Leads</th><th>Status</th><th>Badges</th><th>Actions</th>
            </tr></thead>
            <tbody>
              {loading && <tr><td colSpan={10}><div className="empty-state" style={{padding:32}}><i className="ti ti-loader-2" style={{animation:'spin 1s linear infinite'}}></i><p>Loading…</p></div></td></tr>}
              {!loading && items.length===0 && <tr><td colSpan={10}><div className="empty-state" style={{padding:32}}><i className="ti ti-building"></i><p>No properties found</p></div></td></tr>}
              {!loading && items.map(p=>(
                <tr key={p.id}>
                  <td><div className="fw">{p.title}{p.source==='PUBLIC' && <span className="badge badge-rose" style={{marginLeft:6}}>From website</span>}</div><div className="text-muted">{p.builderName}</div>{p.source==='PUBLIC' && isPlatform && <div className="text-muted" style={{fontSize:11}}>{p.submitterName} · {p.submitterPhone}{p.submitterEmail ? ` · ${p.submitterEmail}` : ''}</div>}{p.reraNumber && <div className="text-muted" style={{fontSize:11}}>RERA: {p.reraNumber}</div>}</td>
                  <td>{p.tenant?.name || '—'}</td>
                  <td>{p.city}</td>
                  <td>{p.propertyType}{p.bhk ? ` · ${p.bhk}` : ''}</td>
                  <td style={{fontWeight:700}}>{p.priceDisplay}<div className="text-muted" style={{fontSize:11,fontWeight:400}}>{p.brokerage?.label}</div></td>
                  <td>{p.viewCount.toLocaleString()}</td>
                  <td>{p.leadCount}</td>
                  <td><span className={`badge ${STATUS_BADGE[p.status]||'badge-navy'}`}>{p.status}</span></td>
                  <td>
                    <div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
                      {p.isFeatured && <span className="badge badge-warning">Featured</span>}
                      {p.isVerified && <span className="badge badge-success">Verified</span>}
                      {!p.isFeatured && !p.isVerified && <span style={{color:'var(--text3)'}}>—</span>}
                    </div>
                  </td>
                  <td>
                    <div style={{display:'flex',gap:4}}>
                      {p.status==='DRAFT' && can('properties.edit') && <button className="btn btn-outline btn-sm" title="Submit for review" onClick={()=>submitForReview(p.id)}>Submit</button>}
                      {isPlatform && p.status==='PENDING_REVIEW' && <button className="btn btn-success btn-sm" title="Approve — makes it live on the website" onClick={()=>approve(p.id)}><i className="ti ti-check"></i> Approve</button>}
                      {isPlatform && p.status==='PENDING_REVIEW' && <button className="btn btn-danger btn-sm" title="Reject" onClick={()=>reject(p.id)}><i className="ti ti-x"></i> Reject</button>}
                      {can('properties.edit') && <button className="btn btn-outline btn-sm btn-icon" title="Questions & answers" onClick={()=>setModal({faq:p})}><i className="ti ti-help-circle"></i></button>}
                      {isPlatform && <button className="btn btn-outline btn-sm btn-icon" title={p.isFeatured?'Un-feature':'Feature'} onClick={()=>toggleFeatured(p)}><i className="ti ti-star"></i></button>}
                      <button className="btn btn-outline btn-sm btn-icon" title="Edit" onClick={()=>setModal(p)}><i className="ti ti-edit"></i></button>
                      <button className="btn btn-danger btn-sm btn-icon" title="Delete" onClick={()=>del(p.id)}><i className="ti ti-trash"></i></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card-footer" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <span className="text-muted">Showing {items.length} of {totalCount} properties</span>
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
