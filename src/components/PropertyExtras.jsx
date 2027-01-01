import { useState, useEffect, useCallback } from 'react';
import { gql } from '../lib/api.js';
import { useToast } from '../context/AppContext.jsx';
import { Modal, Spinner } from './ProjectManagement.jsx';
import { PROPERTY_FAQS, SAVE_PROPERTY_FAQ, RESET_PROPERTY_FAQ, DELETE_PROPERTY_FAQ, DEFAULT_FAQS, SAVE_DEFAULT_FAQ, DELETE_DEFAULT_FAQ } from '../lib/queries.js';

/* ─────────── Brokerage ─────────── */
export const emptyBrokerage = () => ({ enabled: false, type: 'PERCENT', value: '' });
export const brokerageFromProperty = (b) => (b?.enabled
  ? { enabled: true, type: b.type, value: String(b.type === 'PERCENT' ? b.percent : Math.round(Number(b.fixedPaise) / 100)) }
  : emptyBrokerage());

export function validateBrokerage(b) {
  if (!b.enabled) return '';
  const v = Number(b.value);
  if (b.value === '' || !Number.isFinite(v)) return 'Enter the brokerage ' + (b.type === 'PERCENT' ? 'percent.' : 'amount.');
  if (b.type === 'PERCENT' && (v <= 0 || v > 100)) return 'Percent must be more than 0 and at most 100.';
  if (b.type === 'FIXED' && (v < 1 || !Number.isInteger(v))) return 'Enter a whole rupee amount of at least ₹1.';
  return '';
}
export const brokerageToInput = (b) => (!b.enabled ? { enabled: false } : b.type === 'PERCENT' ? { enabled: true, type: 'PERCENT', percent: Number(b.value) } : { enabled: true, type: 'FIXED', fixedPaise: Math.round(Number(b.value) * 100) });

export function BrokerageFields({ value, onChange, error, price }) {
  const set = (patch) => onChange({ ...value, ...patch });
  const est = value.enabled && value.type === 'PERCENT' && Number(value.value) > 0 && price ? Math.round(price * Number(value.value) / 100) : null;
  return (
    <div style={{ gridColumn: '1/-1' }}>
      <label className="form-label">Brokerage</label>
      <div style={{ display: 'flex', gap: 18, margin: '4px 0 10px', fontSize: 13 }}>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="radio" checked={!value.enabled} onChange={() => set({ enabled: false })} /> No brokerage</label>
        <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="radio" checked={value.enabled} onChange={() => set({ enabled: true })} /> Brokerage is charged</label>
      </div>
      {value.enabled && (
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <select className="form-control" style={{ width: 190 }} value={value.type} onChange={(e) => set({ type: e.target.value, value: '' })}>
            <option value="PERCENT">% of the price</option><option value="FIXED">Fixed amount (₹)</option>
          </select>
          <input className={`form-control${error ? ' invalid' : ''}`} style={{ width: 170 }} type="number" min="0" step={value.type === 'PERCENT' ? '0.01' : '1'} value={value.value} onChange={(e) => set({ value: e.target.value })} placeholder={value.type === 'PERCENT' ? 'e.g. 2' : 'e.g. 50000'} />
          {est ? <span className="text-muted" style={{ fontSize: 12, alignSelf: 'center' }}>≈ ₹{est.toLocaleString('en-IN')}</span> : null}
        </div>
      )}
      {error && <div className="form-error"><i className="ti ti-alert-circle"></i>{error}</div>}
      <div className="form-hint">Shown to visitors on the property page.</div>
    </div>
  );
}

