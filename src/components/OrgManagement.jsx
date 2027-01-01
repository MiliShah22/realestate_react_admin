import { useState, useEffect, useCallback, useMemo } from 'react';
import { gql } from '../lib/api.js';
import {
  COMPANY_PROFILE, UPDATE_COMPANY_PROFILE, UPDATE_COMPANY_SETTINGS, SET_COMPANY_ACTIVE,
  BRANCHES_LIST, CREATE_BRANCH, UPDATE_BRANCH, SET_HEAD_OFFICE, SET_BRANCH_ACTIVE, SET_BRANCH_USERS, DELETE_BRANCH,
  ROLES_LIST, PERMISSIONS_LIST, CREATE_ROLE, UPDATE_ROLE, SET_ROLE_PERMISSIONS, DELETE_ROLE,
  TEAM_MEMBERS, CREATE_TEAM_MEMBER, UPDATE_TEAM_MEMBER, SET_TEAM_MEMBER_ACTIVE, SET_USER_ACCESS, RESET_USER_PASSWORD, USER_ACTIVITY,
  PROJECTS_LIST,
  TEAM_LOGIN_LINK, REGENERATE_LOGIN_LINK, SET_LOGIN_LINK_OPTIONS,
} from '../lib/queries.js';
import { useToast, useAuth } from '../context/AppContext.jsx';

