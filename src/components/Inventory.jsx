import { useState, useEffect, useCallback, useRef } from 'react';
import { gql, uploadUnitFile, fetchFileBlob, downloadAuthFile, importInventoryFile } from '../lib/api.js';
import {
  INVENTORY_VIEW, INVENTORY_REPORT, UNITS_LIST, UNIT_DETAIL, CREATE_UNIT, UPDATE_UNIT, SET_UNIT_STATUS, DELETE_UNIT,
  BULK_CREATE_UNITS, REMOVE_UNIT_IMAGE, REMOVE_UNIT_DOCUMENT,
} from '../lib/queries.js';
import { useToast, useAuth } from '../context/AppContext.jsx';
import { Modal, Field, Spinner, inr, pretty, fmtSize } from './ProjectManagement.jsx';

/* ── status colours (spec: green/yellow/blue/red/grey/orange; Cancelled gets its own hatched purple) ── */
export const STATUS_META = {
  AVAILABLE: { label: 'Available', color: '#2e9e5b', text: '#fff' },
  RESERVED:  { label: 'Reserved',  color: '#f2c230', text: '#3b2f00' },
  BOOKED:    { label: 'Booked',    color: '#2f6fdb', text: '#fff' },
  SOLD:      { label: 'Sold',      color: '#d64045', text: '#fff' },
  BLOCKED:   { label: 'Blocked',   color: '#8a8f98', text: '#fff' },
  HOLD:      { label: 'Hold',      color: '#f08a24', text: '#fff' },
  CANCELLED: { label: 'Cancelled', color: '#7a5aa6', text: '#fff', hatch: true },
};
const STATUSES = Object.keys(STATUS_META);
const PROPERTY_TYPES = ['APARTMENT', 'VILLA', 'PLOT', 'COMMERCIAL', 'OFFICE', 'PG_ROOM'];
const NEEDS_REASON = (from, to) => ['BLOCKED', 'HOLD', 'CANCELLED', 'AVAILABLE'].includes(to) || from === 'SOLD';
const rupeesToPaise = (v) => (v === '' || v == null ? undefined : Math.round(Number(v) * 100));
const paiseToRupees = (p) => (p == null ? '' : String(Number(p) / 100));
const dt = (v) => (v ? new Date(v).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—');
const num = (v) => (v === '' || v == null ? undefined : Number(v));

export function StatusChip({ status, small }) {
  const m = STATUS_META[status] || STATUS_META.AVAILABLE;
  return (
    <span style={{ display: 'inline-block', padding: small ? '2px 8px' : '4px 10px', borderRadius: 999, fontSize: small ? 11 : 12, fontWeight: 700, background: m.color, color: m.text, ...(m.hatch ? { backgroundImage: 'repeating-linear-gradient(45deg,rgba(255,255,255,.25) 0 4px,transparent 4px 8px)' } : {}) }}>
      {m.label}
    </span>
  );
}

/* ═════════════════════════ Panel ═════════════════════════ */
export function InventoryPanel({ projectId }) {
  const toast = useToast();
  const { can } = useAuth();
  const [view, setView] = useState('visual');             // visual | table | reports
  const [data, setData] = useState(null);                  // inventoryView
  const [report, setReport] = useState(null);
  const [table, setTable] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [f, setF] = useState({ search: '', towerId: '', statuses: [], configuration: '', facing: '', minPrice: '', maxPrice: '', minArea: '' });
  const [openUnit, setOpenUnit] = useState(null);
  const [modal, setModal] = useState(null);                // 'create' | 'bulk' | 'import'

  const filter = useCallback(() => {
    const o = {};
    if (f.search.trim()) o.search = f.search.trim();
    if (f.towerId) o.towerId = f.towerId;
    if (f.statuses.length) o.statuses = f.statuses;
    if (f.configuration.trim()) o.configuration = f.configuration.trim();
    if (f.facing.trim()) o.facing = f.facing.trim();
    if (f.minPrice !== '') o.minPrice = rupeesToPaise(f.minPrice);
    if (f.maxPrice !== '') o.maxPrice = rupeesToPaise(f.maxPrice);
    if (f.minArea !== '') o.minArea = Number(f.minArea);
    return o;
  }, [f]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const fl = filter();
      if (view === 'visual') setData((await gql(INVENTORY_VIEW, { projectId, filter: fl })).inventoryView);
      if (view === 'table') {
        setTable((await gql(UNITS_LIST, { filter: { ...fl, projectId }, pagination: { page, pageSize: 25 } })).units);
        if (!data) setData((await gql(INVENTORY_VIEW, { projectId })).inventoryView);
      }
      if (view === 'reports') setReport((await gql(INVENTORY_REPORT, { projectId, towerId: f.towerId || null })).inventoryReport);
      if (view !== 'visual' && !data) setData((await gql(INVENTORY_VIEW, { projectId })).inventoryView);
    } catch (e) { toast(e.message, 'danger'); } finally { setLoading(false); }
  }, [projectId, view, page, filter, f.towerId]);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { const h = setTimeout(load, 250); return () => clearTimeout(h); }, [load]);
  useEffect(() => { setPage(1); }, [f, view]);

  const refreshAll = () => { setData(null); load(); };
  const toggleStatus = (s) => setF((x) => ({ ...x, statuses: x.statuses.includes(s) ? x.statuses.filter((y) => y !== s) : [...x.statuses, s] }));
  const filtering = Object.values(f).some((v) => (Array.isArray(v) ? v.length : v !== ''));

  async function exportXlsx() {
    const p = new URLSearchParams({ projectId });
    const fl = filter();
    if (fl.towerId) p.set('towerId', fl.towerId);
    if (fl.statuses) p.set('status', fl.statuses.join(','));
    for (const k of ['configuration', 'facing', 'search', 'minPrice', 'maxPrice', 'minArea']) if (fl[k] != null) p.set(k, fl[k]);
    try { await downloadAuthFile(`/inventory/export.xlsx?${p}`, 'inventory-export.xlsx'); toast('Export downloaded'); } catch (e) { toast(e.message, 'danger'); }
  }

  const summary = data?.summary;
  const countOf = (s) => summary?.byStatus.find((x) => x.status === s)?.count ?? 0;

  return (
    <div>
      {modal === 'create' && <UnitFormModal data={data} onClose={() => setModal(null)} onSaved={() => { setModal(null); refreshAll(); }} />}
      {modal === 'bulk' && <BulkModal data={data} onClose={() => setModal(null)} onDone={() => { setModal(null); refreshAll(); }} />}
      {modal === 'import' && <ImportModal projectId={projectId} onClose={() => setModal(null)} onDone={() => { setModal(null); refreshAll(); }} />}
      {openUnit && <UnitDrawer unitId={openUnit} onClose={() => setOpenUnit(null)} onChanged={refreshAll} />}

      {/* legend + counts (click to filter) */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        {STATUSES.map((s) => (
          <button key={s} onClick={() => toggleStatus(s)} title={`Filter: ${STATUS_META[s].label}`}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', borderRadius: 8, border: f.statuses.includes(s) ? `2px solid ${STATUS_META[s].color}` : '1px solid var(--border)', background: 'var(--card)', cursor: 'pointer' }}>
            <span style={{ width: 14, height: 14, borderRadius: 4, background: STATUS_META[s].color, ...(STATUS_META[s].hatch ? { backgroundImage: 'repeating-linear-gradient(45deg,rgba(255,255,255,.35) 0 3px,transparent 3px 6px)' } : {}) }} />
            <span style={{ fontSize: 13, fontWeight: 600 }}>{STATUS_META[s].label}</span>
            <span style={{ fontSize: 13, color: 'var(--text3)' }}>{countOf(s)}</span>
          </button>
        ))}
        {summary && <div style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--text2)', alignSelf: 'center' }}>{summary.total} units · Total value {inr(summary.totalValuePaise)} · Available {inr(summary.availableValuePaise)} · Sold {inr(summary.soldValuePaise)}</div>}
      </div>

      {/* toolbar */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <div className="tab-bar" style={{ margin: 0 }}>
          {[['visual', 'Visual inventory', 'ti-layout-grid'], ['table', 'Unit list', 'ti-table'], ['reports', 'Availability reports', 'ti-chart-bar']].map(([k, l, i]) => (
            <button key={k} className={`tab-item ${view === k ? 'active' : ''}`} onClick={() => setView(k)}><i className={`ti ${i}`}></i> {l}</button>
          ))}
        </div>
        <div style={{ flex: 1 }} />
        {can('inventory.create') && <button className="btn btn-primary btn-sm" disabled={!data} onClick={() => setModal('create')}><i className="ti ti-plus"></i> Add unit</button>}
        {can('inventory.create') && <button className="btn btn-outline btn-sm" disabled={!data} onClick={() => setModal('bulk')}><i className="ti ti-stack-2"></i> Bulk create</button>}
        {can('inventory.create') && <button className="btn btn-outline btn-sm" onClick={() => setModal('import')}><i className="ti ti-file-import"></i> Import Excel</button>}
        {can('inventory.export') && <button className="btn btn-outline btn-sm" onClick={exportXlsx}><i className="ti ti-file-export"></i> Export Excel</button>}
      </div>

      <div className="card" style={{ marginBottom: 14 }}><div className="card-body" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', padding: 12 }}>
        <input className="form-control" style={{ maxWidth: 200 }} placeholder="Search unit, tower, config…" value={f.search} onChange={(e) => setF({ ...f, search: e.target.value })} />
        <select className="form-control" style={{ maxWidth: 150 }} value={f.towerId} onChange={(e) => setF({ ...f, towerId: e.target.value })}><option value="">All towers</option>{data?.towers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
        <input className="form-control" style={{ maxWidth: 120 }} placeholder="Config (2 BHK)" value={f.configuration} onChange={(e) => setF({ ...f, configuration: e.target.value })} />
        <input className="form-control" style={{ maxWidth: 110 }} placeholder="Facing" value={f.facing} onChange={(e) => setF({ ...f, facing: e.target.value })} />
        <input className="form-control" style={{ maxWidth: 120 }} type="number" placeholder="Min ₹" value={f.minPrice} onChange={(e) => setF({ ...f, minPrice: e.target.value })} />
        <input className="form-control" style={{ maxWidth: 120 }} type="number" placeholder="Max ₹" value={f.maxPrice} onChange={(e) => setF({ ...f, maxPrice: e.target.value })} />
        <input className="form-control" style={{ maxWidth: 120 }} type="number" placeholder="Min sqft" value={f.minArea} onChange={(e) => setF({ ...f, minArea: e.target.value })} />
        {filtering && <button className="btn btn-ghost btn-sm" onClick={() => setF({ search: '', towerId: '', statuses: [], configuration: '', facing: '', minPrice: '', maxPrice: '', minArea: '' })}><i className="ti ti-x"></i> Clear</button>}
      </div></div>

      {loading && !data && <Spinner />}

      {view === 'visual' && data && (
        <div>
          {data.towers.length === 0 && <div className="empty-state"><i className="ti ti-building"></i><p>This project has no towers yet. Add towers and floors in the Structure tab, then create units here.</p></div>}
          {data.towers.map((t) => (
            <div key={t.id} className="card" style={{ marginBottom: 16 }}>
              <div className="card-header"><span className="card-title"><i className="ti ti-building-skyscraper"></i> {t.name}{t.code ? ` (${t.code})` : ''}</span><span className="text-muted" style={{ fontSize: 12 }}>{t.summary.total} units shown</span></div>
              <div className="card-body">
                {t.floors.length === 0 && <p className="text-muted" style={{ fontSize: 13 }}>{filtering ? 'No units match the filters.' : 'No floors yet.'}</p>}
                {[...t.floors].sort((a, b) => b.floorNumber - a.floorNumber).map((fl) => (
                  <div key={fl.id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '8px 0', borderTop: '1px dashed var(--border)' }}>
                    <div style={{ width: 92, flexShrink: 0, fontSize: 12, fontWeight: 700, color: 'var(--text2)' }}>{fl.label || `Floor ${fl.floorNumber}`}{fl.wingName && <div style={{ fontWeight: 500, color: 'var(--text3)' }}>{fl.wingName}</div>}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {fl.units.length === 0 && <span className="text-muted" style={{ fontSize: 12 }}>No units</span>}
                      {fl.units.map((u) => {
                        const m = STATUS_META[u.status];
                        return (
                          <button key={u.id} onClick={() => setOpenUnit(u.id)} title={`${u.unitNo} · ${m.label}${u.configuration ? ` · ${u.configuration}` : ''} · ${u.priceDisplay}`} data-status={u.status} data-unit={u.unitNo}
                            style={{ width: 92, padding: '7px 6px', borderRadius: 8, border: m.hatch ? '2px dashed #4b3570' : '2px solid transparent', background: m.color, color: m.text, cursor: 'pointer', textAlign: 'center', ...(m.hatch ? { backgroundImage: 'repeating-linear-gradient(45deg,rgba(255,255,255,.18) 0 5px,transparent 5px 10px)' } : {}) }}>
                            <div style={{ fontWeight: 800, fontSize: 14 }}>{u.unitNo}</div>
                            <div style={{ fontSize: 11, opacity: 0.95 }}>{u.configuration || '—'}</div>
                            <div style={{ fontSize: 11, fontWeight: 600 }}>{inr(u.totalPricePaise)}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {view === 'table' && table && (
        <div className="card"><div className="table-wrap"><table className="data-table">
          <thead><tr><th>Unit</th><th>Tower / Wing / Floor</th><th>Configuration</th><th>Super built-up</th><th>Facing</th><th>Parking</th><th>Total price</th><th>Status</th></tr></thead>
          <tbody>
            {table.items.length === 0 && <tr><td colSpan={8}><div className="empty-state" style={{ padding: 20 }}><p>No units match</p></div></td></tr>}
            {table.items.map((u) => (
              <tr key={u.id} style={{ cursor: 'pointer' }} onClick={() => setOpenUnit(u.id)}>
                <td className="fw">{u.unitNo}</td><td>{u.towerName}{u.wingName ? ` · ${u.wingName}` : ''} · Floor {u.floorNumber}</td>
                <td>{u.configuration || pretty(u.propertyType)}</td><td>{u.superBuiltupSqft ? `${u.superBuiltupSqft} sqft` : '—'}</td><td>{u.facing || '—'}</td><td>{u.parkingCount}</td>
                <td style={{ fontWeight: 700 }}>{inr(u.totalPricePaise)}</td><td><StatusChip status={u.status} small /></td>
              </tr>
            ))}
          </tbody>
        </table></div>
        <div className="card-footer" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="text-muted" style={{ fontSize: 12 }}>{table.pageInfo.totalCount} units</span><div style={{ flex: 1 }} />
          <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</button>
          <span style={{ fontSize: 12 }}>Page {table.pageInfo.page}</span>
          <button className="btn btn-outline btn-sm" disabled={!table.pageInfo.hasNextPage} onClick={() => setPage(page + 1)}>Next</button>
        </div></div>
      )}

      {view === 'reports' && report && <ReportView report={report} />}
    </div>
  );
}

/* ═════════════════════════ Reports ═════════════════════════ */
function ReportTable({ title, rows }) {
  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-header"><span className="card-title">{title}</span></div>
      <div className="table-wrap"><table className="data-table">
        <thead><tr><th>{title.replace('By ', '')}</th><th>Total</th>{STATUSES.map((s) => <th key={s}><span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: 3, background: STATUS_META[s].color, marginRight: 4 }} />{STATUS_META[s].label}</th>)}<th>Sold %</th><th>Total value</th><th>Available value</th></tr></thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={12}><div className="empty-state" style={{ padding: 14 }}><p>No data</p></div></td></tr>}
          {rows.map((r) => (
            <tr key={r.key}><td className="fw">{r.label}</td><td>{r.total}</td>{STATUSES.map((s) => <td key={s}>{r[s.toLowerCase()]}</td>)}
              <td><div style={{ display: 'flex', alignItems: 'center', gap: 6 }}><div style={{ width: 60, height: 6, background: 'var(--bg)', borderRadius: 3 }}><div style={{ width: `${r.soldPercent}%`, height: 6, background: STATUS_META.SOLD.color, borderRadius: 3 }} /></div>{r.soldPercent}%</div></td>
              <td>{inr(r.totalValuePaise)}</td><td>{inr(r.availableValuePaise)}</td></tr>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}
function ReportView({ report }) {
  return (
    <div>
      <p className="text-muted" style={{ fontSize: 12, marginBottom: 10 }}>Generated {dt(report.generatedAt)} · {report.summary.total} units · Total value {inr(report.summary.totalValuePaise)}</p>
      <ReportTable title="By tower" rows={report.byTower} />
      <ReportTable title="By floor" rows={report.byFloor} />
      <ReportTable title="By configuration" rows={report.byConfiguration} />
    </div>
  );
}

/* ═════════════════════════ Unit drawer ═════════════════════════ */
function Thumb({ url, alt }) {
  const [src, setSrc] = useState(null);
  useEffect(() => { let u; let live = true; fetchFileBlob(url).then((b) => { if (live) { u = URL.createObjectURL(b); setSrc(u); } }).catch(() => {}); return () => { live = false; if (u) URL.revokeObjectURL(u); }; }, [url]);
  return src ? <img src={src} alt={alt || ''} style={{ width: 110, height: 80, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)' }} /> : <div style={{ width: 110, height: 80, background: 'var(--bg)', borderRadius: 6 }} />;
}

export function UnitDrawer({ unitId, onClose, onChanged }) {
  const toast = useToast();
  const { can } = useAuth();
  const [u, setU] = useState(null);
  const [err, setErr] = useState('');
  const [action, setAction] = useState(null);   // target status
  const [edit, setEdit] = useState(false);
  const fileRef = useRef(null); const docRef = useRef(null);

  const load = useCallback(async () => {
    try { const d = await gql(UNIT_DETAIL, { id: unitId }); if (!d.unit) setErr('Unit not found or not visible to you.'); else setU(d.unit); } catch (e) { setErr(e.message); }
  }, [unitId]);
  useEffect(() => { load(); }, [load]);
  const changed = () => { load(); onChanged?.(); };

  async function run(fn, msg) { try { await fn(); toast(msg); changed(); } catch (e) { toast(e.message, 'danger'); } }
  async function upload(kind, file, meta) {
    if (!file) return;
    try { await uploadUnitFile(unitId, kind, file, meta); toast(`${kind === 'image' ? 'Image' : 'Document'} uploaded`); load(); } catch (e) { toast(e.message, 'danger'); }
  }
  async function openDoc(d) { try { const b = await fetchFileBlob(d.url); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.target = '_blank'; a.download = d.originalName || d.label; a.click(); } catch (e) { toast(e.message, 'danger'); } }

  const held = u && ['RESERVED', 'BOOKED', 'SOLD'].includes(u.status);
  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()} style={{ justifyContent: 'flex-end', padding: 0 }}>
      <div style={{ background: '#fff', width: 'min(560px,100%)', height: '100%', overflowY: 'auto', boxShadow: 'var(--shadow-lg)' }} data-testid="unit-drawer">
        <div className="modal-header" style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 2 }}>
          <span className="modal-title">{u ? <>Unit {u.unitNo} <StatusChip status={u.status} small /></> : 'Unit'}</span>
          <button className="modal-close" onClick={onClose}><i className="ti ti-x"></i></button>
        </div>
        {err && <div className="empty-state" style={{ padding: 30 }}><p>{err}</p></div>}
        {!u && !err && <Spinner />}
        {u && (
          <div style={{ padding: 18 }}>
            {action && <StatusModal unit={u} to={action} onClose={() => setAction(null)} onDone={() => { setAction(null); changed(); }} />}
            {edit && <UnitFormModal unit={u} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); changed(); }} />}

            <p className="text-muted" style={{ fontSize: 13, marginBottom: 12 }}>{u.projectName} › {u.towerName}{u.wingName ? ` › ${u.wingName}` : ''} › Floor {u.floorNumber}</p>

            {can('inventory.approve') ? (
              <div style={{ marginBottom: 14 }}>
                <div className="form-label">Change status</div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {u.allowedTransitions.length === 0 && <span className="text-muted" style={{ fontSize: 12 }}>No status changes available.</span>}
                  {u.allowedTransitions.map((s) => <button key={s} className="btn btn-sm" data-action={s} style={{ background: STATUS_META[s].color, color: STATUS_META[s].text }} onClick={() => setAction(s)}>→ {STATUS_META[s].label}</button>)}
                </div>
              </div>
            ) : <p className="text-muted" style={{ fontSize: 12, marginBottom: 12 }}>You can view this unit but are not authorised to change its status.</p>}

            <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
              {can('inventory.edit') && <button className="btn btn-outline btn-sm" onClick={() => setEdit(true)}><i className="ti ti-edit"></i> Edit{can('inventory.price') ? ' / price' : ''}</button>}
              {can('inventory.delete') && !held && <button className="btn btn-danger btn-sm" onClick={() => { if (confirm(`Delete unit ${u.unitNo}?`)) run(async () => { await gql(DELETE_UNIT, { id: u.id }); onClose(); }, 'Unit deleted'); }}><i className="ti ti-trash"></i> Delete</button>}
            </div>

            {u.activeHold && (
              <div className="card" style={{ marginBottom: 14, borderLeft: `4px solid ${STATUS_META[u.status]?.color}` }}><div className="card-body" style={{ padding: 12, fontSize: 13 }}>
                <b>{u.activeHold.kind === 'BOOKING' ? 'Active booking' : 'Active reservation'}</b> — {u.activeHold.customerName || 'Linked lead'}{u.activeHold.customerPhone ? ` · ${u.activeHold.customerPhone}` : ''}
                <div className="text-muted" style={{ fontSize: 12 }}>Since {dt(u.activeHold.createdAt)}{u.activeHold.createdByName ? ` by ${u.activeHold.createdByName}` : ''}{u.activeHold.tokenAmountPaise ? ` · Token ${inr(u.activeHold.tokenAmountPaise)}` : ''}{u.activeHold.expiresAt ? ` · Expires ${dt(u.activeHold.expiresAt)}` : ''}</div>
              </div></div>
            )}

            <div className="grid-2" style={{ gap: 10, fontSize: 13, marginBottom: 14 }}>
              {[['Configuration', u.configuration], ['Property type', pretty(u.propertyType)], ['Facing', u.facing], ['Parking', u.parkingCount],
                ['Carpet area', u.carpetAreaSqft && `${u.carpetAreaSqft} sqft`], ['Built-up area', u.builtUpAreaSqft && `${u.builtUpAreaSqft} sqft`], ['Super built-up', u.superBuiltupSqft && `${u.superBuiltupSqft} sqft`], ['Status since', dt(u.statusChangedAt)]]
                .map(([k, v]) => <div key={k}><div className="text-muted" style={{ fontSize: 11 }}>{k}</div><div style={{ fontWeight: 600 }}>{v || '—'}</div></div>)}
            </div>
            {u.description && <p style={{ fontSize: 13, marginBottom: 14 }}>{u.description}</p>}

            <div className="card" style={{ marginBottom: 14 }}><div className="card-body" style={{ padding: 12, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Base price</span><b>{inr(u.pricePaise)}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>PLC</span><b>{inr(u.plcPaise)}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Additional charges</span><b>{inr(u.additionalChargesPaise)}</b></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border)', marginTop: 6, paddingTop: 6, fontSize: 15 }}><span>Total price</span><b data-testid="total-price">{inr(u.totalPricePaise)}</b></div>
            </div></div>

            <h4 style={{ margin: '14px 0 6px' }}>Images</h4>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {u.images.map((im) => (
                <div key={im.id} style={{ position: 'relative' }}><Thumb url={im.url} alt={im.altText} />
                  {can('inventory.edit') && <button className="btn btn-danger btn-sm btn-icon" style={{ position: 'absolute', top: 2, right: 2, padding: 2 }} onClick={() => run(() => gql(REMOVE_UNIT_IMAGE, { id: im.id }), 'Image removed')}><i className="ti ti-x"></i></button>}
                </div>
              ))}
              {u.images.length === 0 && <span className="text-muted" style={{ fontSize: 12 }}>No images</span>}
            </div>
            {can('inventory.edit') && <><input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { upload('image', e.target.files[0]); e.target.value = ''; }} />
              <button className="btn btn-outline btn-sm" style={{ marginTop: 6 }} onClick={() => fileRef.current.click()}><i className="ti ti-upload"></i> Upload image</button></>}

            <h4 style={{ margin: '14px 0 6px' }}>Documents</h4>
            {u.documents.map((d) => (
              <div key={d.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 0', fontSize: 13 }}>
                <i className="ti ti-file"></i><a href="#" onClick={(e) => { e.preventDefault(); openDoc(d); }}>{d.label}</a><span className="badge badge-navy">{pretty(d.docType)}</span><span className="text-muted" style={{ fontSize: 11 }}>{fmtSize(d.sizeBytes)}</span>
                {can('inventory.edit') && <button className="btn btn-ghost btn-sm btn-icon" style={{ marginLeft: 'auto', color: 'var(--danger)' }} onClick={() => run(() => gql(REMOVE_UNIT_DOCUMENT, { id: d.id }), 'Document removed')}><i className="ti ti-trash"></i></button>}
              </div>
            ))}
            {u.documents.length === 0 && <span className="text-muted" style={{ fontSize: 12 }}>No documents</span>}
            {can('inventory.edit') && <><input ref={docRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.docx" hidden onChange={(e) => { const file = e.target.files[0]; upload('document', file, { label: file?.name, docType: 'OTHER' }); e.target.value = ''; }} />
              <div><button className="btn btn-outline btn-sm" style={{ marginTop: 6 }} onClick={() => docRef.current.click()}><i className="ti ti-upload"></i> Upload document</button></div></>}

            <h4 style={{ margin: '18px 0 6px' }}>Status history</h4>
            <div data-testid="status-history">
              {u.statusHistory.map((h) => (
                <div key={h.id} style={{ display: 'flex', gap: 10, padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                  <div style={{ width: 130, color: 'var(--text3)' }}>{dt(h.createdAt)}</div>
                  <div style={{ flex: 1 }}>{h.fromStatus ? <><StatusChip status={h.fromStatus} small /> → </> : null}<StatusChip status={h.toStatus} small />
                    <div className="text-muted">{h.changedByName || 'System'}{h.reason ? ` — ${h.reason}` : ''}</div></div>
                </div>
              ))}
            </div>

            <h4 style={{ margin: '18px 0 6px' }}>Price history</h4>
            {u.priceHistory.map((h) => (
              <div key={h.id} style={{ padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                <div className="text-muted">{dt(h.createdAt)} · {h.changedByName || 'System'}{h.reason ? ` — ${h.reason}` : ''}</div>
                <div>Base {h.oldPricePaise != null ? `${inr(h.oldPricePaise)} → ` : ''}{inr(h.newPricePaise)} · PLC {inr(h.newPlcPaise)} · Additional {inr(h.newAdditionalPaise)}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ═════════════════════════ Status change modal ═════════════════════════ */
function StatusModal({ unit, to, onClose, onDone }) {
  const toast = useToast();
  const [reason, setReason] = useState(''); const [name, setName] = useState(unit.activeHold?.customerName || ''); const [phone, setPhone] = useState(unit.activeHold?.customerPhone || '');
  const [token, setToken] = useState(''); const [expires, setExpires] = useState(''); const [busy, setBusy] = useState(false);
  const needReason = NEEDS_REASON(unit.status, to);
  const needParty = (to === 'RESERVED' || to === 'BOOKED') && !unit.activeHold;
  const showParty = to === 'RESERVED' || to === 'BOOKED';
  async function submit() {
    setBusy(true);
    try {
      const details = { expectedVersion: unit.version };
      if (reason.trim()) details.reason = reason.trim();
      if (showParty) {
        if (name.trim()) details.customerName = name.trim();
        if (phone.trim()) details.customerPhone = phone.trim();
        if (token !== '') details.tokenAmountPaise = rupeesToPaise(token);
        if (to === 'RESERVED' && expires) details.expiresAt = new Date(expires).toISOString();
      }
      await gql(SET_UNIT_STATUS, { id: unit.id, status: to, details });
      toast(`Unit ${unit.unitNo} → ${STATUS_META[to].label}`); onDone();
    } catch (e) { toast(e.message, 'danger'); } finally { setBusy(false); }
  }
  const invalid = (needReason && !reason.trim()) || (needParty && !name.trim());
  return (
    <Modal title={`Unit ${unit.unitNo}: ${STATUS_META[unit.status].label} → ${STATUS_META[to].label}`} onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" data-testid="confirm-status" disabled={busy || invalid} onClick={submit}>{busy ? 'Saving…' : 'Confirm'}</button></>}>
      {showParty && <>
        <Field label={`Customer name${needParty ? ' *' : ''}`}><input className="form-control" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Customer phone"><input className="form-control" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        <Field label="Token amount (₹)"><input className="form-control" type="number" min="0" value={token} onChange={(e) => setToken(e.target.value)} /></Field>
        {to === 'RESERVED' && <Field label="Reservation expires (optional)"><input className="form-control" type="datetime-local" value={expires} onChange={(e) => setExpires(e.target.value)} /></Field>}
      </>}
      <Field label={`Reason / note${needReason ? ' *' : ''}`}><textarea className="form-control" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={needReason ? 'Required for this change' : 'Optional'} /></Field>
      <p className="text-muted" style={{ fontSize: 12 }}>The change is validated and recorded by the server; if someone else changed this unit meanwhile you will be asked to reload.</p>
    </Modal>
  );
}

/* ═════════════════════════ Create / edit unit ═════════════════════════ */
function UnitFormModal({ unit, data, onClose, onSaved }) {
  const toast = useToast(); const { can } = useAuth();
  const edit = !!unit;
  const canPrice = can('inventory.price');
  const floors = (data?.towers || []).flatMap((t) => t.floors.map((fl) => ({ id: fl.id, label: `${t.name} · ${fl.wingName ? `${fl.wingName} · ` : ''}${fl.label || `Floor ${fl.floorNumber}`}` })));
  const [floorId, setFloorId] = useState(floors[0]?.id || '');
  const [x, setX] = useState({
    unitNo: unit?.unitNo || '', propertyType: unit?.propertyType || 'APARTMENT', configuration: unit?.configuration || '', facing: unit?.facing || '',
    carpet: unit?.carpetAreaSqft ?? '', builtUp: unit?.builtUpAreaSqft ?? '', superBuiltUp: unit?.superBuiltupSqft ?? '', parking: unit?.parkingCount ?? 0,
    base: paiseToRupees(unit?.pricePaise), plc: paiseToRupees(unit?.plcPaise ?? 0), additional: paiseToRupees(unit?.additionalChargesPaise ?? 0), description: unit?.description || '', priceReason: '',
  });
  const set = (k, v) => setX((o) => ({ ...o, [k]: v }));
  const [busy, setBusy] = useState(false);
  const priceChanged = edit && (rupeesToPaise(x.base) !== Number(unit.pricePaise) || rupeesToPaise(x.plc || 0) !== Number(unit.plcPaise) || rupeesToPaise(x.additional || 0) !== Number(unit.additionalChargesPaise));
  const total = (Number(x.base) || 0) + (Number(x.plc) || 0) + (Number(x.additional) || 0);

  async function save() {
    setBusy(true);
    try {
      const common = {
        unitNo: x.unitNo.trim(), propertyType: x.propertyType, configuration: x.configuration.trim() || null, facing: x.facing.trim() || null, description: x.description.trim() || null,
        carpetAreaSqft: num(x.carpet) ?? null, builtUpAreaSqft: num(x.builtUp) ?? null, superBuiltupSqft: num(x.superBuiltUp) ?? null, parkingCount: Number(x.parking) || 0,
      };
      if (edit) {
        const input = { ...common, expectedVersion: unit.version };
        if (priceChanged) Object.assign(input, { pricePaise: rupeesToPaise(x.base), plcPaise: rupeesToPaise(x.plc || 0), additionalChargesPaise: rupeesToPaise(x.additional || 0), priceChangeReason: x.priceReason });
        await gql(UPDATE_UNIT, { id: unit.id, input }); toast('Unit updated');
      } else {
        await gql(CREATE_UNIT, { floorId, input: { ...common, pricePaise: rupeesToPaise(x.base), plcPaise: rupeesToPaise(x.plc || 0), additionalChargesPaise: rupeesToPaise(x.additional || 0) } }); toast('Unit created');
      }
      onSaved();
    } catch (e) { toast(e.message, 'danger'); } finally { setBusy(false); }
  }
  const priceLocked = edit && !canPrice;
  return (
    <Modal wide title={edit ? `Edit unit ${unit.unitNo}` : 'Add unit'} onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy || !x.unitNo.trim() || x.base === '' || (!edit && !floorId) || (priceChanged && !x.priceReason.trim())} onClick={save}>{busy ? 'Saving…' : edit ? 'Save changes' : 'Create unit'}</button></>}>
      <div className="grid-2" style={{ gap: 12 }}>
        {!edit && <Field label="Floor *" full><select className="form-control" value={floorId} onChange={(e) => setFloorId(e.target.value)}>{floors.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}</select></Field>}
        <Field label="Unit number *"><input className="form-control" value={x.unitNo} onChange={(e) => set('unitNo', e.target.value)} placeholder="A-1204" /></Field>
        <Field label="Property type"><select className="form-control" value={x.propertyType} onChange={(e) => set('propertyType', e.target.value)}>{PROPERTY_TYPES.map((t) => <option key={t} value={t}>{pretty(t)}</option>)}</select></Field>
        <Field label="Configuration"><input className="form-control" value={x.configuration} onChange={(e) => set('configuration', e.target.value)} placeholder="2 BHK" /></Field>
        <Field label="Facing"><input className="form-control" value={x.facing} onChange={(e) => set('facing', e.target.value)} placeholder="East" /></Field>
        <Field label="Carpet area (sqft)"><input className="form-control" type="number" value={x.carpet} onChange={(e) => set('carpet', e.target.value)} /></Field>
        <Field label="Built-up area (sqft)"><input className="form-control" type="number" value={x.builtUp} onChange={(e) => set('builtUp', e.target.value)} /></Field>
        <Field label="Super built-up area (sqft)"><input className="form-control" type="number" value={x.superBuiltUp} onChange={(e) => set('superBuiltUp', e.target.value)} /></Field>
        <Field label="Parking"><input className="form-control" type="number" min="0" value={x.parking} onChange={(e) => set('parking', e.target.value)} /></Field>
        <Field label="Base price (₹) *"><input className="form-control" type="number" min="0" disabled={priceLocked} value={x.base} onChange={(e) => set('base', e.target.value)} /></Field>
        <Field label="PLC (₹)"><input className="form-control" type="number" min="0" disabled={priceLocked} value={x.plc} onChange={(e) => set('plc', e.target.value)} /></Field>
        <Field label="Additional charges (₹)"><input className="form-control" type="number" min="0" disabled={priceLocked} value={x.additional} onChange={(e) => set('additional', e.target.value)} /></Field>
        <Field label="Total price"><input className="form-control" disabled value={`₹${total.toLocaleString('en-IN')}`} /></Field>
        {priceLocked && <p className="text-muted" style={{ gridColumn: '1/-1', fontSize: 12 }}><i className="ti ti-lock"></i> Prices can only be changed by users with the “Change prices” permission.</p>}
        {priceChanged && <Field label="Reason for price change *" full><input className="form-control" value={x.priceReason} onChange={(e) => set('priceReason', e.target.value)} /></Field>}
        <Field label="Description" full><textarea className="form-control" rows={3} value={x.description} onChange={(e) => set('description', e.target.value)} /></Field>
      </div>
    </Modal>
  );
}

/* ═════════════════════════ Bulk create ═════════════════════════ */
function BulkModal({ data, onClose, onDone }) {
  const toast = useToast();
  const [towerId, setTowerId] = useState(data.towers[0]?.id || '');
  const tower = data.towers.find((t) => t.id === towerId);
  const [picked, setPicked] = useState({});
  const [x, setX] = useState({ per: 4, start: 1, fmt: '{F}{NN}', skip: true, configuration: '', propertyType: 'APARTMENT', carpet: '', builtUp: '', superBuiltUp: '', facing: '', base: '', plc: '', additional: '', parking: 0, description: '' });
  const set = (k, v) => setX((o) => ({ ...o, [k]: v }));
  const [busy, setBusy] = useState(false);
  const floorIds = (tower?.floors || []).filter((f) => picked[f.id]).map((f) => f.id);
  useEffect(() => { setPicked({}); }, [towerId]);
  async function go() {
    setBusy(true);
    try {
      const r = (await gql(BULK_CREATE_UNITS, { input: {
        floorIds, unitsPerFloor: Number(x.per), startNumber: Number(x.start), numberFormat: x.fmt, skipExisting: x.skip,
        template: { propertyType: x.propertyType, configuration: x.configuration.trim() || null, facing: x.facing.trim() || null, description: x.description.trim() || null,
          carpetAreaSqft: num(x.carpet) ?? null, builtUpAreaSqft: num(x.builtUp) ?? null, superBuiltupSqft: num(x.superBuiltUp) ?? null, parkingCount: Number(x.parking) || 0,
          pricePaise: rupeesToPaise(x.base), plcPaise: rupeesToPaise(x.plc || 0), additionalChargesPaise: rupeesToPaise(x.additional || 0) } } })).bulkCreateUnits;
      toast(`${r.created} unit(s) created${r.skipped ? `, ${r.skipped} skipped (already existed)` : ''}`); onDone();
    } catch (e) { toast(e.message, 'danger'); } finally { setBusy(false); }
  }
  return (
    <Modal wide title="Bulk create units" onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy || !floorIds.length || x.base === ''} onClick={go}>{busy ? 'Creating…' : `Create ${floorIds.length * (Number(x.per) || 0)} units`}</button></>}>
      <Field label="Tower"><select className="form-control" value={towerId} onChange={(e) => setTowerId(e.target.value)}>{data.towers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
      <div style={{ marginBottom: 12 }}>
        <div className="form-label">Floors * <button className="btn btn-ghost btn-sm" onClick={() => setPicked(Object.fromEntries((tower?.floors || []).map((f) => [f.id, true])))}>select all</button><button className="btn btn-ghost btn-sm" onClick={() => setPicked({})}>none</button></div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {(tower?.floors || []).map((f) => <label key={f.id} style={{ fontSize: 12, border: '1px solid var(--border)', borderRadius: 6, padding: '3px 8px', background: picked[f.id] ? 'var(--bg)' : '#fff' }}><input type="checkbox" checked={!!picked[f.id]} onChange={(e) => setPicked({ ...picked, [f.id]: e.target.checked })} /> {f.label || `F${f.floorNumber}`}{f.wingName ? ` · ${f.wingName}` : ''}</label>)}
          {tower && tower.floors.length === 0 && <span className="text-muted" style={{ fontSize: 12 }}>This tower has no floors — add floors in the Structure tab.</span>}
        </div>
      </div>
      <div className="grid-2" style={{ gap: 12 }}>
        <Field label="Units per floor"><input className="form-control" type="number" min="1" max="100" value={x.per} onChange={(e) => set('per', e.target.value)} /></Field>
        <Field label="First sequence number"><input className="form-control" type="number" min="0" value={x.start} onChange={(e) => set('start', e.target.value)} /></Field>
        <Field label="Unit number format"><input className="form-control" value={x.fmt} onChange={(e) => set('fmt', e.target.value)} /></Field>
        <div className="text-muted" style={{ fontSize: 12, alignSelf: 'center' }}>{'{F}'} floor · {'{FF}'} 2-digit floor · {'{NN}'} 2-digit sequence · {'{N}'} sequence · {'{T}'} tower code · {'{W}'} wing code</div>
        <Field label="Configuration"><input className="form-control" value={x.configuration} onChange={(e) => set('configuration', e.target.value)} placeholder="2 BHK" /></Field>
        <Field label="Property type"><select className="form-control" value={x.propertyType} onChange={(e) => set('propertyType', e.target.value)}>{PROPERTY_TYPES.map((t) => <option key={t} value={t}>{pretty(t)}</option>)}</select></Field>
        <Field label="Carpet (sqft)"><input className="form-control" type="number" value={x.carpet} onChange={(e) => set('carpet', e.target.value)} /></Field>
        <Field label="Built-up (sqft)"><input className="form-control" type="number" value={x.builtUp} onChange={(e) => set('builtUp', e.target.value)} /></Field>
        <Field label="Super built-up (sqft)"><input className="form-control" type="number" value={x.superBuiltUp} onChange={(e) => set('superBuiltUp', e.target.value)} /></Field>
        <Field label="Facing"><input className="form-control" value={x.facing} onChange={(e) => set('facing', e.target.value)} /></Field>
        <Field label="Base price (₹) *"><input className="form-control" type="number" min="0" value={x.base} onChange={(e) => set('base', e.target.value)} /></Field>
        <Field label="PLC (₹)"><input className="form-control" type="number" min="0" value={x.plc} onChange={(e) => set('plc', e.target.value)} /></Field>
        <Field label="Additional charges (₹)"><input className="form-control" type="number" min="0" value={x.additional} onChange={(e) => set('additional', e.target.value)} /></Field>
        <Field label="Parking"><input className="form-control" type="number" min="0" value={x.parking} onChange={(e) => set('parking', e.target.value)} /></Field>
      </div>
      <label style={{ fontSize: 13 }}><input type="checkbox" checked={x.skip} onChange={(e) => set('skip', e.target.checked)} /> Skip unit numbers that already exist (otherwise nothing is created if any clash)</label>
    </Modal>
  );
}

/* ═════════════════════════ Excel import ═════════════════════════ */
function ImportModal({ projectId, onClose, onDone }) {
  const toast = useToast();
  const [file, setFile] = useState(null); const [rep, setRep] = useState(null); const [busy, setBusy] = useState(false);
  async function run(dry) {
    setBusy(true);
    try { const r = await importInventoryFile(projectId, file, dry); setRep(r); if (!dry && r.created) { toast(`${r.created} unit(s) imported`); onDone(); } } catch (e) { toast(e.message, 'danger'); } finally { setBusy(false); }
  }
  return (
    <Modal wide title="Import units from Excel" onClose={onClose}
      footer={<><button className="btn btn-outline" onClick={onClose}>Close</button>
        <button className="btn btn-outline" disabled={!file || busy} onClick={() => run(true)}>Validate only</button>
        <button className="btn btn-primary" disabled={!file || busy || !rep || !rep.dryRun || rep.errorCount > 0 || rep.validRows === 0} onClick={() => run(false)}>Import {rep?.validRows || ''} units</button></>}>
      <p style={{ fontSize: 13 }}>Towers, wings and floors must already exist. Every imported unit is created as <b>Available</b>; the file cannot set status. Prices are in rupees.</p>
      <button className="btn btn-outline btn-sm" style={{ margin: '8px 0' }} onClick={() => downloadAuthFile('/inventory/template.xlsx', 'inventory-import-template.xlsx').catch((e) => toast(e.message, 'danger'))}><i className="ti ti-download"></i> Download template</button>
      <input type="file" accept=".xlsx" className="form-control" onChange={(e) => { setFile(e.target.files[0] || null); setRep(null); }} />
      {rep && (
        <div style={{ marginTop: 14 }} data-testid="import-report">
          <p style={{ fontSize: 13 }}><b>{rep.totalRows}</b> rows · <b style={{ color: 'var(--success)' }}>{rep.validRows} valid</b> · <b style={{ color: rep.errorCount ? 'var(--danger)' : undefined }}>{rep.errorCount} with errors</b>{rep.rolledBack ? ' — nothing was imported (all-or-nothing).' : rep.dryRun && !rep.errorCount ? ' — ready to import.' : ''}</p>
          {rep.errors.length > 0 && <div className="table-wrap" style={{ maxHeight: 220, overflowY: 'auto' }}><table className="data-table"><thead><tr><th>Row</th><th>Field</th><th>Problem</th></tr></thead><tbody>{rep.errors.map((e, i) => <tr key={i}><td>{e.row}</td><td>{e.field}</td><td>{e.message}</td></tr>)}</tbody></table></div>}
        </div>
      )}
    </Modal>
  );
}