/* ─────────── Per-property FAQs ─────────── */
export function PropertyFaqModal({ property, onClose }) {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [edit, setEdit] = useState(null);   // { id?, templateId?, question, answer }
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => gql(PROPERTY_FAQS, { id: property.id }).then((d) => setData(d.property.faqs)).catch((e) => setErr(e.message)), [property.id]);
  useEffect(() => { load(); }, [load]);

  async function run(fn, msg) { setBusy(true); setErr(''); try { await fn(); toast(msg); await load(); setEdit(null); } catch (e) { setErr(e.message); } finally { setBusy(false); } }
  const save = () => run(() => gql(SAVE_PROPERTY_FAQ, { propertyId: property.id, input: { id: edit.id || undefined, templateId: edit.templateId || undefined, question: edit.question, answer: edit.answer } }), 'Saved');

  return (
    <Modal wide title={`Questions & answers — ${property.title}`} onClose={onClose} footer={<button className="btn btn-primary" onClick={onClose}>Done</button>}>
      <p className="text-muted" style={{ fontSize: 12.5, marginTop: 0 }}>Default questions are filled in automatically from this property's details and shown to visitors. Edit an answer, hide a question, or add your own.</p>
      {err && <div className="form-alert"><i className="ti ti-alert-circle"></i><span>{err}</span></div>}
      {!data && !err && <Spinner />}
      {data && data.map((f) => (
        <div key={f.id} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', marginBottom: 10, opacity: f.isHidden ? 0.55 : 1 }}>
          {edit && (edit.id === f.id || (f.isDefault && edit.templateId === f.templateId)) ? (
            <div>
              <input className="form-control" style={{ marginBottom: 8 }} value={edit.question} onChange={(e) => setEdit({ ...edit, question: e.target.value })} disabled={f.isDefault} />
              <textarea className="form-control" rows={3} value={edit.answer} onChange={(e) => setEdit({ ...edit, answer: e.target.value })} />
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button className="btn btn-primary btn-sm" disabled={busy || !edit.answer.trim()} onClick={save}>Save</button>
                <button className="btn btn-outline btn-sm" onClick={() => setEdit(null)}>Cancel</button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{f.question} {f.isDefault && <span className="badge badge-navy" style={{ marginLeft: 6 }}>Default</span>} {f.isHidden && <span className="badge badge-warning" style={{ marginLeft: 4 }}>Hidden</span>} {f.isDefault && f.isCustomised && !f.isHidden && <span className="badge badge-success" style={{ marginLeft: 4 }}>Edited</span>}</div>
                <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 4 }}>{f.answer}</div>
              </div>
              <div style={{ display: 'flex', gap: 4, alignItems: 'flex-start' }}>
                <button className="btn btn-outline btn-sm btn-icon" title="Edit answer" onClick={() => setEdit({ id: f.isDefault ? null : f.id, templateId: f.templateId, question: f.question, answer: f.answer })}><i className="ti ti-edit"></i></button>
                {f.isDefault
                  ? <>
                      <button className="btn btn-outline btn-sm btn-icon" title={f.isHidden ? 'Show' : 'Hide'} disabled={busy} onClick={() => run(() => gql(SAVE_PROPERTY_FAQ, { propertyId: property.id, input: { templateId: f.templateId, answer: f.isCustomised ? f.answer : undefined, isHidden: !f.isHidden } }), f.isHidden ? 'Shown' : 'Hidden')}><i className={`ti ${f.isHidden ? 'ti-eye' : 'ti-eye-off'}`}></i></button>
                      {f.isCustomised && <button className="btn btn-outline btn-sm btn-icon" title="Restore the default answer" disabled={busy} onClick={() => run(() => gql(RESET_PROPERTY_FAQ, { propertyId: property.id, templateId: f.templateId }), 'Restored')}><i className="ti ti-restore"></i></button>}
                    </>
                  : <button className="btn btn-danger btn-sm btn-icon" title="Delete" disabled={busy} onClick={() => { if (confirm('Delete this question?')) run(() => gql(DELETE_PROPERTY_FAQ, { id: f.id }), 'Deleted'); }}><i className="ti ti-trash"></i></button>}
              </div>
            </div>
          )}
        </div>
      ))}
      {data && (edit && !edit.id && !edit.templateId
        ? (
          <div style={{ border: '1px dashed var(--border2)', borderRadius: 8, padding: 12 }}>
            <input className="form-control" style={{ marginBottom: 8 }} placeholder="Your question" maxLength={300} value={edit.question} onChange={(e) => setEdit({ ...edit, question: e.target.value })} />
            <textarea className="form-control" rows={3} placeholder="Your answer" maxLength={2000} value={edit.answer} onChange={(e) => setEdit({ ...edit, answer: e.target.value })} />
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="btn btn-primary btn-sm" disabled={busy || edit.question.trim().length < 3 || edit.answer.trim().length < 3} onClick={save}>Add question</button>
              <button className="btn btn-outline btn-sm" onClick={() => setEdit(null)}>Cancel</button>
            </div>
          </div>
        )
        : <button className="btn btn-outline btn-sm" onClick={() => setEdit({ question: '', answer: '' })}><i className="ti ti-plus"></i> Add your own question</button>)}
    </Modal>
  );
}