export const CITIES = ['Bengaluru','Mumbai','Gurugram','Pune','Hyderabad','Delhi','Chennai','Ahmedabad'];
const ACTIONS = ['view', 'create', 'edit', 'delete', 'approve', 'export'];
const Spinner = () => <div className="empty-state" style={{padding:32}}><i className="ti ti-loader-2" style={{animation:'spin 1s linear infinite'}}></i><p>Loading…</p></div>;
const Field = ({ label, children, full, required, error }) => <div className="form-group" style={full ? {gridColumn:'1/-1'} : undefined}><label className="form-label">{label}{required && <span className="req"> *</span>}</label>{children}{error ? <div className="form-error"><i className="ti ti-alert-circle"></i>{error}</div> : null}</div>;
const fmtDate = (d) => (d ? new Date(d).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—');

function Modal({ title, onClose, children, footer, wide }) {
  return (
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal" style={wide ? {maxWidth:720} : undefined}>
        <div className="modal-header"><span className="modal-title">{title}</span><button className="modal-close" onClick={onClose}><i className="ti ti-x"></i></button></div>
        <div className="modal-body" style={{maxHeight:'70vh',overflowY:'auto'}}>{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}

/* ══════════ Company Profile ══════════ */
const SETTING_TOGGLES = [
  ['leadAutoAssign', 'Auto-assign new leads'],
  ['requireListingApproval', 'Require approval before listings go live'],
  ['allowPublicReviews', 'Allow public reviews'],
  ['emailNotifications', 'Email notifications'],
  ['smsNotifications', 'SMS notifications'],
];

export function CompanyProfileTab({ tenantId }) {
  const toast = useToast();
  const { can, admin } = useAuth();
  const canEdit = can('company.edit');
  const canSettings = can('settings.edit');
  const isSuper = admin?.role === 'SUPER_ADMIN';
  const [form, setForm] = useState(null);
  const [settings, setSettings] = useState({});
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await gql(COMPANY_PROFILE, { id: tenantId });
      setForm(data.tenant);
      setSettings(data.tenant.settings || {});
    } catch (err) { toast(err.message, 'danger'); }
  }, [tenantId]);
  useEffect(() => { load(); }, [load]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const text = (k, props = {}) => <input className="form-control" value={form[k] || ''} onChange={e=>set(k, e.target.value)} disabled={!canEdit} {...props}/>;

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await gql(UPDATE_COMPANY_PROFILE, { id: tenantId, input: {
        name: form.name, legalName: form.legalName, phone: form.phone, gstin: form.gstin, pan: form.pan,
        website: form.website, about: form.about, establishedYear: form.establishedYear ? Number(form.establishedYear) : null,
        city: form.city, logoUrl: form.logoUrl,
        addressLine: form.addressLine, state: form.state, pincode: form.pincode,
        reraNumber: form.reraNumber, reraValidUntil: form.reraValidUntil || null,
        contactPerson: form.contactPerson, contactEmail: form.contactEmail, contactPhone: form.contactPhone,
        brandPrimaryColor: form.brandPrimaryColor, brandSecondaryColor: form.brandSecondaryColor, tagline: form.tagline,
      }});
      toast('Company profile updated');
      load();
    } catch (err) { toast(err.message, 'danger'); }
    finally { setSaving(false); }
  }

  async function saveSettings() {
    try {
      await gql(UPDATE_COMPANY_SETTINGS, { tenantId, settings: {
        timezone: settings.timezone || 'Asia/Kolkata', currency: settings.currency || 'INR',
        ...Object.fromEntries(SETTING_TOGGLES.map(([k]) => [k, !!settings[k]])),
      }});
      toast('Company settings saved');
    } catch (err) { toast(err.message, 'danger'); }
  }

  async function toggleActive() {
    const activating = form.status === 'SUSPENDED';
    let reason;
    if (!activating) { reason = prompt('Reason for deactivating this company? All its users will be signed out.'); if (reason === null) return; }
    try {
      await gql(SET_COMPANY_ACTIVE, { tenantId, isActive: activating, reason });
      toast(activating ? 'Company activated' : 'Company deactivated', activating ? 'success' : 'danger');
      load();
    } catch (err) { toast(err.message, 'danger'); }
  }

  if (!form) return <Spinner/>;
  return (
    <div className="post-form">
      {form.status === 'SUSPENDED' && <div className="card" style={{marginBottom:14,borderColor:'var(--danger,#c0392b)'}}><div className="card-body" style={{padding:'12px 18px'}}><b>Deactivated.</b> {form.suspensionReason || ''} Users of this company cannot sign in.</div></div>}
      <form onSubmit={save}>
        <div className="form-section">
          <h4>Company Details</h4>
          <div className="grid-2" style={{gap:14}}>
            <Field label="Display Name">{text('name')}</Field>
            <Field label="Legal Name">{text('legalName', { placeholder: 'As registered' })}</Field>
            <Field label="GSTIN">{text('gstin', { placeholder: '27AABCU9603R1ZM' })}</Field>
            <Field label="PAN">{text('pan', { placeholder: 'ABCDE1234F' })}</Field>
            <Field label="Phone">{text('phone')}</Field>
            <Field label="Billing Email"><input className="form-control" value={form.billingEmail||''} readOnly style={{background:'var(--bg)',cursor:'not-allowed'}}/></Field>
            <Field label="Website">{text('website', { placeholder: 'https://…' })}</Field>
            <Field label="Established Year">{text('establishedYear', { type: 'number' })}</Field>
            <Field label="Plan"><input className="form-control" value={form.plan?.name||'—'} readOnly style={{background:'var(--bg)',cursor:'not-allowed'}}/></Field>
            <Field label="Company Code (slug)"><input className="form-control" value={form.slug||''} readOnly style={{background:'var(--bg)',cursor:'not-allowed'}}/></Field>
          </div>
          <Field label="About"><textarea className="form-control" rows={3} value={form.about||''} onChange={e=>set('about',e.target.value)} disabled={!canEdit}/></Field>
        </div>

        <div className="form-section">
          <h4>Address</h4>
          <div className="grid-2" style={{gap:14}}>
            <Field label="Address" full>{text('addressLine')}</Field>
            <Field label="City"><select className="form-control" value={form.city||''} onChange={e=>set('city',e.target.value)} disabled={!canEdit}><option value="">—</option>{CITIES.map(c=><option key={c}>{c}</option>)}</select></Field>
            <Field label="State">{text('state')}</Field>
            <Field label="Pincode">{text('pincode', { placeholder: '6 digits' })}</Field>
          </div>
        </div>

        <div className="form-section">
          <h4>Contact Information</h4>
          <div className="grid-2" style={{gap:14}}>
            <Field label="Contact Person">{text('contactPerson')}</Field>
            <Field label="Contact Phone">{text('contactPhone')}</Field>
            <Field label="Contact Email" full>{text('contactEmail', { type: 'email' })}</Field>
          </div>
        </div>

        <div className="form-section">
          <h4>RERA</h4>
          <div className="grid-2" style={{gap:14}}>
            <Field label="RERA Registration No.">{text('reraNumber')}</Field>
            <Field label="RERA Valid Until">{text('reraValidUntil', { type: 'date' })}</Field>
          </div>
        </div>

        <div className="form-section">
          <h4>Branding</h4>
          <div className="grid-2" style={{gap:14}}>
            <Field label="Logo URL" full>
              <div style={{display:'flex',gap:12,alignItems:'center'}}>
                <div style={{flex:1}}>{text('logoUrl', { placeholder: 'https://…/logo.png' })}</div>
                {form.logoUrl && <img src={form.logoUrl} alt="logo" style={{height:40,maxWidth:120,objectFit:'contain',border:'1px solid var(--border)',borderRadius:6,padding:2}} onError={e=>{e.currentTarget.style.display='none';}}/>}
              </div>
            </Field>
            <Field label="Primary Colour"><div style={{display:'flex',gap:8}}><input type="color" value={form.brandPrimaryColor||'#6B1A2A'} onChange={e=>set('brandPrimaryColor',e.target.value)} disabled={!canEdit} style={{width:44,height:38,padding:2}}/>{text('brandPrimaryColor', { placeholder: '#6B1A2A' })}</div></Field>
            <Field label="Secondary Colour"><div style={{display:'flex',gap:8}}><input type="color" value={form.brandSecondaryColor||'#2D6A4F'} onChange={e=>set('brandSecondaryColor',e.target.value)} disabled={!canEdit} style={{width:44,height:38,padding:2}}/>{text('brandSecondaryColor', { placeholder: '#2D6A4F' })}</div></Field>
            <Field label="Tagline" full>{text('tagline')}</Field>
          </div>
        </div>
        {canEdit && <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save Company Profile'}</button>}
        {!canEdit && <p className="text-muted" style={{fontSize:12}}>You have view-only access to the company profile.</p>}
      </form>

      <div className="form-section" style={{marginTop:28}}>
        <h4>Company Settings</h4>
        <div className="grid-2" style={{gap:14,marginBottom:10}}>
          <Field label="Timezone"><select className="form-control" value={settings.timezone||'Asia/Kolkata'} onChange={e=>setSettings(s=>({...s,timezone:e.target.value}))} disabled={!canSettings}><option>Asia/Kolkata</option><option>Asia/Dubai</option><option>UTC</option></select></Field>
          <Field label="Currency"><select className="form-control" value={settings.currency||'INR'} onChange={e=>setSettings(s=>({...s,currency:e.target.value}))} disabled={!canSettings}><option>INR</option><option>USD</option><option>AED</option></select></Field>
        </div>
        {SETTING_TOGGLES.map(([k, label]) => (
          <label key={k} style={{display:'flex',alignItems:'center',gap:8,fontSize:13,marginBottom:8}}>
            <input type="checkbox" checked={!!settings[k]} onChange={e=>setSettings(s=>({...s,[k]:e.target.checked}))} disabled={!canSettings}/> {label}
          </label>
        ))}
        {canSettings && <button className="btn btn-primary btn-sm" onClick={saveSettings}>Save Settings</button>}
      </div>

      {isSuper && (
        <div className="form-section" style={{marginTop:28}}>
          <h4>Company Status</h4>
          <p style={{fontSize:13,color:'var(--text3)'}}>Status: <b>{form.status}</b>. Deactivating blocks every user of this company immediately.</p>
          <button className={`btn btn-sm ${form.status==='SUSPENDED'?'btn-primary':'btn-danger'}`} onClick={toggleActive}>{form.status==='SUSPENDED' ? 'Activate company' : 'Deactivate company'}</button>
        </div>
      )}
    </div>
  );
}

