import { useState, useEffect, useCallback, useMemo } from 'react';
import { gql } from '../lib/api.js';
import { useAuth, useToast, PLATFORM_ROLES } from '../context/AppContext.jsx';
import { Modal, Field, Spinner, inr } from '../components/ProjectManagement.jsx';
import { TENANTS_LIST, DELETE_LEAD } from '../lib/queries.js';

const STAGES = [['NEW', 'New', '#3b82f6'], ['CONTACTED', 'Contacted', '#f59e0b'], ['SITE_VISIT', 'Site visit', '#8b5cf6'], ['NEGOTIATION', 'Negotiation', '#ec4899'], ['WON', 'Won', '#16a34a'], ['LOST', 'Lost', '#9ca3af']];
const SL = Object.fromEntries(STAGES.map(([k, l]) => [k, l]));
const SOURCES = ['WEBSITE', 'SEARCH', 'WALK_IN', 'PHONE', 'REFERRAL', 'SOCIAL', 'AD', 'PORTAL', 'OTHER'];
const TASK_KINDS = [['FOLLOW_UP', 'Follow-up'], ['CALL', 'Call'], ['SITE_VISIT', 'Site visit'], ['MEETING', 'Meeting'], ['OTHER', 'Other']];
const nice = (s) => (s || '').toLowerCase().replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
const when = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '');
const LEAD = `id tenantId stage contactName contactPhone contactEmail source city interestedIn propertyId propertyTitle budgetPaise expectedValuePaise message lostReason nextFollowUpAt openTasks createdAt updatedAt assignee{id name role}`;
const DETAIL = `${LEAD} notes{id body createdAt author{name}} tasks{id title kind dueAt doneAt overdue assignee{name}} timeline{id type summary createdAt actor{name}}`;
const Q = {
  leads: `query($f:CrmFilterInput){crmLeads(filter:$f){${LEAD}}}`,
  lead: `query($id:ID!){crmLead(id:$id){${DETAIL}}}`,
  dash: `query($t:ID){crmDashboard(tenantId:$t){total newThisWeek open won lost conversionPercent wonValuePaise pipelineValuePaise unassigned overdueTasks dueToday byStage{stage count valuePaise} bySource{source count} byAssignee{assignee{id name} count won}}}`,
  tasks: `query($t:ID,$s:String,$m:Boolean){crmTasks(tenantId:$t,status:$s,mine:$m){id leadId leadName title kind dueAt doneAt overdue assignee{name}}}`,
  team: `query($t:ID){crmTeam(tenantId:$t){id name role}}`,
  create: `mutation($i:CrmLeadInput!,$t:ID){crmCreateLead(input:$i,tenantId:$t){id}}`,
  update: `mutation($id:ID!,$i:CrmLeadUpdateInput!){crmUpdateLead(id:$id,input:$i){id}}`,
  move: `mutation($id:ID!,$s:CrmStage!,$r:String){crmMoveLead(id:$id,stage:$s,lostReason:$r){id}}`,
  assign: `mutation($id:ID!,$a:ID){crmAssignLead(id:$id,assigneeId:$a){id}}`,
  note: `mutation($id:ID!,$b:String!){crmAddNote(id:$id,body:$b){id}}`,
  task: `mutation($id:ID!,$i:CrmTaskInput!){crmAddTask(id:$id,input:$i){id}}`,
  done: `mutation($id:ID!,$d:Boolean!){crmSetTaskDone(taskId:$id,done:$d){id}}`,
  deltask: `mutation($id:ID!){crmDeleteTask(taskId:$id){id}}`,
};
const rupees = (v) => (v == null || v === '' ? null : Math.round(Number(v) * 100));