/* ─────────── Platform default FAQs (Super Admin) ─────────── */
export function DefaultFaqsPanel() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [edit, setEdit] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => gql(DEFAULT_FAQS).then((d) => setRows(d.defaultFaqs)).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);
  async function run(fn, msg) { setBusy(true); setErr(''); try { await fn(); toast(msg); await load(); setEdit(null); } catch (e) { setErr(e.message); } finally { setBusy(false); } }
  const save = () => run(() => gql(SAVE_DEFAULT_FAQ, { input: { id: edit.id || undefined, question: edit.question, answer: edit.answer, sortOrder: Number(edit.sortOrder) || 100, isActive: edit.isActive } }), 'Saved');
  return (
    <div className="card"><div className="card-header"><span className="card-title">Default questions &amp; answers</span><button className="btn btn-primary btn-sm" onClick={() => setEdit({ question: '', answer: '', sortOrder: (rows?.length || 0) * 10 + 10, isActive: true })}><i className="ti ti-plus"></i> Add</button></div>
      <div className="card-body">
        <p className="text-muted" style={{ fontSize: 12.5, marginTop: 0 }}>These appear on every property page. Answers can use placeholders: <code>{'{title} {price} {city} {locality} {location} {bhk} {area} {possession} {rera} {brokerage}'}</code>. Write <code>answer||fallback</code> to show a fallback when a value is missing.</p>
        {err && <div className="form-alert"><i className="ti ti-alert-circle"></i><span>{err}</span></div>}
        {!rows && !err && <Spinner />}
        {rows && rows.map((r) => (
          <div key={r.id} style={{ border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', marginBottom: 8, opacity: r.isActive ? 1 : 0.5 }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <div style={{ flex: 1 }}><div style={{ fontWeight: 600, fontSize: 13 }}>{r.question} {!r.isActive && <span className="badge badge-warning">Off</span>}</div><div className="text-muted" style={{ fontSize: 12, marginTop: 4 }}>{r.answer}</div></div>
              <button className="btn btn-outline btn-sm btn-icon" onClick={() => setEdit({ ...r })}><i className="ti ti-edit"></i></button>
              <button className="btn btn-danger btn-sm btn-icon" onClick={() => { if (confirm('Delete this default question? It disappears from every property.')) run(() => gql(DELETE_DEFAULT_FAQ, { id: r.id }), 'Deleted'); }}><i className="ti ti-trash"></i></button>
            </div>
          </div>
        ))}
      </div>
      {edit && (
        <Modal title={edit.id ? 'Edit default question' : 'New default question'} onClose={() => setEdit(null)} footer={<><button className="btn btn-outline" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn-primary" disabled={busy || edit.question.trim().length < 3 || edit.answer.trim().length < 3} onClick={save}>Save</button></>}>
          <div className="form-group"><label className="form-label">Question</label><input className="form-control" value={edit.question} maxLength={300} onChange={(e) => setEdit({ ...edit, question: e.target.value })} /></div>
          <div className="form-group"><label className="form-label">Answer template</label><textarea className="form-control" rows={4} value={edit.answer} maxLength={2000} onChange={(e) => setEdit({ ...edit, answer: e.target.value })} /></div>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <div className="form-group" style={{ margin: 0 }}><label className="form-label">Order</label><input className="form-control" style={{ width: 100 }} type="number" value={edit.sortOrder} onChange={(e) => setEdit({ ...edit, sortOrder: e.target.value })} /></div>
            <label style={{ fontSize: 13, display: 'flex', gap: 6, alignItems: 'center', marginTop: 18 }}><input type="checkbox" checked={edit.isActive} onChange={(e) => setEdit({ ...edit, isActive: e.target.checked })} /> Show on properties</label>
          </div>
        </Modal>
      )}
    </div>
  );
}

/** Builder / Owner: pick an existing approved organization, or type another name (e.g. a third-party builder). */
export function BuilderSelect({ value, onChange, names, className = 'form-control' }) {
  const list = [...new Set((names || []).filter(Boolean))];
  const custom = !!value && !list.includes(value);
  const [other, setOther] = useState(custom);
  const sel = other ? '__other' : value || '';
  return (
    <div>
      <select className={className} value={sel} onChange={(e) => { if (e.target.value === '__other') { setOther(true); onChange(''); } else { setOther(false); onChange(e.target.value); } }}>
        <option value="">— Select organization —</option>
        {list.map((n) => <option key={n} value={n}>{n}</option>)}
        <option value="__other">Other (type a name)…</option>
      </select>
      {other && <input className={className} style={{ marginTop: 6 }} placeholder="Builder / owner name" maxLength={150} value={value} onChange={(e) => onChange(e.target.value)} />}
    </div>
  );
}