/* ══════════ Cities (branches in the API) ══════════ */
function BranchModal({ branch, managers, onClose, onSave }) {
  const [form, setForm] = useState({ name: branch?.name||'', code: branch?.code||'', city: branch?.city||'Bengaluru', addressLine: branch?.addressLine||'', state: branch?.state||'', pincode: branch?.pincode||'', phone: branch?.phone||'', altPhone: branch?.altPhone||'', email: branch?.email||'', managerId: branch?.manager?.id||'' });
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  const inp = (k, props={}) => <input className="form-control" value={form[k]} onChange={e=>set(k,e.target.value)} {...props}/>;
  return (
    <Modal title={branch ? 'Edit City' : 'Add City'} onClose={onClose} footer={<>
      <button className="btn btn-outline" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={!form.name || !form.city} onClick={()=>onSave({ ...form, managerId: form.managerId || null })}>{branch ? 'Save Changes' : 'Add City'}</button>
    </>}>
      <div className="grid-2" style={{gap:14}}>
        <Field label="City Name" full>{inp('name')}</Field>
        <Field label="Code">{inp('code', { placeholder: 'BLR-01' })}</Field>
        <Field label="Area / Locality"><select className="form-control" value={form.city} onChange={e=>set('city',e.target.value)}>{CITIES.map(c=><option key={c}>{c}</option>)}</select></Field>
        <Field label="Address" full>{inp('addressLine')}</Field>
        <Field label="State">{inp('state')}</Field>
        <Field label="Pincode">{inp('pincode')}</Field>
        <Field label="Phone">{inp('phone')}</Field>
        <Field label="Alternate Phone">{inp('altPhone')}</Field>
        <Field label="Email">{inp('email', { type: 'email' })}</Field>
        <Field label="City Manager"><select className="form-control" value={form.managerId} onChange={e=>set('managerId',e.target.value)}><option value="">Unassigned</option>{managers.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></Field>
      </div>
    </Modal>
  );
}

function BranchUsersModal({ branch, team, onClose, onSave }) {
  const [sel, setSel] = useState(new Set(team.filter(u => u.assignedBranches.some(b => b.id === branch.id)).map(u => u.id)));
  const toggle = (id) => setSel(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  return (
    <Modal title={`Users in ${branch.name}`} onClose={onClose} footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={()=>onSave([...sel])}>Save Assignment</button></>}>
      {team.filter(u => u.isActive).map(u => (
        <label key={u.id} style={{display:'flex',alignItems:'center',gap:8,padding:'6px 0',fontSize:13}}>
          <input type="checkbox" checked={sel.has(u.id)} onChange={()=>toggle(u.id)}/> {u.name} <span className="text-muted" style={{fontSize:11}}>{u.email}</span>
        </label>
      ))}
      {team.length === 0 && <p className="text-muted">No team members yet.</p>}
    </Modal>
  );
}

export function BranchesTab({ tenantId }) {
  const toast = useToast();
  const { can } = useAuth();
  const [items, setItems] = useState([]);
  const [team, setTeam] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [usersFor, setUsersFor] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await gql(BRANCHES_LIST, { tenantId });
      setItems(data.branches);
      if (can('users.view')) setTeam((await gql(TEAM_MEMBERS, { tenantId, pagination: { page: 1, pageSize: 100 } })).teamMembers.items);
    } catch (err) { toast(err.message, 'danger'); }
    finally { setLoading(false); }
  }, [tenantId, can]);
  useEffect(() => { load(); }, [load]);

  const run = async (fn, okMsg) => { try { await fn(); toast(okMsg); load(); } catch (err) { toast(err.message, 'danger'); } };

  return (
    <div>
      {modal !== null && <BranchModal branch={modal.id ? modal : null} managers={team.filter(u=>u.isActive)} onClose={()=>setModal(null)} onSave={async (form) => {
        try {
          if (modal.id) await gql(UPDATE_BRANCH, { id: modal.id, input: form });
          else await gql(CREATE_BRANCH, { tenantId, input: form });
          toast(modal.id ? 'City updated' : 'City added'); setModal(null); load();
        } catch (err) { toast(err.message, 'danger'); }
      }}/>}
      {usersFor && <BranchUsersModal branch={usersFor} team={team} onClose={()=>setUsersFor(null)} onSave={async (ids) => {
        await run(() => gql(SET_BRANCH_USERS, { branchId: usersFor.id, userIds: ids }), 'City users updated'); setUsersFor(null);
      }}/>}
      {can('branches.create') && <div style={{display:'flex',justifyContent:'flex-end',marginBottom:14}}><button className="btn btn-primary btn-sm" onClick={()=>setModal({})}><i className="ti ti-plus"></i> Add City</button></div>}
      {loading && <Spinner/>}
      {!loading && items.length===0 && <div className="empty-state" style={{padding:32}}><i className="ti ti-building-bank"></i><p>No cities yet</p></div>}
      <div style={{display:'flex',flexDirection:'column',gap:10}}>
        {items.map(b => (
          <div className="card" key={b.id} style={b.isActive ? undefined : {opacity:.65}}><div className="card-body" style={{padding:'14px 18px',display:'flex',alignItems:'center',gap:14,flexWrap:'wrap'}}>
            <div style={{flex:1,minWidth:220}}>
              <div style={{fontWeight:700,fontSize:14}}>{b.name}
                {b.isHeadOffice && <span className="badge badge-warning" style={{marginLeft:6}}>Head Office</span>}
                <span className={`badge ${b.isActive?'badge-success':'badge-navy'}`} style={{marginLeft:6}}>{b.isActive?'Active':'Inactive'}</span>
              </div>
              <div style={{fontSize:12,color:'var(--text3)'}}>{b.code ? `${b.code} · ` : ''}{b.addressLine ? `${b.addressLine}, ` : ''}{b.city}{b.state ? `, ${b.state}` : ''}{b.pincode ? ` ${b.pincode}` : ''}</div>
              <div style={{fontSize:12,color:'var(--text3)'}}>{b.phone || '—'}{b.altPhone ? ` / ${b.altPhone}` : ''} · {b.email || '—'} · Manager: {b.manager?.name || 'Unassigned'}</div>
            </div>
            <div style={{textAlign:'center'}}><div style={{fontWeight:700,fontSize:16}}>{b.staffCount}</div><div style={{fontSize:11,color:'var(--text3)'}}>Staff</div></div>
            <div style={{textAlign:'center'}}><div style={{fontWeight:700,fontSize:16}}>{b.projectCount}</div><div style={{fontSize:11,color:'var(--text3)'}}>Projects</div></div>
            <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
              {can('users.edit') && <button className="btn btn-outline btn-sm" onClick={()=>setUsersFor(b)}><i className="ti ti-users"></i> Users</button>}
              {can('branches.edit') && !b.isHeadOffice && b.isActive && <button className="btn btn-outline btn-sm" onClick={()=>run(()=>gql(SET_HEAD_OFFICE,{id:b.id}),'Head office updated')}>Make HQ</button>}
              {can('branches.edit') && !b.isHeadOffice && <button className="btn btn-outline btn-sm" onClick={()=>run(()=>gql(SET_BRANCH_ACTIVE,{id:b.id,isActive:!b.isActive}), b.isActive?'Branch deactivated':'Branch activated')}>{b.isActive?'Deactivate':'Activate'}</button>}
              {can('branches.edit') && <button className="btn btn-outline btn-sm btn-icon" onClick={()=>setModal(b)}><i className="ti ti-edit"></i></button>}
              {can('branches.delete') && !b.isHeadOffice && <button className="btn btn-danger btn-sm btn-icon" onClick={()=>{ if (confirm('Delete this city?')) run(()=>gql(DELETE_BRANCH,{id:b.id}),'City deleted'); }}><i className="ti ti-trash"></i></button>}
            </div>
          </div></div>
        ))}
      </div>
    </div>
  );
}