export default function CrmPage() {
  const { admin, can } = useAuth(); const toast = useToast();
  const isPlatform = PLATFORM_ROLES.includes(admin?.role);
  const [view, setView] = useState('dashboard');
  const [companies, setCompanies] = useState([]); const [tenantId, setTenantId] = useState('');
  const [team, setTeam] = useState([]);
  const [filters, setFilters] = useState({ search: '', source: '', assigneeId: '' });
  const [leads, setLeads] = useState(null); const [dash, setDash] = useState(null); const [tasks, setTasks] = useState(null); const [taskFilter, setTaskFilter] = useState('OPEN');
  const [openId, setOpenId] = useState(null); const [adding, setAdding] = useState(false); const [lostFor, setLostFor] = useState(null);
  const [drag, setDrag] = useState(null);

  useEffect(() => { if (isPlatform) gql(TENANTS_LIST, { pagination: { page: 1, pageSize: 100 } }).then((d) => setCompanies(d.tenants.items)).catch(() => {}); }, [isPlatform]);
  useEffect(() => { gql(Q.team, { t: tenantId || null }).then((d) => setTeam(d.crmTeam)).catch(() => setTeam([])); }, [tenantId]);

  const loadLeads = useCallback(async () => {
    const f = { tenantId: tenantId || null, search: filters.search || null, source: filters.source || null, ...(filters.assigneeId === '__none' ? { unassigned: true } : filters.assigneeId ? { assigneeId: filters.assigneeId } : {}) };
    try { setLeads((await gql(Q.leads, { f })).crmLeads); } catch (e) { toast(e.message, 'danger'); setLeads([]); }
  }, [tenantId, filters]);
  const loadDash = useCallback(async () => { try { setDash((await gql(Q.dash, { t: tenantId || null })).crmDashboard); } catch (e) { toast(e.message, 'danger'); } }, [tenantId]);
  const loadTasks = useCallback(async () => { try { setTasks((await gql(Q.tasks, { t: tenantId || null, s: taskFilter, m: false })).crmTasks); } catch (e) { toast(e.message, 'danger'); setTasks([]); } }, [tenantId, taskFilter]);
  const refresh = useCallback(() => { loadLeads(); loadDash(); loadTasks(); }, [loadLeads, loadDash, loadTasks]);
  useEffect(() => { const t = setTimeout(loadLeads, filters.search ? 250 : 0); return () => clearTimeout(t); }, [loadLeads]);
  useEffect(() => { loadDash(); }, [loadDash]);
  useEffect(() => { loadTasks(); }, [loadTasks]);

  const byStage = useMemo(() => { const m = Object.fromEntries(STAGES.map(([k]) => [k, []])); (leads || []).forEach((l) => m[l.stage]?.push(l)); return m; }, [leads]);
  async function move(id, stage, reason) {
    try { await gql(Q.move, { id, s: stage, r: reason || null }); toast(`Moved to ${SL[stage]}`); refresh(); } catch (e) { toast(e.message, 'danger'); }
  }
  const dropOn = (stage) => { if (!drag) return; const l = leads.find((x) => x.id === drag); setDrag(null); if (!l || l.stage === stage) return; if (stage === 'LOST') setLostFor(l); else move(l.id, stage); };
  const canEdit = can('leads.edit'); const canCreate = can('leads.create');
  const needCompany = isPlatform && !tenantId;

  const Tab = ({ k, label, icon }) => <button className={`btn btn-sm ${view === k ? 'btn-primary' : 'btn-outline'}`} onClick={() => setView(k)}><i className={`ti ${icon}`}></i> {label}{k === 'tasks' && dash?.overdueTasks ? <span className="badge badge-danger" style={{ marginLeft: 6 }}>{dash.overdueTasks}</span> : null}</button>;

  return (
    <div>
      <div className="page-header">
        <div><h1 className="page-title">CRM</h1><p className="page-sub">Track every enquiry from first contact to closing{isPlatform ? '' : ' — only your company\u2019s leads are shown'}.</p></div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {isPlatform && <select className="form-control" style={{ width: 210 }} value={tenantId} onChange={(e) => setTenantId(e.target.value)}><option value="">All companies</option>{companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
          {canCreate && <button className="btn btn-primary" onClick={() => setAdding(true)}><i className="ti ti-plus"></i> Add Lead</button>}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
        <Tab k="dashboard" label="Overview" icon="ti-chart-pie" /><Tab k="board" label="Pipeline" icon="ti-layout-kanban" /><Tab k="list" label="All leads" icon="ti-list" /><Tab k="tasks" label="Follow-ups" icon="ti-bell" />
      </div>

      {view !== 'dashboard' && view !== 'tasks' && (
        <div className="list-toolbar" style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
          <input className="form-control" style={{ maxWidth: 260 }} placeholder="Search name, phone or email" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
          <select className="form-control" style={{ width: 150 }} value={filters.source} onChange={(e) => setFilters({ ...filters, source: e.target.value })}><option value="">All sources</option>{SOURCES.map((s) => <option key={s} value={s}>{nice(s)}</option>)}</select>
          <select className="form-control" style={{ width: 170 }} value={filters.assigneeId} onChange={(e) => setFilters({ ...filters, assigneeId: e.target.value })}><option value="">Anyone</option><option value="__none">Unassigned</option>{team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        </div>
      )}

      {view === 'dashboard' && (!dash ? <Spinner /> : <Overview d={dash} />)}

      {view === 'board' && (!leads ? <Spinner /> : (
        <div style={{ display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(230px,1fr)', gap: 12, overflowX: 'auto', paddingBottom: 8 }}>
          {STAGES.map(([k, label, color]) => (
            <div key={k} onDragOver={(e) => canEdit && e.preventDefault()} onDrop={() => canEdit && dropOn(k)} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 10, minHeight: 260, display: 'flex', flexDirection: 'column' }}>
              <div style={{ padding: '10px 12px', borderBottom: `3px solid ${color}`, display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 13 }}><span>{label}</span><span style={{ color: 'var(--text3)' }}>{byStage[k].length}</span></div>
              <div style={{ padding: 8, display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                {byStage[k].map((l) => (
                  <div key={l.id} draggable={canEdit} onDragStart={() => setDrag(l.id)} onClick={() => setOpenId(l.id)} style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 8, padding: 10, cursor: 'pointer', fontSize: 13 }}>
                    <b>{l.contactName}</b>
                    <div style={{ color: 'var(--text3)', fontSize: 12 }}>{l.interestedIn || l.propertyTitle || l.city || nice(l.source)}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: 12, color: 'var(--text2)' }}>
                      <span>{l.assignee ? <><i className="ti ti-user"></i> {l.assignee.name.split(' ')[0]}</> : <i style={{ color: '#d97706' }}>Unassigned</i>}</span>
                      <span>{l.expectedValuePaise || l.budgetPaise ? inr(l.expectedValuePaise || l.budgetPaise) : ''}</span>
                    </div>
                    {l.openTasks > 0 && <div style={{ marginTop: 4, fontSize: 11, color: new Date(l.nextFollowUpAt) < new Date() ? '#b3261e' : 'var(--text3)' }}><i className="ti ti-bell"></i> {when(l.nextFollowUpAt)}</div>}
                  </div>
                ))}
                {!byStage[k].length && <div style={{ color: 'var(--text3)', fontSize: 12, textAlign: 'center', padding: 16 }}>No leads</div>}
              </div>
            </div>
          ))}
        </div>
      ))}

      {view === 'list' && (!leads ? <Spinner /> : !leads.length ? <div className="empty-state"><i className="ti ti-users-group"></i><p>No leads yet. Website enquiries appear here automatically; use “Add Lead” for walk-ins and calls.</p></div> : (
        <div className="card"><div className="table-wrap" style={{ overflowX: 'auto' }}><table className="data-table" style={{ width: '100%' }}>
          <thead><tr><th>Lead</th><th>Stage</th><th>Source</th><th>Assigned</th><th>Value</th><th>Next follow-up</th><th>Added</th></tr></thead>
          <tbody>{leads.map((l) => (
            <tr key={l.id} style={{ cursor: 'pointer' }} onClick={() => setOpenId(l.id)}>
              <td><b>{l.contactName}</b><div style={{ fontSize: 12, color: 'var(--text3)' }}>{l.contactPhone}</div></td>
              <td><span className="badge badge-info">{SL[l.stage]}</span></td><td>{nice(l.source)}</td><td>{l.assignee?.name || <i style={{ color: '#d97706' }}>Unassigned</i>}</td>
              <td>{l.expectedValuePaise || l.budgetPaise ? inr(l.expectedValuePaise || l.budgetPaise) : '—'}</td><td>{l.openTasks ? when(l.nextFollowUpAt) : '—'}</td><td>{new Date(l.createdAt).toLocaleDateString('en-IN')}</td>
            </tr>))}</tbody></table></div></div>
      ))}

      {view === 'tasks' && (
        <div>
          <select className="form-control" style={{ width: 180, marginBottom: 12 }} value={taskFilter} onChange={(e) => setTaskFilter(e.target.value)}><option value="OPEN">Open</option><option value="OVERDUE">Overdue</option><option value="DONE">Completed</option></select>
          {!tasks ? <Spinner /> : !tasks.length ? <div className="empty-state"><i className="ti ti-bell-check"></i><p>Nothing here.</p></div> : tasks.map((t) => (
            <div key={t.id} className="card" style={{ padding: '10px 14px', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
              {canEdit && <input type="checkbox" checked={!!t.doneAt} onChange={async (e) => { try { await gql(Q.done, { id: t.id, d: e.target.checked }); refresh(); } catch (er) { toast(er.message, 'danger'); } }} />}
              <div style={{ flex: 1 }}><b style={{ textDecoration: t.doneAt ? 'line-through' : 'none' }}>{t.title}</b><div style={{ fontSize: 12, color: 'var(--text3)' }}>{nice(t.kind)} · <a href="#" onClick={(e) => { e.preventDefault(); setOpenId(t.leadId); }}>{t.leadName}</a>{t.assignee ? ` · ${t.assignee.name}` : ''}</div></div>
              <span style={{ fontSize: 12, color: t.overdue ? '#b3261e' : 'var(--text2)', fontWeight: t.overdue ? 700 : 400 }}>{t.overdue ? 'Overdue · ' : ''}{when(t.dueAt)}</span>
            </div>))}
        </div>
      )}

      {adding && <LeadForm isPlatform={isPlatform} companies={companies} tenantId={tenantId} onClose={() => setAdding(false)} onSaved={() => { setAdding(false); toast('Lead added'); refresh(); }} />}
      {lostFor && <LostModal lead={lostFor} onClose={() => setLostFor(null)} onConfirm={(r) => { const id = lostFor.id; setLostFor(null); move(id, 'LOST', r); }} />}
      {openId && <LeadDrawer id={openId} team={team} canEdit={canEdit} canDelete={can('leads.delete') || isPlatform || admin?.role === 'FRANCHISE_OWNER'} onClose={() => setOpenId(null)} onChanged={refresh} onMoveLost={setLostFor} />}
    </div>
  );
}

function Overview({ d }) {
  const tile = (label, val, sub, icon, warn) => <div className="stat-card"><div className="stat-card-top"><div style={{ fontSize: 12, color: 'var(--text3)', fontWeight: 600 }}>{label}</div><i className={`ti ${icon}`} style={{ fontSize: 20, color: warn ? '#b3261e' : 'var(--primary)' }}></i></div><div style={{ fontSize: 26, fontWeight: 800, color: warn ? '#b3261e' : undefined }}>{val}</div>{sub && <div style={{ fontSize: 12, color: 'var(--text3)' }}>{sub}</div>}</div>;
  const max = Math.max(1, ...d.byStage.map((s) => s.count));
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: 12, marginBottom: 16 }}>
        {tile('Total leads', d.total, `${d.newThisWeek} new this week`, 'ti-users-group')}
        {tile('Open pipeline', d.open, `${inr(d.pipelineValuePaise)} potential`, 'ti-filter')}
        {tile('Won', d.won, `${inr(d.wonValuePaise)} closed`, 'ti-trophy')}
        {tile('Conversion', `${d.conversionPercent}%`, `${d.lost} lost`, 'ti-percentage')}
        {tile('Unassigned', d.unassigned, 'open leads with no owner', 'ti-user-question', d.unassigned > 0)}
        {tile('Follow-ups', d.overdueTasks, `overdue · ${d.dueToday} due today`, 'ti-bell', d.overdueTasks > 0)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))', gap: 14 }}>
        <div className="card card-body"><b>By stage</b>{STAGES.map(([k, l, c]) => { const s = d.byStage.find((x) => x.stage === k); return <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, fontSize: 13 }}><span style={{ width: 90 }}>{l}</span><div style={{ flex: 1, background: '#f3eef0', borderRadius: 6, height: 14 }}><div style={{ width: `${(s.count / max) * 100}%`, background: c, height: 14, borderRadius: 6 }} /></div><span style={{ width: 28, textAlign: 'right' }}>{s.count}</span></div>; })}</div>
        <div className="card card-body"><b>By source</b>{d.bySource.length ? d.bySource.map((s) => <div key={s.source} style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 13 }}><span>{nice(s.source)}</span><b>{s.count}</b></div>) : <p style={{ color: 'var(--text3)' }}>No leads yet.</p>}</div>
        <div className="card card-body"><b>Team workload</b>{d.byAssignee.length ? d.byAssignee.map((a, i) => <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 13 }}><span>{a.assignee?.name || <i>Unassigned</i>}</span><span><b>{a.count}</b> <span style={{ color: 'var(--text3)' }}>· {a.won} won</span></span></div>) : <p style={{ color: 'var(--text3)' }}>No leads yet.</p>}</div>
      </div>
    </div>
  );
}

