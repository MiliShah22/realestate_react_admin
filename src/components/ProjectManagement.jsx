import { useState, useEffect, useCallback, useRef } from 'react';
import { gql, uploadProjectFile, fetchFileBlob } from '../lib/api.js';
import {
  PROJECT_MEDIA, UPDATE_PROJECT_IMAGE, SET_PROJECT_COVER_IMAGE, REORDER_PROJECT_IMAGES, REMOVE_PROJECT_IMAGE,
  UPDATE_PROJECT_VIDEO, REMOVE_PROJECT_VIDEO, UPDATE_PROJECT_DOCUMENT, REMOVE_PROJECT_DOCUMENT,
  ADD_PROJECT_VIDEO_LINK, ADD_PROJECT_DOCUMENT_LINK,
} from '../lib/queries.js';
import { useToast, useAuth } from '../context/AppContext.jsx';

export const PROJECT_STATUSES = ['PLANNING', 'UPCOMING', 'ONGOING', 'ON_HOLD', 'COMPLETED', 'CANCELLED'];
export const STATUS_BADGE = { PLANNING: 'badge-navy', UPCOMING: 'badge-warning', ONGOING: 'badge-success', ON_HOLD: 'badge-danger', COMPLETED: 'badge-success', CANCELLED: 'badge-danger' };
export const TOWER_STATUSES = ['PLANNED', 'UNDER_CONSTRUCTION', 'COMPLETED', 'ON_HOLD'];
export const DOC_TYPES = [
  ['MASTER_PLAN', 'Master plan'], ['FLOOR_PLAN', 'Floor plan'], ['PRICE_LIST', 'Price list'], ['BROCHURE', 'Brochure'],
  ['LEGAL', 'Legal'], ['RERA_CERTIFICATE', 'RERA certificate'], ['APPROVAL', 'Approval'], ['OTHER', 'Other'],
];
export const docLabel = (t) => (DOC_TYPES.find(([k]) => k === t) || [, t])[1];
export const pretty = (s) => String(s || '').replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
export const inr = (paise) => {
  const r = Number(paise || 0) / 100;
  if (r >= 1e7) return `₹${(r / 1e7).toFixed(2)} Cr`;
  if (r >= 1e5) return `₹${(r / 1e5).toFixed(2)} L`;
  return `₹${r.toLocaleString('en-IN')}`;
};
export const fmtSize = (b) => (b == null ? '' : b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export function Modal({ title, onClose, children, footer, wide, bodyRef }) {
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} style={wide ? { maxWidth: 760 } : undefined}>
        <div className="modal-header"><span className="modal-title">{title}</span><button className="modal-close" aria-label="Close" onClick={onClose}><i className="ti ti-x"></i></button></div>
        <div className="modal-body" ref={bodyRef}>{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
}
export const Field = ({ label, children, full, required, error, hint }) => (
  <div className="form-group" style={full ? { gridColumn: '1/-1' } : undefined}>
    <label className="form-label">{label}{required && <span className="req" title="Required"> *</span>}</label>
    {children}
    {error ? <div className="form-error"><i className="ti ti-alert-circle"></i>{error}</div> : hint ? <div className="form-hint">{hint}</div> : null}
  </div>
);
export const Spinner = () => <div className="empty-state" style={{ padding: 28 }}><i className="ti ti-loader-2" style={{ animation: 'spin 1s linear infinite' }}></i><p>Loading…</p></div>;

/* ═══════════ Project create / edit form ═══════════ */
const CODE_RE = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
const URL_RE = /^https?:\/\/[^\s]{3,500}$/i;
const RERA_RE = /^[A-Za-z0-9/\-. ]{4,60}$/;

/** Mirrors the API rules so people get field-level messages before anything is sent. The API still re-checks everything. */
export function validateProject(f, { branches = [], managers = [] } = {}) {
  const e = {};
  const name = f.name.trim();
  if (!name) e.name = 'Project name is required.';
  else if (name.length < 3) e.name = 'Use at least 3 characters.';
  else if (name.length > 200) e.name = 'Keep the name under 200 characters.';
  const code = f.code.trim();
  if (code && (code.length < 2 || code.length > 30 || !CODE_RE.test(code))) e.code = '2–30 letters, digits, "-" or "_" (no spaces).';
  if (!f.branchId) e.branchId = 'Choose the branch that runs this project.';
  else if (!branches.some((b) => b.id === f.branchId)) e.branchId = 'Choose an active branch.';
  if (f.managerId && !managers.some((m) => m.id === f.managerId)) e.managerId = 'Choose a team member from the list.';
  if (!f.city.trim()) e.city = 'City is required.';
  else if (f.city.trim().length > 100) e.city = 'Too long (max 100).';
  if (f.addressLine.length > 300) e.addressLine = 'Max 300 characters.';
  if (f.locality.length > 150) e.locality = 'Max 150 characters.';
  if (f.state.length > 100) e.state = 'Max 100 characters.';
  if (f.pincode.trim() && !/^\d{6}$/.test(f.pincode.trim())) e.pincode = 'Pincode must be 6 digits.';
  const lat = f.latitude === '' ? null : Number(f.latitude); const lng = f.longitude === '' ? null : Number(f.longitude);
  if (lat !== null && (!Number.isFinite(lat) || lat < -90 || lat > 90)) e.latitude = 'Between -90 and 90.';
  if (lng !== null && (!Number.isFinite(lng) || lng < -180 || lng > 180)) e.longitude = 'Between -180 and 180.';
  if (!e.latitude && !e.longitude && (lat === null) !== (lng === null)) e[lat === null ? 'latitude' : 'longitude'] = 'Enter both latitude and longitude, or neither.';
  if (f.startDate && f.expectedCompletionDate && f.expectedCompletionDate < f.startDate) e.expectedCompletionDate = 'Cannot be before the start date.';
  if (f.reraNumber.trim() && !RERA_RE.test(f.reraNumber.trim())) e.reraNumber = '4–60 characters: letters, digits, / - . and spaces.';
  if (f.reraAuthority.length > 120) e.reraAuthority = 'Max 120 characters.';
  if (f.reraRegisteredOn && f.reraValidUntil && f.reraValidUntil < f.reraRegisteredOn) e.reraValidUntil = 'Cannot be before the registration date.';
  if (f.reraUrl.trim() && !URL_RE.test(f.reraUrl.trim())) e.reraUrl = 'Must start with http:// or https://';
  const mp = f.masterPlanUrl.trim();
  if (mp && !URL_RE.test(mp) && !/^\/files\/(document|image)\/[0-9a-f-]{36}$/i.test(mp)) e.masterPlanUrl = 'Must start with http:// or https://';
  if (f.description.length > 5000) e.description = 'Max 5000 characters.';
  const am = f.amenities.split('\n').map((x) => x.trim()).filter(Boolean);
  if (am.some((a) => a.length > 80)) e.amenities = 'Each amenity must be at most 80 characters.';
  else if (am.length > 60) e.amenities = 'At most 60 amenities.';
  const badLine = f.specifications.split('\n').map((l, i) => [l, i + 1]).find(([l]) => l.trim() && !(l.indexOf(':') > 0 && l.slice(l.indexOf(':') + 1).trim()));
  if (badLine) e.specifications = `Line ${badLine[1]} must look like "name: value".`;
  return e;
}

export const F = ({ s, k, label, full, req, hint, children }) => <Field label={label} full={full} required={req} error={s(k)} hint={hint}>{children}</Field>;

export function Section({ icon, title, children }) {
  return (
    <section className="form-section">
      <h4 className="form-section-title"><i className={`ti ${icon}`}></i>{title}</h4>
      <div className="form-grid">{children}</div>
    </section>
  );
}

export function ProjectFormModal({ project, branches, managers, cities, onClose, onSave }) {
  const edit = !!project;
  const [f, setF] = useState({
    name: project?.name || '', code: project?.code || '', branchId: project?.branch?.id || (branches.length === 1 ? branches[0].id : (branches.find((b) => b.isHeadOffice)?.id || branches[0]?.id || '')), managerId: project?.manager?.id || '',
    status: project?.status || 'PLANNING', description: project?.description || '',
    city: project?.city || '', locality: project?.locality || '', addressLine: project?.addressLine || '', state: project?.state || '', pincode: project?.pincode || '',
    latitude: project?.latitude ?? '', longitude: project?.longitude ?? '',
    startDate: project?.startDate || '', expectedCompletionDate: project?.expectedCompletionDate || '',
    reraNumber: project?.reraNumber || '', reraAuthority: project?.reraAuthority || '', reraRegisteredOn: project?.reraRegisteredOn || '', reraValidUntil: project?.reraValidUntil || '', reraUrl: project?.reraUrl || '',
    masterPlanUrl: project?.masterPlanUrl || '',
    amenities: (project?.amenities || []).join('\n'),
    specifications: Object.entries(project?.specifications || {}).map(([k, v]) => `${k}: ${v}`).join('\n'),
  });
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverErr, setServerErr] = useState('');
  const bodyRef = useRef(null);

  const errors = validateProject(f, { branches, managers });
  const show = (k) => ((submitted || touched[k]) ? errors[k] : undefined);
  const set = (k, v) => { setServerErr(''); setF((x) => ({ ...x, [k]: v })); };
  const blur = (k) => setTouched((t) => ({ ...t, [k]: true }));
  const ctl = (k, props = {}) => <input className={`form-control${show(k) ? ' invalid' : ''}`} value={f[k]} onChange={(e) => set(k, e.target.value)} onBlur={() => blur(k)} {...props} />;

  async function submit() {
    setSubmitted(true);
    const keys = Object.keys(errors);
    if (keys.length) {
      setServerErr('');
      requestAnimationFrame(() => bodyRef.current?.querySelector('.form-control.invalid')?.focus());
      return;
    }
    const specs = {};
    for (const line of f.specifications.split('\n')) {
      const i = line.indexOf(':'); if (i > 0 && line.slice(i + 1).trim()) specs[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
    const nul = (v) => { const t = typeof v === 'string' ? v.trim() : v; return t === '' ? null : t; };
    const input = {
      name: f.name.trim(), city: f.city.trim(), branchId: f.branchId, managerId: nul(f.managerId), status: f.status,
      description: nul(f.description), locality: nul(f.locality), addressLine: nul(f.addressLine), state: nul(f.state), pincode: nul(f.pincode),
      latitude: f.latitude === '' ? null : Number(f.latitude), longitude: f.longitude === '' ? null : Number(f.longitude),
      startDate: nul(f.startDate), expectedCompletionDate: nul(f.expectedCompletionDate),
      reraNumber: nul(f.reraNumber), reraAuthority: nul(f.reraAuthority), reraRegisteredOn: nul(f.reraRegisteredOn), reraValidUntil: nul(f.reraValidUntil), reraUrl: nul(f.reraUrl),
      masterPlanUrl: nul(f.masterPlanUrl),
      amenities: f.amenities.split('\n').map((x) => x.trim()).filter(Boolean), specifications: specs,
    };
    if (f.code.trim()) input.code = f.code.trim();
    setSaving(true); setServerErr('');
    try { await onSave(input); }
    catch (err) { setServerErr(err.message || 'Could not save the project.'); bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' }); }
    finally { setSaving(false); }
  }

  const errCount = submitted ? Object.keys(errors).length : 0;
  return (
    <Modal wide title={edit ? 'Edit Project' : 'New Project'} onClose={saving ? () => {} : onClose} bodyRef={bodyRef} footer={<>
      {errCount > 0 && <span className="form-footer-note">{errCount} field{errCount > 1 ? 's' : ''} need attention</span>}
      <button className="btn btn-outline" disabled={saving} onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={saving || branches.length === 0} onClick={submit}>{saving ? 'Saving…' : edit ? 'Save Changes' : 'Create Project'}</button>
    </>}>
      {branches.length === 0 ? <div className="empty-state" style={{ padding: 20 }}><i className="ti ti-alert-triangle"></i><p>Add an active branch first — every project belongs to one.</p></div> : (<>
        {serverErr && <div className="form-alert"><i className="ti ti-alert-circle"></i><span>{serverErr}</span></div>}
        <Section icon="ti-info-circle" title="Basics">
          <F s={show} k="name" label="Project Name" req full>{ctl('name', { placeholder: 'Sunrise Heights', maxLength: 200, autoFocus: true })}</F>
          <F s={show} k="code" label="Project Code" hint={edit ? undefined : 'Leave empty to auto-generate (PRJ-0001…)'}>{ctl('code', { placeholder: edit ? '' : 'e.g. SUN-01', maxLength: 30 })}</F>
          <F s={show} k="status" label="Status"><select className="form-control" value={f.status} onChange={(e) => set('status', e.target.value)}>{PROJECT_STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select></F>
          <F s={show} k="branchId" label="Branch" req><select className={`form-control${show('branchId') ? ' invalid' : ''}`} value={f.branchId} onChange={(e) => set('branchId', e.target.value)} onBlur={() => blur('branchId')}><option value="" disabled>Select a branch…</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}{b.isHeadOffice ? ' (HQ)' : ''}</option>)}</select></F>
          <F s={show} k="managerId" label="Project Manager"><select className={`form-control${show('managerId') ? ' invalid' : ''}`} value={f.managerId} onChange={(e) => set('managerId', e.target.value)}><option value="">Unassigned</option>{managers.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></F>
          <F s={show} k="startDate" label="Start Date">{ctl('startDate', { type: 'date' })}</F>
          <F s={show} k="expectedCompletionDate" label="Expected Completion">{ctl('expectedCompletionDate', { type: 'date', min: f.startDate || undefined })}</F>
          <F s={show} k="description" label="Description" full hint={`${f.description.length}/5000`}><textarea className={`form-control${show('description') ? ' invalid' : ''}`} rows={3} value={f.description} onChange={(e) => set('description', e.target.value)} placeholder="A short overview buyers will see" /></F>
        </Section>
        <Section icon="ti-map-pin" title="Location">
          <F s={show} k="addressLine" label="Address" full>{ctl('addressLine', { placeholder: 'Street / plot / survey number', maxLength: 300 })}</F>
          <F s={show} k="locality" label="Locality">{ctl('locality', { maxLength: 150 })}</F>
          <F s={show} k="city" label="City" req>{ctl('city', { list: 'project-cities', placeholder: 'Choose or type a city', maxLength: 100 })}<datalist id="project-cities">{cities.map((c) => <option key={c} value={c} />)}</datalist></F>
          <F s={show} k="state" label="State">{ctl('state', { maxLength: 100 })}</F>
          <F s={show} k="pincode" label="Pincode">{ctl('pincode', { inputMode: 'numeric', maxLength: 6, placeholder: '560001' })}</F>
          <F s={show} k="latitude" label="Latitude">{ctl('latitude', { type: 'number', step: 'any', placeholder: '12.9716' })}</F>
          <F s={show} k="longitude" label="Longitude">{ctl('longitude', { type: 'number', step: 'any', placeholder: '77.5946' })}</F>
        </Section>
        <Section icon="ti-certificate" title="RERA">
          <F s={show} k="reraNumber" label="RERA Registration No.">{ctl('reraNumber', { maxLength: 60 })}</F>
          <F s={show} k="reraAuthority" label="RERA Authority">{ctl('reraAuthority', { placeholder: 'e.g. K-RERA', maxLength: 120 })}</F>
          <F s={show} k="reraRegisteredOn" label="Registered On">{ctl('reraRegisteredOn', { type: 'date' })}</F>
          <F s={show} k="reraValidUntil" label="Valid Until">{ctl('reraValidUntil', { type: 'date', min: f.reraRegisteredOn || undefined })}</F>
          <F s={show} k="reraUrl" label="RERA Page URL" full>{ctl('reraUrl', { placeholder: 'https://…' })}</F>
        </Section>
        <Section icon="ti-list-details" title="Amenities, specifications & master plan">
          <F s={show} k="amenities" label="Amenities" hint="One per line"><textarea className={`form-control${show('amenities') ? ' invalid' : ''}`} rows={5} value={f.amenities} onChange={(e) => set('amenities', e.target.value)} onBlur={() => blur('amenities')} placeholder={'Clubhouse\nSwimming pool\nGym'} /></F>
          <F s={show} k="specifications" label="Specifications" hint="name: value, one per line"><textarea className={`form-control${show('specifications') ? ' invalid' : ''}`} rows={5} value={f.specifications} onChange={(e) => set('specifications', e.target.value)} onBlur={() => blur('specifications')} placeholder={'Structure: RCC framed\nFlooring: Vitrified tiles'} /></F>
          <F s={show} k="masterPlanUrl" label="Master plan link" full hint="Or upload a file later under Documents">{ctl('masterPlanUrl', { placeholder: 'https://…' })}</F>
        </Section>
      </>)}
    </Modal>
  );
}

/* ═══════════ Project dashboard ═══════════ */
export function ProjectDashboard({ project }) {
  const d = project.dashboard;
  if (!d) return null;
  const Stat = ({ n, l, sub }) => <div className="card" style={{ padding: '16px 20px' }}><div className="stat-num" style={{ fontSize: 22 }}>{n}</div><div className="stat-label">{l}</div>{sub && <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{sub}</div>}</div>;
  const days = d.daysToCompletion;
  return (
    <div>
      <div className="grid-4 mb-20">
        <Stat n={d.towerCount} l="Towers" sub={`${d.wingCount} wings · ${d.floorCount} floors`} />
        <Stat n={d.unitCount} l="Units (from Inventory)" sub={`${project.availableUnitCount} available · ${project.soldUnitCount} sold`} />
        <Stat n={`${d.salesProgressPct}%`} l="Sales progress" sub={`${inr(d.soldValuePaise)} of ${inr(d.totalValuePaise)}`} />
        <Stat n={days == null ? '—' : d.isDelayed ? `${Math.abs(days)}d late` : `${days}d`} l={d.isDelayed ? 'Past expected completion' : 'To expected completion'} sub={`Status: ${pretty(project.status)}`} />
      </div>
      <div className="grid-2 mb-20" style={{ gap: 16 }}>
        <div className="card"><div className="card-header"><span className="card-title">Inventory by status</span></div><div className="card-body">
          {d.statusBreakdown.length === 0 && <p className="text-muted" style={{ fontSize: 13 }}>No units yet — add them in the Structure tab (Inventory).</p>}
          {d.statusBreakdown.map((s) => (
            <div key={s.status} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, fontSize: 13 }}>
              <span style={{ width: 90 }}>{pretty(s.status)}</span>
              <div className="progress" style={{ flex: 1 }}><div className="progress-fill" style={{ width: `${d.unitCount ? (s.count / d.unitCount) * 100 : 0}%`, background: 'var(--primary)' }}></div></div>
              <span style={{ width: 120, textAlign: 'right' }}>{s.count} · {inr(s.valuePaise)}</span>
            </div>
          ))}
        </div></div>
        <div className="card"><div className="card-header"><span className="card-title">Towers</span></div><div className="card-body">
          {d.towers.length === 0 && <p className="text-muted" style={{ fontSize: 13 }}>No towers yet.</p>}
          {d.towers.map((t) => (
            <div key={t.id} style={{ display: 'flex', gap: 10, fontSize: 13, padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
              <b style={{ flex: 1 }}>{t.name}{t.code ? ` (${t.code})` : ''}</b>
              <span className="text-muted">{t.wingCount}W · {t.floorCount}F · {t.unitCount}U ({t.availableCount} avail)</span>
            </div>
          ))}
        </div></div>
      </div>
      <div className="grid-4 mb-20">
        <Stat n={d.imageCount} l="Images" /><Stat n={d.videoCount} l="Videos" /><Stat n={d.documentCount} l="Documents" />
        <Stat n={project.manager?.name || '—'} l="Project manager" sub={project.manager?.email} />
      </div>
    </div>
  );
}

/* ═══════════ Project details card ═══════════ */
export function ProjectInfo({ p }) {
  const Row = ({ k, v }) => v ? <div style={{ display: 'flex', gap: 12, padding: '5px 0', fontSize: 13 }}><span style={{ width: 170, color: 'var(--text3)' }}>{k}</span><span style={{ flex: 1 }}>{v}</span></div> : null;
  const specs = Object.entries(p.specifications || {});
  return (
    <div className="grid-2 mb-20" style={{ gap: 16 }}>
      <div className="card"><div className="card-header"><span className="card-title">Details</span></div><div className="card-body">
        <Row k="Code" v={p.code} /><Row k="Status" v={pretty(p.status)} /><Row k="Branch" v={p.branch?.name} />
        <Row k="Address" v={[p.addressLine, p.locality, p.city, p.state, p.pincode].filter(Boolean).join(', ')} />
        <Row k="Coordinates" v={p.latitude != null && p.longitude != null ? `${p.latitude}, ${p.longitude}` : null} />
        <Row k="Start date" v={p.startDate} /><Row k="Expected completion" v={p.expectedCompletionDate} />
        <Row k="Description" v={p.description} />
        {p.masterPlanUrl && <Row k="Master plan" v={<a href={p.masterPlanUrl} target="_blank" rel="noreferrer noopener">Open link</a>} />}
      </div></div>
      <div className="card"><div className="card-header"><span className="card-title">RERA, amenities &amp; specifications</span></div><div className="card-body">
        <Row k="RERA number" v={p.reraNumber} /><Row k="Authority" v={p.reraAuthority} /><Row k="Registered on" v={p.reraRegisteredOn} /><Row k="Valid until" v={p.reraValidUntil} />
        {p.reraUrl && <Row k="RERA page" v={<a href={p.reraUrl} target="_blank" rel="noreferrer noopener">Open link</a>} />}
        {!p.reraNumber && <p className="text-muted" style={{ fontSize: 12 }}>No RERA registration recorded.</p>}
        {p.amenities?.length > 0 && <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>{p.amenities.map((a) => <span key={a} className="badge badge-navy">{a}</span>)}</div>}
        {specs.length > 0 && <div style={{ marginTop: 10 }}>{specs.map(([k, v]) => <Row key={k} k={k} v={String(v)} />)}</div>}
      </div></div>
    </div>
  );
}

/* ═══════════ Tower / wing / floor-range modals ═══════════ */
export function TowerModal({ tower, onClose, onSave }) {
  const [f, setF] = useState({ name: tower?.name || '', code: tower?.code || '', totalFloors: tower?.totalFloors ?? '', status: tower?.status || 'PLANNED', specs: Object.entries(tower?.specifications || {}).map(([k, v]) => `${k}: ${v}`).join('\n') });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  return (
    <Modal title={tower ? 'Edit Tower' : 'Add Tower'} onClose={onClose} footer={<>
      <button className="btn btn-outline" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={!f.name.trim()} onClick={() => {
        const specifications = {};
        for (const line of f.specs.split('\n')) { const i = line.indexOf(':'); if (i > 0 && line.slice(i + 1).trim()) specifications[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
        onSave({ name: f.name.trim(), code: f.code.trim() || null, totalFloors: f.totalFloors === '' ? null : Number(f.totalFloors), status: f.status, specifications });
      }}>{tower ? 'Save Tower' : 'Add Tower'}</button>
    </>}>
      <div className="grid-2" style={{ gap: 14 }}>
        <Field label="Tower Name"><input className="form-control" value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Tower A" /></Field>
        <Field label="Code"><input className="form-control" value={f.code} onChange={(e) => set('code', e.target.value)} placeholder="A" /></Field>
        <Field label="Total Floors"><input className="form-control" type="number" value={f.totalFloors} onChange={(e) => set('totalFloors', e.target.value)} /></Field>
        <Field label="Status"><select className="form-control" value={f.status} onChange={(e) => set('status', e.target.value)}>{TOWER_STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}</select></Field>
        <Field label="Specifications (name: value, one per line)" full><textarea className="form-control" rows={4} value={f.specs} onChange={(e) => set('specs', e.target.value)} placeholder={'Lifts: 4\nStructure: RCC'} /></Field>
      </div>
    </Modal>
  );
}

export function WingModal({ wing, onClose, onSave }) {
  const [f, setF] = useState({ name: wing?.name || '', code: wing?.code || '' });
  return (
    <Modal title={wing ? 'Edit Wing' : 'Add Wing'} onClose={onClose} footer={<>
      <button className="btn btn-outline" onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={!f.name.trim()} onClick={() => onSave({ name: f.name.trim(), code: f.code.trim() || null })}>{wing ? 'Save Wing' : 'Add Wing'}</button>
    </>}>
      <Field label="Wing Name"><input className="form-control" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Wing B" /></Field>
      <Field label="Code"><input className="form-control" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="B" /></Field>
    </Modal>
  );
}

export function FloorModal({ floor, wings, onClose, onSave, onSaveRange }) {
  const [mode, setMode] = useState('range');
  const [f, setF] = useState({ floorNumber: floor?.floorNumber ?? '', label: floor?.label || '', sortOrder: floor?.sortOrder ?? '', wingId: wings[0]?.id || '', from: 0, to: 10, wingIds: new Set(wings.map((w) => w.id)) });
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const edit = !!floor;
  return (
    <Modal title={edit ? 'Edit Floor' : 'Add Floors'} onClose={onClose} footer={<>
      <button className="btn btn-outline" onClick={onClose}>Cancel</button>
      {edit ? <button className="btn btn-primary" disabled={f.floorNumber === ''} onClick={() => onSave({ floorNumber: Number(f.floorNumber), label: f.label || null, sortOrder: f.sortOrder === '' ? null : Number(f.sortOrder) })}>Save Floor</button>
        : mode === 'range' ? <button className="btn btn-primary" onClick={() => onSaveRange({ fromFloor: Number(f.from), toFloor: Number(f.to), wingIds: wings.length ? [...f.wingIds] : undefined })} disabled={wings.length > 0 && f.wingIds.size === 0}>Create Floors</button>
          : <button className="btn btn-primary" disabled={f.floorNumber === ''} onClick={() => onSave({ floorNumber: Number(f.floorNumber), label: f.label || null, wingId: f.wingId || null })}>Add Floor</button>}
    </>}>
      {!edit && <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        <button className={`btn btn-sm ${mode === 'range' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setMode('range')}>Range (e.g. 0–20)</button>
        <button className={`btn btn-sm ${mode === 'single' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setMode('single')}>Single floor</button>
      </div>}
      {!edit && mode === 'range' && (<>
        <div className="grid-2" style={{ gap: 14 }}>
          <Field label="From floor (0 = Ground)"><input className="form-control" type="number" value={f.from} onChange={(e) => set('from', e.target.value)} /></Field>
          <Field label="To floor"><input className="form-control" type="number" value={f.to} onChange={(e) => set('to', e.target.value)} /></Field>
        </div>
        {wings.length > 0 && <Field label="Create for wings">{wings.map((w) => <label key={w.id} style={{ display: 'block', fontSize: 13 }}><input type="checkbox" checked={f.wingIds.has(w.id)} onChange={(e) => { const n = new Set(f.wingIds); e.target.checked ? n.add(w.id) : n.delete(w.id); set('wingIds', n); }} /> {w.name}</label>)}</Field>}
        <p className="text-muted" style={{ fontSize: 12 }}>Floors that already exist are skipped — nothing is duplicated and no units are created.</p>
      </>)}
      {(edit || mode === 'single') && (<div className="grid-2" style={{ gap: 14 }}>
        <Field label="Floor number"><input className="form-control" type="number" value={f.floorNumber} onChange={(e) => set('floorNumber', e.target.value)} placeholder="0 = Ground" /></Field>
        <Field label="Label"><input className="form-control" value={f.label} onChange={(e) => set('label', e.target.value)} placeholder="Ground / Podium / Terrace" /></Field>
        {edit && <Field label="Sequence (display order)"><input className="form-control" type="number" value={f.sortOrder} onChange={(e) => set('sortOrder', e.target.value)} /></Field>}
        {!edit && wings.length > 0 && <Field label="Wing"><select className="form-control" value={f.wingId} onChange={(e) => set('wingId', e.target.value)}><option value="">No wing (common)</option>{wings.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></Field>}
      </div>)}
    </Modal>
  );
}

/* ═══════════ Secure media helpers ═══════════ */
function SecureImg({ url, alt, style }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let live = true; let obj;
    fetchFileBlob(url).then((b) => { if (live) { obj = URL.createObjectURL(b); setSrc(obj); } }).catch(() => {});
    return () => { live = false; if (obj) URL.revokeObjectURL(obj); };
  }, [url]);
  return src ? <img src={src} alt={alt || ''} style={style} /> : <div style={{ ...style, background: 'var(--bg)', display: 'grid', placeItems: 'center', color: 'var(--text3)' }}><i className="ti ti-photo"></i></div>;
}

async function openSecure(item, download) {
  if (!item.isUploaded) { window.open(item.url, '_blank', 'noopener,noreferrer'); return; }
  const blob = await fetchFileBlob(item.url);
  const obj = URL.createObjectURL(blob);
  if (download) { const a = document.createElement('a'); a.href = obj; a.download = item.originalName || 'file'; a.click(); }
  else window.open(obj, '_blank', 'noopener,noreferrer');
  setTimeout(() => URL.revokeObjectURL(obj), 60000);
}

function useMedia(projectId) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const load = useCallback(async () => {
    try { setData((await gql(PROJECT_MEDIA, { id: projectId })).project); } catch (err) { toast(err.message, 'danger'); }
  }, [projectId]);
  useEffect(() => { load(); }, [load]);
  return [data, load];
}

async function uploadMany(files, fn, toast, after) {
  let ok = 0;
  for (const file of files) {
    try { await fn(file); ok++; } catch (err) { toast(`${file.name}: ${err.message}`, 'danger'); }
  }
  if (ok) toast(`${ok} file${ok === 1 ? '' : 's'} uploaded`);
  after();
}

/* ═══════════ Images & videos ═══════════ */
export function MediaPanel({ projectId }) {
  const toast = useToast(); const { can } = useAuth();
  const canEdit = can('projects.edit');
  const [m, load] = useMedia(projectId);
  const [busy, setBusy] = useState(false);
  const imgRef = useRef(); const vidRef = useRef();
  const [link, setLink] = useState({ url: '', title: '' });
  const run = async (fn, msg) => { try { await fn(); if (msg) toast(msg); load(); } catch (err) { toast(err.message, 'danger'); } };

  if (!m) return <Spinner />;
  const move = (i, d) => { const ids = m.images.map((x) => x.id); const j = i + d; if (j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; run(() => gql(REORDER_PROJECT_IMAGES, { projectId, imageIds: ids })); };

  return (
    <div>
      <div className="card mb-20"><div className="card-header" style={{ display: 'flex', alignItems: 'center' }}><span className="card-title" style={{ flex: 1 }}>Images ({m.images.length})</span>
        {canEdit && <><input ref={imgRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={async (e) => { setBusy(true); await uploadMany([...e.target.files], (f) => uploadProjectFile(projectId, 'image', f, { altText: f.name.replace(/\.[^.]+$/, '') }), toast, load); setBusy(false); e.target.value = ''; }} />
          <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => imgRef.current.click()}><i className="ti ti-upload"></i> {busy ? 'Uploading…' : 'Upload images'}</button></>}
      </div><div className="card-body">
        <p className="text-muted" style={{ fontSize: 12, marginTop: 0 }}>JPG, PNG, WebP or GIF up to 10 MB. The cover image leads the public gallery; “private” images are visible to your team only.</p>
        {m.images.length === 0 && <p className="text-muted">No images yet.</p>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(190px,1fr))', gap: 14 }}>
          {m.images.map((im, i) => (
            <div key={im.id} style={{ border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
              <div style={{ position: 'relative' }}>
                {im.isUploaded ? <SecureImg url={im.url} alt={im.altText} style={{ width: '100%', height: 130, objectFit: 'cover', display: 'block' }} /> : <img src={im.url} alt={im.altText || ''} style={{ width: '100%', height: 130, objectFit: 'cover', display: 'block' }} />}
                {im.isCover && <span className="badge badge-success" style={{ position: 'absolute', top: 6, left: 6 }}>Cover</span>}
                {!im.isPublic && <span className="badge badge-warning" style={{ position: 'absolute', top: 6, right: 6 }}>Private</span>}
              </div>
              <div style={{ padding: 8, fontSize: 12 }}>
                <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{im.altText || im.originalName || 'Image'}</div>
                <div className="text-muted">{fmtSize(im.sizeBytes)}</div>
                {canEdit && <div style={{ display: 'flex', gap: 4, marginTop: 6, flexWrap: 'wrap' }}>
                  <button className="btn btn-outline btn-sm btn-icon" title="Move earlier" disabled={i === 0} onClick={() => move(i, -1)}><i className="ti ti-arrow-left"></i></button>
                  <button className="btn btn-outline btn-sm btn-icon" title="Move later" disabled={i === m.images.length - 1} onClick={() => move(i, 1)}><i className="ti ti-arrow-right"></i></button>
                  {!im.isCover && <button className="btn btn-outline btn-sm" onClick={() => run(() => gql(SET_PROJECT_COVER_IMAGE, { id: im.id }), 'Cover updated')}>Cover</button>}
                  <button className="btn btn-outline btn-sm" onClick={() => run(() => gql(UPDATE_PROJECT_IMAGE, { id: im.id, isPublic: !im.isPublic }))}>{im.isPublic ? 'Make private' : 'Make public'}</button>
                  <button className="btn btn-danger btn-sm btn-icon" onClick={() => confirm('Remove this image?') && run(() => gql(REMOVE_PROJECT_IMAGE, { id: im.id }), 'Image removed')}><i className="ti ti-trash"></i></button>
                </div>}
              </div>
            </div>
          ))}
        </div>
      </div></div>

      <div className="card"><div className="card-header" style={{ display: 'flex', alignItems: 'center' }}><span className="card-title" style={{ flex: 1 }}>Videos ({m.videos.length})</span>
        {canEdit && <><input ref={vidRef} type="file" accept="video/mp4,video/webm" multiple hidden onChange={async (e) => { setBusy(true); await uploadMany([...e.target.files], (f) => uploadProjectFile(projectId, 'video', f, { title: f.name.replace(/\.[^.]+$/, '') }), toast, load); setBusy(false); e.target.value = ''; }} />
          <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => vidRef.current.click()}><i className="ti ti-upload"></i> Upload video</button></>}
      </div><div className="card-body">
        <p className="text-muted" style={{ fontSize: 12, marginTop: 0 }}>MP4 or WebM up to 150 MB — or paste a YouTube/Vimeo link.</p>
        {m.videos.map((v) => (
          <div key={v.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
            <i className="ti ti-movie" style={{ fontSize: 18 }}></i>
            <div style={{ flex: 1 }}><b>{v.title || v.originalName || 'Video'}</b><div className="text-muted" style={{ fontSize: 11 }}>{v.isUploaded ? `Uploaded · ${fmtSize(v.sizeBytes)}` : v.url}{!v.isPublic ? ' · private' : ''}</div></div>
            <button className="btn btn-outline btn-sm" onClick={() => openSecure(v).catch((e) => toast(e.message, 'danger'))}>Open</button>
            {canEdit && <>
              <button className="btn btn-outline btn-sm" onClick={() => run(() => gql(UPDATE_PROJECT_VIDEO, { id: v.id, isPublic: !v.isPublic }))}>{v.isPublic ? 'Make private' : 'Make public'}</button>
              <button className="btn btn-danger btn-sm btn-icon" onClick={() => confirm('Remove this video?') && run(() => gql(REMOVE_PROJECT_VIDEO, { id: v.id }), 'Video removed')}><i className="ti ti-trash"></i></button></>}
          </div>
        ))}
        {canEdit && <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <input className="form-control" placeholder="https://youtu.be/…" value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} />
          <input className="form-control" placeholder="Title" style={{ maxWidth: 200 }} value={link.title} onChange={(e) => setLink({ ...link, title: e.target.value })} />
          <button className="btn btn-outline" disabled={!link.url} onClick={() => run(async () => { await gql(ADD_PROJECT_VIDEO_LINK, { projectId, urls: [link.url], titles: [link.title || null] }); setLink({ url: '', title: '' }); }, 'Video link added')}>Add link</button>
        </div>}
      </div></div>
    </div>
  );
}

/* ═══════════ Documents (master plan, floor plans, price lists, legal …) ═══════════ */
export function DocumentsPanel({ projectId }) {
  const toast = useToast(); const { can } = useAuth();
  const canEdit = can('projects.edit');
  const [m, load] = useMedia(projectId);
  const [type, setType] = useState('ALL');
  const [up, setUp] = useState({ docType: 'FLOOR_PLAN', label: '', isPublic: false });
  const [link, setLink] = useState({ url: '', label: '' });
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const ref = useRef();
  const run = async (fn, msg) => { try { await fn(); if (msg) toast(msg); load(); } catch (err) { toast(err.message, 'danger'); } };
  if (!m) return <Spinner />;
  const docs = type === 'ALL' ? m.documents : m.documents.filter((d) => d.docType === type);

  return (
    <div>
      {editing && <Modal title="Edit document" onClose={() => setEditing(null)} footer={<><button className="btn btn-outline" onClick={() => setEditing(null)}>Cancel</button>
        <button className="btn btn-primary" disabled={!editing.label.trim()} onClick={() => run(async () => { await gql(UPDATE_PROJECT_DOCUMENT, { id: editing.id, label: editing.label, docType: editing.docType, isPublic: editing.isPublic }); setEditing(null); }, 'Document updated')}>Save</button></>}>
        <Field label="Label"><input className="form-control" value={editing.label} onChange={(e) => setEditing({ ...editing, label: e.target.value })} /></Field>
        <Field label="Type"><select className="form-control" value={editing.docType} onChange={(e) => setEditing({ ...editing, docType: e.target.value })}>{DOC_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
        <label style={{ fontSize: 13 }}><input type="checkbox" checked={editing.isPublic} onChange={(e) => setEditing({ ...editing, isPublic: e.target.checked })} /> Visible to customers once the project is published</label>
      </Modal>}

      {canEdit && <div className="card mb-20"><div className="card-header"><span className="card-title">Upload a document</span></div><div className="card-body">
        <div className="grid-2" style={{ gap: 14 }}>
          <Field label="Type"><select className="form-control" value={up.docType} onChange={(e) => setUp({ ...up, docType: e.target.value })}>{DOC_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></Field>
          <Field label="Label"><input className="form-control" value={up.label} onChange={(e) => setUp({ ...up, label: e.target.value })} placeholder="e.g. 2 BHK floor plan, Price list Q1" /></Field>
        </div>
        <label style={{ fontSize: 13, display: 'block', marginBottom: 10 }}><input type="checkbox" checked={up.isPublic} onChange={(e) => setUp({ ...up, isPublic: e.target.checked })} /> Visible to customers once the project is published (leave off for price lists, legal and internal papers)</label>
        <input ref={ref} type="file" hidden multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.docx,.xlsx" onChange={async (e) => { setBusy(true); await uploadMany([...e.target.files], (f) => uploadProjectFile(projectId, 'document', f, { docType: up.docType, label: up.label || f.name.replace(/\.[^.]+$/, ''), isPublic: up.isPublic }), toast, load); setBusy(false); e.target.value = ''; }} />
        <button className="btn btn-primary" disabled={busy} onClick={() => ref.current.click()}><i className="ti ti-upload"></i> {busy ? 'Uploading…' : 'Choose files'}</button>
        <span className="text-muted" style={{ fontSize: 12, marginLeft: 10 }}>PDF, DOCX, XLSX or image · max 25 MB each</span>
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          <input className="form-control" placeholder="…or link an external document https://…" value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} />
          <input className="form-control" style={{ maxWidth: 200 }} placeholder="Label" value={link.label} onChange={(e) => setLink({ ...link, label: e.target.value })} />
          <button className="btn btn-outline" disabled={!link.url || !link.label} onClick={() => run(async () => { await gql(ADD_PROJECT_DOCUMENT_LINK, { projectId, urls: [link.url], labels: [link.label], docType: up.docType }); setLink({ url: '', label: '' }); }, 'Link added')}>Add link</button>
        </div>
      </div></div>}

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        <button className={`btn btn-sm ${type === 'ALL' ? 'btn-primary' : 'btn-outline'}`} onClick={() => setType('ALL')}>All ({m.documents.length})</button>
        {DOC_TYPES.map(([k, l]) => { const n = m.documents.filter((d) => d.docType === k).length; return <button key={k} className={`btn btn-sm ${type === k ? 'btn-primary' : 'btn-outline'}`} onClick={() => setType(k)}>{l}{n ? ` (${n})` : ''}</button>; })}
      </div>
      <div className="card"><div className="table-wrap"><table className="data-table">
        <thead><tr><th>Document</th><th>Type</th><th>Visibility</th><th>Size</th><th>Added</th><th></th></tr></thead>
        <tbody>
          {docs.length === 0 && <tr><td colSpan={6}><div className="empty-state" style={{ padding: 20 }}><p>No documents{type === 'ALL' ? '' : ` of type ${docLabel(type).toLowerCase()}`}</p></div></td></tr>}
          {docs.map((d) => (
            <tr key={d.id}>
              <td className="fw">{d.label}<div className="text-muted" style={{ fontSize: 11 }}>{d.isUploaded ? d.originalName : d.url}</div></td>
              <td><span className="badge badge-navy">{docLabel(d.docType)}</span></td>
              <td><span className={`badge ${d.isPublic ? 'badge-success' : 'badge-warning'}`}>{d.isPublic ? 'Public (when published)' : 'Team only'}</span></td>
              <td>{d.isUploaded ? fmtSize(d.sizeBytes) : 'Link'}</td>
              <td style={{ fontSize: 12 }}>{new Date(d.createdAt).toLocaleDateString('en-IN')}</td>
              <td><div style={{ display: 'flex', gap: 4 }}>
                <button className="btn btn-outline btn-sm" onClick={() => openSecure(d).catch((e) => toast(e.message, 'danger'))}>Open</button>
                {d.isUploaded && <button className="btn btn-outline btn-sm btn-icon" title="Download" onClick={() => openSecure(d, true).catch((e) => toast(e.message, 'danger'))}><i className="ti ti-download"></i></button>}
                {canEdit && <button className="btn btn-outline btn-sm btn-icon" onClick={() => setEditing({ id: d.id, label: d.label, docType: d.docType, isPublic: d.isPublic })}><i className="ti ti-edit"></i></button>}
                {canEdit && <button className="btn btn-danger btn-sm btn-icon" onClick={() => confirm('Remove this document?') && run(() => gql(REMOVE_PROJECT_DOCUMENT, { id: d.id }), 'Document removed')}><i className="ti ti-trash"></i></button>}
              </div></td>
            </tr>
          ))}
        </tbody>
      </table></div></div>
    </div>
  );
}