/* ══════════ Roles & Permissions ══════════ */
function PermissionMatrix({ permissions, selected, setSelected, readOnly }) {
  const modules = useMemo(() => {
    const m = new Map();
    permissions.forEach(p => { if (!m.has(p.module)) m.set(p.module, { label: p.category, actions: {} }); m.get(p.module).actions[p.action] = p.code; });
    return [...m.entries()];
  }, [permissions]);
  const flip = (codes, on) => setSelected(s => { const n = new Set(s); codes.forEach(c => on ? n.add(c) : n.delete(c)); return n; });
  const colCodes = (a) => modules.map(([, m]) => m.actions[a]).filter(Boolean);
  return (
    <div className="table-wrap"><table className="data-table" style={{fontSize:12}}>
      <thead><tr><th>Module</th><th style={{textAlign:'center'}}>All</th>{ACTIONS.map(a => (
        <th key={a} style={{textAlign:'center',textTransform:'capitalize'}}>
          {a}{!readOnly && <div><input type="checkbox" title={`All ${a}`} checked={colCodes(a).every(c=>selected.has(c))} onChange={e=>flip(colCodes(a), e.target.checked)}/></div>}
        </th>))}</tr></thead>
      <tbody>{modules.map(([mod, m]) => {
        const codes = Object.values(m.actions);
        return (
          <tr key={mod}>
            <td className="fw">{m.label}</td>
            <td style={{textAlign:'center'}}><input type="checkbox" disabled={readOnly} checked={codes.every(c=>selected.has(c))} onChange={e=>flip(codes, e.target.checked)}/></td>
            {ACTIONS.map(a => <td key={a} style={{textAlign:'center'}}>{m.actions[a] ? <input type="checkbox" disabled={readOnly} checked={selected.has(m.actions[a])} onChange={e=>flip([m.actions[a]], e.target.checked)}/> : <span className="text-muted">·</span>}</td>)}
          </tr>
        );
      })}</tbody>
    </table></div>
  );
}

function RoleModal({ permissions, role, onClose, onSave }) {
  const [name, setName] = useState(role?.name || '');
  const [description, setDescription] = useState(role?.description || '');
  const [branchScope, setBranchScope] = useState(role?.branchScope || 'ALL');
  const [projectScope, setProjectScope] = useState(role?.projectScope || 'ALL');
  const [selected, setSelected] = useState(new Set((role?.permissions||[]).map(p=>p.code)));
  const locked = !!role?.locked;
  return (
    <Modal wide title={role ? (locked ? `${role.name} (locked)` : 'Edit Role') : 'New Role'} onClose={onClose} footer={<>
      <button className="btn btn-outline" onClick={onClose}>Close</button>
      {!locked && <button className="btn btn-primary" disabled={!name.trim()} onClick={()=>onSave({ name, description, branchScope, projectScope, codes: [...selected] })}>Save Role</button>}
    </>}>
      <div className="grid-2" style={{gap:14,marginBottom:14}}>
        <Field label="Role Name"><input className="form-control" value={name} onChange={e=>setName(e.target.value)} disabled={role?.isSystem} placeholder="Sales Manager"/></Field>
        <Field label="Description"><input className="form-control" value={description} onChange={e=>setDescription(e.target.value)} disabled={role?.isSystem}/></Field>
        <Field label="City access"><select className="form-control" value={branchScope} onChange={e=>setBranchScope(e.target.value)} disabled={locked}><option value="ALL">All branches</option><option value="ASSIGNED">Only assigned branches</option></select></Field>
        <Field label="Project access"><select className="form-control" value={projectScope} onChange={e=>setProjectScope(e.target.value)} disabled={locked}><option value="ALL">All projects</option><option value="ASSIGNED">Only assigned projects</option></select></Field>
      </div>
      <div className="form-label" style={{marginBottom:8}}>Permissions {locked && <span className="text-muted">(Administrator always has full access)</span>}</div>
      <PermissionMatrix permissions={permissions} selected={locked ? new Set(permissions.map(p=>p.code)) : selected} setSelected={setSelected} readOnly={locked}/>
    </Modal>
  );
}