function LostModal({ lead, onClose, onConfirm }) {
  const [r, setR] = useState(''); const [e, setE] = useState('');
  return <Modal title={`Mark ${lead.contactName} as lost`} onClose={onClose} footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={() => r.trim().length < 3 ? setE('Tell us why (at least 3 characters).') : onConfirm(r.trim())}>Mark lost</button></>}>
    <Field label="Reason" required error={e}><textarea className="form-control" rows={3} value={r} onChange={(x) => { setR(x.target.value); setE(''); }} placeholder="e.g. Bought another property, budget too low" /></Field></Modal>;
}

function LeadForm({ isPlatform, companies, tenantId: preset, onClose, onSaved }) {
  const toast = useToast();
  const [tenantId, setTenantId] = useState(preset || ''); const [team, setTeam] = useState([]);
  useEffect(() => { setF((x) => ({ ...x, assigneeId: '' })); if (isPlatform && !tenantId) { setTeam([]); return; } gql(Q.team, { t: tenantId || null }).then((d) => setTeam(d.crmTeam)).catch(() => setTeam([])); }, [tenantId]);
  const [f, setF] = useState({ contactName: '', contactPhone: '', contactEmail: '', source: 'WALK_IN', city: '', interestedIn: '', budget: '', assigneeId: '', message: '' });
  const [err, setErr] = useState({}); const [busy, setBusy] = useState(false); const s = (k, v) => setF((x) => ({ ...x, [k]: v }));
  async function save() {
    const e = {};
    if (isPlatform && !tenantId) e.tenantId = 'Choose the builder / owner this lead belongs to.';
    if (f.contactName.trim().length < 2) e.contactName = 'Enter the lead\u2019s name.';
    if (!/^\+?[0-9][0-9\s-]{6,17}$/.test(f.contactPhone.trim())) e.contactPhone = 'Enter a valid phone number.';
    if (f.contactEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.contactEmail.trim())) e.contactEmail = 'Enter a valid email.';
    if (f.budget !== '' && !(Number(f.budget) >= 0)) e.budget = 'Enter the budget in rupees.';
    setErr(e); if (Object.keys(e).length) return;
    setBusy(true);
    try { await gql(Q.create, { t: tenantId || null, i: { contactName: f.contactName.trim(), contactPhone: f.contactPhone.trim(), contactEmail: f.contactEmail.trim() || null, source: f.source, city: f.city.trim() || null, interestedIn: f.interestedIn.trim() || null, budgetPaise: rupees(f.budget), message: f.message.trim() || null, assigneeId: f.assigneeId || null } }); onSaved(); }
    catch (er) { toast(er.message, 'danger'); } finally { setBusy(false); }
  }
  return <Modal title="Add lead" onClose={onClose} footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Add lead'}</button></>}>
    <div className="form-grid">
      {isPlatform && <Field label="Builder / Owner (company)" required full error={err.tenantId}><select className="form-control" value={tenantId} onChange={(e) => { setTenantId(e.target.value); setErr((x) => ({ ...x, tenantId: '' })); }}><option value="">Select a company…</option>{companies.filter((c) => ['ACTIVE', 'TRIAL'].includes(c.status)).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>}
      <Field label="Name" required error={err.contactName}><input className="form-control" value={f.contactName} onChange={(e) => s('contactName', e.target.value)} maxLength={150} /></Field>
      <Field label="Phone" required error={err.contactPhone}><input className="form-control" value={f.contactPhone} onChange={(e) => s('contactPhone', e.target.value)} maxLength={20} /></Field>
      <Field label="Email" error={err.contactEmail}><input className="form-control" value={f.contactEmail} onChange={(e) => s('contactEmail', e.target.value)} /></Field>
      <Field label="Source"><select className="form-control" value={f.source} onChange={(e) => s('source', e.target.value)}>{SOURCES.map((x) => <option key={x} value={x}>{nice(x)}</option>)}</select></Field>
      <Field label="City"><input className="form-control" value={f.city} onChange={(e) => s('city', e.target.value)} maxLength={100} /></Field>
      <Field label="Interested in"><input className="form-control" value={f.interestedIn} onChange={(e) => s('interestedIn', e.target.value)} placeholder="3 BHK in Whitefield" maxLength={200} /></Field>
      <Field label="Budget (₹)" error={err.budget}><input className="form-control" type="number" min="0" value={f.budget} onChange={(e) => s('budget', e.target.value)} /></Field>
      <Field label="Assign to" hint={isPlatform && !tenantId ? 'Choose a company first' : undefined}><select disabled={isPlatform && !tenantId} className="form-control" value={f.assigneeId} onChange={(e) => s('assigneeId', e.target.value)}><option value="">Unassigned</option>{team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
      <Field label="Notes" full><textarea className="form-control" rows={2} value={f.message} onChange={(e) => s('message', e.target.value)} maxLength={2000} /></Field>
    </div></Modal>;
}

function LeadDrawer({ id, team, canEdit, canDelete, onClose, onChanged, onMoveLost }) {
  const toast = useToast();
  const [l, setL] = useState(null); const [note, setNote] = useState(''); const [t, setT] = useState({ title: '', kind: 'FOLLOW_UP', due: '' }); const [te, setTe] = useState('');
  const load = useCallback(async () => { try { setL((await gql(Q.lead, { id })).crmLead); } catch (e) { toast(e.message, 'danger'); } }, [id]);
  useEffect(() => { load(); }, [load]);
  const act = async (fn, msg) => { try { await fn(); msg && toast(msg); await load(); onChanged(); } catch (e) { toast(e.message, 'danger'); } };
  if (!l) return <Modal title="Lead" onClose={onClose}><Spinner /></Modal>;
  return (
    <Modal title={l.contactName} wide onClose={onClose}>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 12 }}>
        <select className="form-control" style={{ width: 170 }} disabled={!canEdit} value={l.stage} onChange={(e) => e.target.value === 'LOST' ? onMoveLost(l) : act(() => gql(Q.move, { id, s: e.target.value }), `Moved to ${SL[e.target.value]}`)}>{STAGES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
        <select className="form-control" style={{ width: 200 }} disabled={!canEdit} value={l.assignee?.id || ''} onChange={(e) => act(() => gql(Q.assign, { id, a: e.target.value || null }), 'Assignment updated')}><option value="">Unassigned</option>{team.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <a className="btn btn-outline btn-sm" href={`tel:${l.contactPhone}`}><i className="ti ti-phone"></i> {l.contactPhone}</a>
        {l.contactEmail && <a className="btn btn-outline btn-sm" href={`mailto:${l.contactEmail}`}><i className="ti ti-mail"></i> Email</a>}
        {canDelete && <button className="btn btn-outline btn-sm" style={{ marginLeft: 'auto', color: '#b3261e' }} onClick={() => window.confirm('Delete this lead permanently?') && act(async () => { await gql(DELETE_LEAD, { id }); onClose(); }, 'Lead deleted')}><i className="ti ti-trash"></i></button>}
      </div>
      <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 6 }}>
        <span>Source: <b>{nice(l.source)}</b></span><span>City: <b>{l.city || '—'}</b></span><span>Interested in: <b>{l.interestedIn || l.propertyTitle || '—'}</b></span>
        <span>Budget: <b>{l.budgetPaise ? inr(l.budgetPaise) : '—'}</b></span><span>Added: <b>{new Date(l.createdAt).toLocaleDateString('en-IN')}</b></span>
        {l.lostReason && <span style={{ color: '#b3261e' }}>Lost: {l.lostReason}</span>}
      </div>
      {l.message && <div style={{ background: '#faf6f7', borderRadius: 8, padding: 10, fontSize: 13, marginBottom: 12 }}>{l.message}</div>}

      <h4 style={{ margin: '12px 0 6px' }}>Follow-ups</h4>
      {l.tasks.map((k) => <div key={k.id} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 13, padding: '4px 0' }}>
        {canEdit && <input type="checkbox" checked={!!k.doneAt} onChange={(e) => act(() => gql(Q.done, { id: k.id, d: e.target.checked }))} />}
        <span style={{ flex: 1, textDecoration: k.doneAt ? 'line-through' : 'none' }}>{k.title} <span style={{ color: 'var(--text3)' }}>({nice(k.kind)})</span></span>
        <span style={{ color: k.overdue ? '#b3261e' : 'var(--text3)', fontWeight: k.overdue ? 700 : 400 }}>{when(k.dueAt)}</span>
        {canEdit && <button className="btn btn-outline btn-sm btn-icon" title="Delete" onClick={() => act(() => gql(Q.deltask, { id: k.id }))}><i className="ti ti-x"></i></button>}
      </div>)}
      {canEdit && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
        <input className="form-control" style={{ flex: '2 1 180px' }} placeholder="Reminder, e.g. Call about price" value={t.title} onChange={(e) => { setT({ ...t, title: e.target.value }); setTe(''); }} maxLength={200} />
        <select className="form-control" style={{ width: 120 }} value={t.kind} onChange={(e) => setT({ ...t, kind: e.target.value })}>{TASK_KINDS.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
        <input className="form-control" style={{ width: 200 }} type="datetime-local" value={t.due} onChange={(e) => { setT({ ...t, due: e.target.value }); setTe(''); }} />
        <button className="btn btn-primary btn-sm" onClick={() => { if (t.title.trim().length < 2) return setTe('Describe the reminder.'); if (!t.due) return setTe('Pick a date and time.'); act(async () => { await gql(Q.task, { id, i: { title: t.title.trim(), kind: t.kind, dueAt: new Date(t.due).toISOString() } }); setT({ title: '', kind: 'FOLLOW_UP', due: '' }); }, 'Reminder added'); }}>Add</button>
      </div>}
      {te && <div className="form-error"><i className="ti ti-alert-circle"></i>{te}</div>}

      <h4 style={{ margin: '16px 0 6px' }}>Notes</h4>
      {canEdit && <div style={{ display: 'flex', gap: 6 }}><textarea className="form-control" rows={2} placeholder="Add a note about this lead…" value={note} onChange={(e) => setNote(e.target.value)} maxLength={4000} /><button className="btn btn-primary btn-sm" disabled={!note.trim()} onClick={() => act(async () => { await gql(Q.note, { id, b: note.trim() }); setNote(''); }, 'Note added')}>Save</button></div>}
      {l.notes.map((n) => <div key={n.id} style={{ borderLeft: '3px solid var(--primary)', padding: '4px 10px', margin: '8px 0', fontSize: 13 }}>{n.body}<div style={{ fontSize: 11, color: 'var(--text3)' }}>{n.author?.name || 'Someone'} · {when(n.createdAt)}</div></div>)}

      <h4 style={{ margin: '16px 0 6px' }}>Activity</h4>
      {l.timeline.map((a) => <div key={a.id} style={{ fontSize: 12, padding: '3px 0', color: 'var(--text2)' }}><span style={{ color: 'var(--text3)' }}>{when(a.createdAt)}</span> · {a.summary}{a.actor ? ` — ${a.actor.name}` : ''}</div>)}
    </Modal>
  );
}