export function RolesTab({ tenantId }) {
  const toast = useToast();
  const { can } = useAuth();
  const [roles, setRoles] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [r, p] = await Promise.all([gql(ROLES_LIST, { tenantId }), gql(PERMISSIONS_LIST)]);
      setRoles(r.roles); setPermissions(p.permissions);
    } catch (err) { toast(err.message, 'danger'); }
    finally { setLoading(false); }
  }, [tenantId]);
  useEffect(() => { load(); }, [load]);

  async function save({ name, description, branchScope, projectScope, codes }) {
    try {
      let id = modal.id;
      if (!id) id = (await gql(CREATE_ROLE, { tenantId, input: { name, description, branchScope, projectScope } })).createRole.id;
      else await gql(UPDATE_ROLE, { id, input: { ...(modal.isSystem ? {} : { name, description }), branchScope, projectScope } });
      await gql(SET_ROLE_PERMISSIONS, { roleId: id, permissionCodes: codes });
      toast('Role saved'); setModal(null); load();
    } catch (err) { toast(err.message, 'danger'); load(); }
  }
  async function del(id) {
    if (!confirm('Delete this role?')) return;
    try { await gql(DELETE_ROLE, { id }); toast('Role deleted', 'danger'); load(); } catch (err) { toast(err.message, 'danger'); }
  }

  return (
    <div>
      {modal !== null && <RoleModal permissions={permissions} role={modal.id ? modal : null} onClose={()=>setModal(null)} onSave={save}/>}
      {can('roles.create') && <div style={{display:'flex',justifyContent:'flex-end',marginBottom:14}}><button className="btn btn-primary btn-sm" onClick={()=>setModal({})}><i className="ti ti-plus"></i> New Role</button></div>}
      {loading && <Spinner/>}
      <div style={{display:'flex',flexDirection:'column',gap:10}}>
        {roles.map(r => (
          <div className="card" key={r.id}><div className="card-body" style={{padding:'14px 18px'}}>
            <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:8,flexWrap:'wrap'}}>
              <div style={{flex:1,minWidth:200}}>
                <div style={{fontWeight:700,fontSize:14}}>{r.name} {r.isSystem && <span className="badge badge-navy" style={{marginLeft:6}}>Built-in</span>}</div>
                <div style={{fontSize:12,color:'var(--text3)'}}>{r.description || 'No description'} · {r.userCount} member{r.userCount===1?'':'s'} · Cities: {r.branchScope==='ALL'?'all':'assigned only'} · Projects: {r.projectScope==='ALL'?'all':'assigned only'}</div>
              </div>
              <button className="btn btn-outline btn-sm" onClick={()=>setModal(r)}>{can('roles.edit') && !r.locked ? 'Edit' : 'View'}</button>
              {can('roles.delete') && !r.isSystem && <button className="btn btn-danger btn-sm btn-icon" onClick={()=>del(r.id)}><i className="ti ti-trash"></i></button>}
            </div>
            <div style={{fontSize:12,color:'var(--text3)'}}>{r.permissions.length} of {permissions.length || '…'} permissions granted</div>
          </div></div>
        ))}
      </div>
    </div>
  );
}

/* ══════════ Team ══════════ */
const copyText = async (t) => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };
const personalUrl = (slug) => `${window.location.origin}/t/${slug}`;
const inviteUrl = (token) => `${window.location.origin}/invite/${token}`;

function CopyRow({ label, value, hint }) {
  const toast = useToast();
  return (
    <div className="form-group">
      <label className="form-label">{label}</label>
      <div style={{display:'flex',gap:8}}>
        <input className="form-control" readOnly value={value} onFocus={e=>e.target.select()} style={{fontSize:12}}/>
        <button className="btn btn-outline btn-sm" type="button" onClick={async()=>toast(await copyText(value) ? 'Link copied' : 'Select the link and copy it manually', 'info')}><i className="ti ti-copy"></i> Copy</button>
      </div>
      {hint && <div className="form-hint">{hint}</div>}
    </div>
  );
}

/** Shown once after adding a member / issuing a reset: the one-time invite link plus the member's personal sign-in link. */
function ShareLinksModal({ title, note, token, loginSlug, onClose }) {
  return (
    <Modal title={title} onClose={onClose} footer={<button className="btn btn-primary" onClick={onClose}>Done</button>}>
      <p style={{fontSize:13,marginTop:0,marginBottom:16}}>{note}</p>
      {token && <CopyRow label="1. Invite link — sets their password" value={inviteUrl(token)} hint="One-time, valid for 24 hours. Shown only now; you can issue a new one from the member's link settings."/>}
      {loginSlug && <CopyRow label={token ? '2. Personal sign-in link — they use this to sign in' : 'Personal sign-in link'} value={personalUrl(loginSlug)} hint="Only this member's account can sign in through it. You can view, replace or switch it off later from the link icon in the team list."/>}
    </Modal>
  );
}

function LoginLinkModal({ member, onClose, onIssueInvite }) {
  const toast = useToast();
  const [link, setLink] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { gql(TEAM_LOGIN_LINK, { userId: member.id }).then(d => setLink(d.teamLoginLink)).catch(e => setErr(e.message)); }, [member.id]);
  async function act(fn, okMsg) {
    setBusy(true); setErr('');
    try { const d = await fn(); setLink(Object.values(d)[0]); toast(okMsg); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }
  return (
    <Modal title={`Sign-in link — ${member.name}`} onClose={onClose} footer={<button className="btn btn-primary" onClick={onClose}>Close</button>}>
      {err && <div className="form-alert"><i className="ti ti-alert-circle"></i><span>{err}</span></div>}
      {!link && !err && <Spinner/>}
      {link && <>
        <CopyRow label="Personal sign-in link" value={link.loginSlug ? personalUrl(link.loginSlug) : ''} hint="Send this only to the member. Only their own account can sign in through it."/>
        <div style={{display:'flex',flexDirection:'column',gap:10,margin:'4px 0 16px'}}>
          <label style={{fontSize:13,display:'flex',gap:8,alignItems:'flex-start'}}><input type="checkbox" disabled={busy} checked={link.enabled} onChange={e=>act(()=>gql(SET_LOGIN_LINK_OPTIONS,{userId:member.id,enabled:e.target.checked}), e.target.checked?'Link switched on':'Link switched off')}/><span><b>Link is on</b><br/><span className="text-muted" style={{fontSize:12}}>Switch off to block sign-in through it without deleting the account.</span></span></label>
          <label style={{fontSize:13,display:'flex',gap:8,alignItems:'flex-start'}}><input type="checkbox" disabled={busy} checked={link.required} onChange={e=>act(()=>gql(SET_LOGIN_LINK_OPTIONS,{userId:member.id,required:e.target.checked}), e.target.checked?'Member must use their link':'Member can also use the normal login page')}/><span><b>Only allow sign-in through this link</b><br/><span className="text-muted" style={{fontSize:12}}>When on, the normal login page refuses this member.</span></span></label>
        </div>
        <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
          <button className="btn btn-outline btn-sm" disabled={busy} onClick={()=>{ if (confirm('Replace this link? The current link stops working immediately.')) act(()=>gql(REGENERATE_LOGIN_LINK,{userId:member.id}),'New link created'); }}><i className="ti ti-refresh"></i> Replace link</button>
          {onIssueInvite && <button className="btn btn-outline btn-sm" disabled={busy} onClick={()=>onIssueInvite(member)}><i className="ti ti-key"></i> New invite / reset link</button>}
        </div>
        {link.rotatedAt && <p className="text-muted" style={{fontSize:11,marginTop:12}}>Link created {fmtDate(link.rotatedAt)}.</p>}
      </>}
    </Modal>
  );
}

function MemberModal({ member, roles, branches, projects, canOwner, onClose, onSave }) {
  const edit = !!member;
  const [f, setF] = useState({ name: member?.name||'', email: member?.email||'', phone: member?.phone||'', city: member?.city||'', role: member?.role||'FRANCHISE_STAFF', password: '', customRoleId: member?.customRole?.id||'', primaryBranchId: member?.branch?.id||'', branchIds: new Set((member?.assignedBranches||[]).map(b=>b.id)), projectIds: new Set(member?.assignedProjectIds||[]) });
  const set = (k,v) => setF(x=>({...x,[k]:v}));
  const flip = (k, id) => setF(x => { const n = new Set(x[k]); n.has(id) ? n.delete(id) : n.add(id); return { ...x, [k]: n }; });
  const [tried, setTried] = useState(false);
  const pwRules = [[f.password.length >= 8, 'At least 8 characters'], [/[A-Z]/.test(f.password), 'One uppercase letter'], [/[0-9]/.test(f.password), 'One number'], [/[^A-Za-z0-9]/.test(f.password), 'One special character (e.g. @ # !)']];
  const errs = {};
  if (f.name.trim().length < 2) errs.name = 'Enter the member\u2019s name.';
  if (!edit && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) errs.email = 'Enter a valid email address.';
  if (f.phone.trim() && !/^\+?[0-9][0-9\s-]{6,17}$/.test(f.phone.trim())) errs.phone = 'Phone number looks invalid.';
  if (!edit && f.password && pwRules.some(([ok]) => !ok)) errs.password = 'Password is too weak: ' + pwRules.filter(([ok]) => !ok).map(([, t]) => t.toLowerCase()).join(', ') + '.';
  const submit = () => { setTried(true); if (Object.keys(errs).length) return; onSave({ ...f, name: f.name.trim(), email: f.email.trim(), branchIds: [...f.branchIds], projectIds: [...f.projectIds] }); };
  return (
    <Modal wide title={edit ? 'Edit Team Member' : 'Add Team Member'} onClose={onClose} footer={<>
      <button className="btn btn-outline" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" onClick={submit}>{edit ? 'Save' : 'Create'}</button>
    </>}>
      <div className="grid-2" style={{gap:14}}>
        <Field label="Name" required error={tried && errs.name}><input className="form-control" value={f.name} onChange={e=>set('name',e.target.value)}/></Field>
        <Field label="Email" required={!edit} error={tried && errs.email}><input className="form-control" value={f.email} disabled={edit} onChange={e=>set('email',e.target.value)}/></Field>
        <Field label="Phone" error={tried && errs.phone}><input className="form-control" value={f.phone} onChange={e=>set('phone',e.target.value)}/></Field>
        <Field label="City"><input className="form-control" value={f.city} onChange={e=>set('city',e.target.value)}/></Field>
        {canOwner && <Field label="Account type"><select className="form-control" value={f.role} onChange={e=>set('role',e.target.value)}><option value="FRANCHISE_STAFF">Staff</option><option value="FRANCHISE_OWNER">Owner (full access)</option></select></Field>}
        {!edit && <Field label="Initial password (optional)" error={errs.password && f.password && errs.password}>
          <input className="form-control" type="password" autoComplete="new-password" value={f.password} onChange={e=>set('password',e.target.value)} placeholder="Leave empty to send an invite link instead"/>
          {f.password && <div style={{fontSize:12,marginTop:6,display:'flex',flexWrap:'wrap',gap:'2px 12px'}}>{pwRules.map(([ok,t])=><span key={t} style={{color:ok?'#176b3a':'#b3261e'}}>{ok?'✓':'✗'} {t}</span>)}</div>}
        </Field>}
        {!edit && f.role === 'FRANCHISE_STAFF' && <>
          <Field label="Role"><select className="form-control" value={f.customRoleId} onChange={e=>set('customRoleId',e.target.value)}><option value="">Default staff access</option>{roles.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>
          <Field label="Primary city"><select className="form-control" value={f.primaryBranchId} onChange={e=>set('primaryBranchId',e.target.value)}><option value="">None</option>{branches.filter(b=>b.isActive).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          <Field label="Cities" full><div style={{display:'flex',flexWrap:'wrap',gap:8}}>{branches.filter(b=>b.isActive).map(b=><label key={b.id} style={{fontSize:13}}><input type="checkbox" checked={f.branchIds.has(b.id)} onChange={()=>flip('branchIds',b.id)}/> {b.name}</label>)}</div></Field>
          <Field label="Projects" full><div style={{display:'flex',flexWrap:'wrap',gap:8}}>{projects.map(p=><label key={p.id} style={{fontSize:13}}><input type="checkbox" checked={f.projectIds.has(p.id)} onChange={()=>flip('projectIds',p.id)}/> {p.name}</label>)}{projects.length===0 && <span className="text-muted" style={{fontSize:12}}>No projects yet</span>}</div></Field>
        </>}
      </div>
    </Modal>
  );
}

function AccessModal({ member, roles, branches, projects, onClose, onSave }) {
  const [roleId, setRoleId] = useState(member.customRole?.id || '');
  const [primary, setPrimary] = useState(member.branch?.id || '');
  const [bset, setB] = useState(new Set(member.assignedBranches.map(b=>b.id)));
  const [pset, setP] = useState(new Set(member.assignedProjectIds));
  const flip = (setter, id) => setter(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const owner = member.role === 'FRANCHISE_OWNER';
  return (
    <Modal wide title={`Access — ${member.name}`} onClose={onClose} footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={()=>onSave({ customRoleId: owner ? null : (roleId || null), primaryBranchId: primary || null, branchIds: [...bset], projectIds: [...pset] })}>Save Access</button></>}>
      {owner && <p className="text-muted" style={{fontSize:12}}>Owners have full access to every module; only city and project membership can be set.</p>}
      <div className="grid-2" style={{gap:14}}>
        {!owner && <Field label="Role"><select className="form-control" value={roleId} onChange={e=>setRoleId(e.target.value)}><option value="">Default staff access</option>{roles.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>}
        <Field label="Primary city"><select className="form-control" value={primary} onChange={e=>{ setPrimary(e.target.value); if (e.target.value) setB(s=>new Set(s).add(e.target.value)); }}><option value="">None</option>{branches.filter(b=>b.isActive).map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
        <Field label="City access" full><div style={{display:'flex',flexWrap:'wrap',gap:8}}>{branches.filter(b=>b.isActive).map(b=><label key={b.id} style={{fontSize:13}}><input type="checkbox" checked={bset.has(b.id)} onChange={()=>flip(setB,b.id)}/> {b.name}</label>)}</div></Field>
        <Field label="Project access" full><div style={{display:'flex',flexWrap:'wrap',gap:8}}>{projects.map(p=><label key={p.id} style={{fontSize:13}}><input type="checkbox" checked={pset.has(p.id)} onChange={()=>flip(setP,p.id)}/> {p.name}</label>)}{projects.length===0 && <span className="text-muted" style={{fontSize:12}}>No projects yet</span>}</div></Field>
      </div>
      <p className="text-muted" style={{fontSize:11}}>City/project lists restrict the user only if their role is set to “assigned only”.</p>
    </Modal>
  );
}

function ActivityModal({ member, onClose }) {
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { gql(USER_ACTIVITY, { userId: member.id, pagination: { page: 1, pageSize: 50 } }).then(d => setItems(d.userActivity.items)).catch(e => setErr(e.message)); }, [member.id]);
  const label = (a) => a.replace(/[._]/g, ' ');
  return (
    <Modal wide title={`Activity — ${member.name}`} onClose={onClose} footer={<button className="btn btn-primary" onClick={onClose}>Close</button>}>
      {err && <p style={{color:'var(--danger,#c0392b)'}}>{err}</p>}
      {!items && !err && <Spinner/>}
      {items && items.length === 0 && <p className="text-muted">No activity recorded yet.</p>}
      {items && items.map(a => (
        <div key={a.id} style={{display:'flex',gap:12,padding:'8px 0',borderBottom:'1px solid var(--border)',fontSize:13}}>
          <div style={{width:150,color:'var(--text3)',fontSize:12}}>{fmtDate(a.createdAt)}</div>
          <div style={{flex:1}}><b style={{textTransform:'capitalize'}}>{label(a.action)}</b>{a.actorName && <span className="text-muted"> · by {a.actorName}</span>}</div>
        </div>
      ))}
    </Modal>
  );
}

export function TeamTab({ tenantId }) {
  const toast = useToast();
  const { can, admin } = useAuth();
  const canOwner = admin?.role === 'FRANCHISE_OWNER' || ['SUPER_ADMIN', 'SUPPORT_AGENT'].includes(admin?.role);
  const [items, setItems] = useState([]);
  const [roles, setRoles] = useState([]);
  const [branches, setBranches] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(''); const [status, setStatus] = useState(''); const [branchFilter, setBranchFilter] = useState('');
  const [modal, setModal] = useState(null); // {type, member}
  const [token, setToken] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [u, r, b, p] = await Promise.all([
        gql(TEAM_MEMBERS, { tenantId, search: q || null, status: status || null, branchId: branchFilter || null, pagination: { page: 1, pageSize: 100 } }),
        can('roles.view') ? gql(ROLES_LIST, { tenantId }) : { roles: [] },
        can('branches.view') ? gql(BRANCHES_LIST, { tenantId }) : { branches: [] },
        can('projects.view') ? gql(PROJECTS_LIST, { tenantId, pagination: { page: 1, pageSize: 100 } }) : { projects: { items: [] } },
      ]);
      setItems(u.teamMembers.items); setRoles(r.roles); setBranches(b.branches); setProjects(p.projects.items);
    } catch (err) { toast(err.message, 'danger'); }
    finally { setLoading(false); }
  }, [tenantId, q, status, branchFilter, can]);
  useEffect(() => { const t = setTimeout(load, q ? 300 : 0); return () => clearTimeout(t); }, [load]);

  const run = async (fn, okMsg) => { try { const r = await fn(); toast(okMsg); load(); return r; } catch (err) { toast(err.message, 'danger'); } };

  async function create(f) {
    const r = await run(() => gql(CREATE_TEAM_MEMBER, { tenantId, input: {
      name: f.name, email: f.email, phone: f.phone || null, city: f.city || null, role: f.role,
      password: f.password || null, customRoleId: f.role === 'FRANCHISE_STAFF' ? (f.customRoleId || null) : null,
      primaryBranchId: f.primaryBranchId || null, branchIds: f.branchIds, projectIds: f.projectIds,
    }}), 'Team member created');
    if (!r) return;   // server refused — keep the form open so the error stays next to the fields
    setModal(null);
    if (r?.createTeamMember) {
      const { inviteToken, loginSlug } = r.createTeamMember;
      setToken({ title: 'Team member added', note: inviteToken ? `${f.name} has no password yet. Send them both links: the invite link to set a password, then their personal link to sign in.` : `${f.name} can sign in with the password you set, using their personal link.`, token: inviteToken, loginSlug });
    }
  }
  async function reset(m) {
    if (!confirm(`Reset the password for ${m.name}? They will be signed out everywhere.`)) return;
    const r = await run(() => gql(RESET_USER_PASSWORD, { userId: m.id }), 'Password reset issued');
    if (r?.resetUserPassword?.resetToken) {
      const link = await gql(TEAM_LOGIN_LINK, { userId: m.id }).then(d => d.teamLoginLink).catch(() => null);
      setToken({ title: 'Invite / password reset link', note: 'Send this one-time link to the member so they can choose a new password. All their sessions were signed out.', token: r.resetUserPassword.resetToken, loginSlug: link?.loginSlug });
    }
  }

  return (
    <div>
      {modal?.type === 'add' && <MemberModal roles={roles} branches={branches} projects={projects} canOwner={canOwner} onClose={()=>setModal(null)} onSave={create}/>}
      {modal?.type === 'edit' && <MemberModal member={modal.member} roles={roles} branches={branches} projects={projects} canOwner={canOwner && modal.member.role !== undefined} onClose={()=>setModal(null)} onSave={async (f)=>{ await run(()=>gql(UPDATE_TEAM_MEMBER,{id:modal.member.id,input:{name:f.name,phone:f.phone||null,city:f.city||null,...(canOwner && f.role!==modal.member.role?{role:f.role}:{})}}),'Member updated'); setModal(null); }}/>}
      {modal?.type === 'access' && <AccessModal member={modal.member} roles={roles} branches={branches} projects={projects} onClose={()=>setModal(null)} onSave={async (input)=>{ await run(()=>gql(SET_USER_ACCESS,{userId:modal.member.id,input}),'Access updated'); setModal(null); }}/>}
      {modal?.type === 'activity' && <ActivityModal member={modal.member} onClose={()=>setModal(null)}/>}
      {token && <ShareLinksModal {...token} onClose={()=>setToken(null)}/>}
      {modal?.type === 'link' && <LoginLinkModal member={modal.member} onClose={()=>setModal(null)} onIssueInvite={async (m)=>{ setModal(null); await reset(m); }}/>}

      <div style={{display:'flex',gap:10,marginBottom:14,flexWrap:'wrap',alignItems:'center'}}>
        <input className="form-control" style={{maxWidth:240}} placeholder="Search name or email…" value={q} onChange={e=>setQ(e.target.value)}/>
        <select className="form-control" style={{maxWidth:160}} value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select>
        <select className="form-control" style={{maxWidth:200}} value={branchFilter} onChange={e=>setBranchFilter(e.target.value)}><option value="">All branches</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select>
        <div style={{flex:1}}/>
        {can('users.create') && <button className="btn btn-primary btn-sm" onClick={()=>setModal({type:'add'})}><i className="ti ti-plus"></i> Add Member</button>}
      </div>
      {loading && <Spinner/>}
      {!loading && items.length===0 && <div className="empty-state" style={{padding:32}}><i className="ti ti-users"></i><p>No team members found</p></div>}
      {!loading && items.length > 0 && (
        <div className="card"><div className="table-wrap"><table className="data-table">
          <thead><tr><th>Name</th><th>Account</th><th>Role</th><th>Cities</th><th>Status</th><th>Last login</th><th></th></tr></thead>
          <tbody>{items.map(u => (
            <tr key={u.id} style={u.isActive ? undefined : {opacity:.6}}>
              <td className="fw">{u.name}<div style={{fontSize:11,color:'var(--text3)'}}>{u.email}</div></td>
              <td><span className="badge badge-navy">{u.role === 'FRANCHISE_OWNER' ? 'Owner' : 'Staff'}</span></td>
              <td>{u.role === 'FRANCHISE_OWNER' ? 'Full access' : (u.customRole?.name || 'Default staff')}</td>
              <td style={{fontSize:12}}>{u.assignedBranches.map(b=>b.name).join(', ') || '—'}</td>
              <td><span className={`badge ${u.isActive?'badge-success':'badge-warning'}`}>{u.isActive?'Active':'Inactive'}</span></td>
              <td style={{fontSize:12}}>{fmtDate(u.lastLoginAt)}</td>
              <td><div style={{display:'flex',gap:4,flexWrap:'wrap'}}>
                {can('users.edit') && <button className="btn btn-outline btn-sm btn-icon" title="Edit" onClick={()=>setModal({type:'edit',member:u})}><i className="ti ti-edit"></i></button>}
                {can('users.edit') && <button className="btn btn-outline btn-sm btn-icon" title="Role, cities & projects" onClick={()=>setModal({type:'access',member:u})}><i className="ti ti-shield"></i></button>}
                {can('users.view') && <button className="btn btn-outline btn-sm btn-icon" title="Activity" onClick={()=>setModal({type:'activity',member:u})}><i className="ti ti-history"></i></button>}
                {can('users.edit') && <button className="btn btn-outline btn-sm btn-icon" title="Personal sign-in link" onClick={()=>setModal({type:'link',member:u})}><i className="ti ti-link"></i></button>}
                {can('users.edit') && u.isActive && <button className="btn btn-outline btn-sm btn-icon" title="Reset password" onClick={()=>reset(u)}><i className="ti ti-key"></i></button>}
                {can('users.edit') && u.id !== admin?.id && <button className={`btn btn-sm ${u.isActive?'btn-danger':'btn-primary'}`} onClick={()=>run(()=>gql(SET_TEAM_MEMBER_ACTIVE,{id:u.id,isActive:!u.isActive}), u.isActive?'User deactivated':'User activated')}>{u.isActive?'Deactivate':'Activate'}</button>}
              </div></td>
            </tr>))}</tbody>
        </table></div></div>
      )}
    </div>
  );
}
