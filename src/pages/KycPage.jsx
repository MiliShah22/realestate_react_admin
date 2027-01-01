import { useState, useEffect, useCallback, useRef } from 'react';
import { gql, uploadKycFile, fetchFileBlob } from '../lib/api.js';
import { useToast } from '../context/AppContext.jsx';
import { Modal, Field, Spinner, fmtSize } from '../components/ProjectManagement.jsx';

const REC = `status legalName pan gstin reraNumber addressLine submittedAt reviewedAt rejectionReason missing documents{id docType originalName mimeType sizeBytes url}`;
const MY_KYC = `query{myKyc{tenantId companyName ${REC}}}`;
const SAVE = `mutation($i:KycSubmitInput!){saveKycDetails(input:$i){tenantId companyName ${REC}}}`;
const DEL = `mutation($id:ID!){deleteKycDocument(id:$id){tenantId companyName ${REC}}}`;
const SUBMIT = `mutation{submitKyc{tenantId companyName ${REC}}}`;
const QUEUE = `query($s:KycStatus){kycQueue(status:$s){tenantId companyName ${REC}}}`;
const REVIEW = `mutation($t:ID!,$a:Boolean!,$r:String){reviewKyc(tenantId:$t,approve:$a,reason:$r){tenantId status}}`;

const DOCS = [
  { type: 'PAN', label: 'PAN card', req: true }, { type: 'ADDRESS_PROOF', label: 'Address proof (office / registration)', req: true },
  { type: 'OWNER_ID', label: 'Owner ID proof (Aadhaar / passport / voter ID)', req: true },
  { type: 'GST', label: 'GST certificate', req: false }, { type: 'RERA', label: 'RERA certificate (if any)', req: false },
];
const BADGE = { NOT_SUBMITTED: ['badge-info', 'Not submitted'], SUBMITTED: ['badge-warning', 'Under review'], APPROVED: ['badge-success', 'Verified'], REJECTED: ['badge-danger', 'Rejected'] };
export const KycBadge = ({ status }) => { const [c, l] = BADGE[status] || BADGE.NOT_SUBMITTED; return <span className={`badge ${c}`}>{l}</span>; };

async function openDoc(d) {
  const w = window.open('', '_blank');   // opened synchronously so the browser doesn't treat it as a blocked pop-up
  try { const blob = await fetchFileBlob(d.url); const u = URL.createObjectURL(blob); if (w) w.location.href = u; else window.location.href = u; setTimeout(() => URL.revokeObjectURL(u), 120000); }
  catch (e) { if (w) w.close(); throw e; }
}
const PAN_RE = /^[A-Za-z]{5}[0-9]{4}[A-Za-z]$/; const GST_RE = /^[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z]Z[0-9A-Za-z]$/;

/** Organization owner: fill in details, upload documents, submit. */
export default function KycPage() {
  const toast = useToast();
  const [k, setK] = useState(null); const [f, setF] = useState(null); const [err, setErr] = useState({}); const [busy, setBusy] = useState('');
  const apply = (rec) => { setK(rec); setF({ legalName: rec.legalName || '', pan: rec.pan || '', gstin: rec.gstin || '', reraNumber: rec.reraNumber || '', addressLine: rec.addressLine || '' }); };
  const load = useCallback(async () => { try { apply((await gql(MY_KYC)).myKyc); } catch (e) { toast(e.message, 'danger'); } }, []);
  useEffect(() => { load(); }, [load]);
  if (!k || !f) return <Spinner />;
  const locked = k.status === 'SUBMITTED' || k.status === 'APPROVED';
  const set = (key, v) => setF((x) => ({ ...x, [key]: v }));

  function validate() {
    const e = {};
    if (f.legalName.trim().length < 2) e.legalName = 'Enter the registered legal name.';
    if (!PAN_RE.test(f.pan.trim())) e.pan = 'PAN must look like ABCDE1234F.';
    if (f.gstin.trim() && !GST_RE.test(f.gstin.trim())) e.gstin = 'GST number must be 15 characters (optional — leave blank if none).';
    if (f.addressLine.trim().length < 5) e.addressLine = 'Enter the registered office address.';
    setErr(e); return !Object.keys(e).length;
  }
  const run = async (name, fn, okMsg) => { setBusy(name); try { await fn(); okMsg && toast(okMsg); } catch (e) { toast(e.message, 'danger'); } finally { setBusy(''); } };
  const save = () => validate() && run('save', async () => apply((await gql(SAVE, { i: { legalName: f.legalName.trim(), pan: f.pan.trim(), gstin: f.gstin.trim() || null, reraNumber: f.reraNumber.trim() || null, addressLine: f.addressLine.trim() } })).saveKycDetails), 'Details saved');
  const submit = () => validate() && run('submit', async () => {
    apply((await gql(SAVE, { i: { legalName: f.legalName.trim(), pan: f.pan.trim(), gstin: f.gstin.trim() || null, reraNumber: f.reraNumber.trim() || null, addressLine: f.addressLine.trim() } })).saveKycDetails);
    apply((await gql(SUBMIT)).submitKyc);
  }, 'KYC submitted for verification');
  const upload = (type, file) => {
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!['pdf', 'jpg', 'jpeg', 'png', 'webp'].includes(ext)) return toast('Only PDF, JPG, PNG or WEBP files are allowed.', 'danger');
    if (file.size > 10 * 1024 * 1024) return toast(`${file.name} is ${(file.size / 1048576).toFixed(1)} MB — the limit is 10 MB.`, 'danger');
    if (file.size === 0) return toast('That file is empty.', 'danger');
    return run('up' + type, async () => { await uploadKycFile(type, file); await load(); }, 'Document uploaded');
  };

  return (
    <div style={{ maxWidth: 860 }}>
      <div className="page-header"><div><h1 className="page-title">KYC Verification</h1><p className="page-sub">Verify {k.companyName} so your listings and projects can go live.</p></div><KycBadge status={k.status} /></div>
      {k.status === 'APPROVED' && <div className="form-alert" style={{ background: '#e8f7ee', color: '#176b3a' }}>Your organization is verified. Listings approved by Super Admin will now go live.</div>}
      {k.status === 'SUBMITTED' && <div className="form-alert">Submitted — Super Admin is reviewing your documents. You'll be able to edit again if anything needs fixing.</div>}
      {k.status === 'REJECTED' && <div className="form-alert" style={{ background: '#fdecea', color: '#b3261e' }}><b>KYC was rejected:</b> {k.rejectionReason} — fix this and submit again.</div>}
      {k.status === 'NOT_SUBMITTED' && <div className="form-alert">Until KYC is approved you can add properties and projects, but they cannot be published.</div>}

      <div className="card" style={{ padding: 20, marginBottom: 16 }}>
        <h3 style={{ marginTop: 0 }}>Business details</h3>
        <div className="form-grid">
          <Field label="Registered legal name" required error={err.legalName}><input className="form-control" disabled={locked} value={f.legalName} onChange={(e) => set('legalName', e.target.value)} maxLength={200} /></Field>
          <Field label="PAN" required error={err.pan}><input className="form-control" disabled={locked} value={f.pan} onChange={(e) => set('pan', e.target.value.toUpperCase())} maxLength={10} placeholder="ABCDE1234F" /></Field>
          <Field label="GST number" error={err.gstin} hint="Optional"><input className="form-control" disabled={locked} value={f.gstin} onChange={(e) => set('gstin', e.target.value.toUpperCase())} maxLength={15} /></Field>
          <Field label="RERA number" hint="Optional"><input className="form-control" disabled={locked} value={f.reraNumber} onChange={(e) => set('reraNumber', e.target.value)} maxLength={60} /></Field>
          <Field label="Registered office address" required full error={err.addressLine}><textarea className="form-control" disabled={locked} rows={2} value={f.addressLine} onChange={(e) => set('addressLine', e.target.value)} maxLength={300} /></Field>
        </div>
      </div>

      <div className="card" style={{ padding: 20, marginBottom: 16 }}>
        <h3 style={{ marginTop: 0 }}>Documents <span style={{ fontWeight: 400, fontSize: 13, color: 'var(--text3)' }}>PDF, JPG, PNG or WEBP · max 10 MB</span></h3>
        {DOCS.map((d) => {
          const doc = k.documents.find((x) => x.docType === d.type);
          return (
            <div key={d.type} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderTop: '1px solid var(--border)', flexWrap: 'wrap' }}>
              <div style={{ flex: '1 1 260px' }}><b>{d.label}</b>{d.req ? <span style={{ color: '#e84040' }}> *</span> : <span style={{ color: 'var(--text3)' }}> (optional)</span>}
                {doc && <div style={{ fontSize: 12, color: 'var(--text3)' }}><i className="ti ti-paperclip"></i> {doc.originalName} · {fmtSize(doc.sizeBytes)}</div>}</div>
              {doc && <button className="btn btn-sm btn-outline" onClick={() => openDoc(doc).catch((e) => toast(e.message, 'danger'))}>View</button>}
              {!locked && <label className="btn btn-sm btn-outline" style={{ cursor: 'pointer', opacity: busy === 'up' + d.type ? 0.5 : 1 }}>
                {busy === 'up' + d.type ? 'Uploading…' : doc ? 'Replace' : 'Upload'}
                <input type="file" hidden accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => { upload(d.type, e.target.files[0]); e.target.value = ''; }} />
              </label>}
              {!locked && doc && !d.req && <button className="btn btn-sm btn-outline" onClick={() => run('del', async () => apply((await gql(DEL, { id: doc.id })).deleteKycDocument), 'Removed')}>Remove</button>}
            </div>
          );
        })}
      </div>

      {!locked && <div style={{ display: 'flex', gap: 10 }}>
        <button className="btn btn-outline" disabled={!!busy} onClick={save}>Save details</button>
        <button className="btn btn-primary" disabled={!!busy || k.missing.length > 0} title={k.missing.length ? 'Upload the required documents first' : ''} onClick={submit}>{busy === 'submit' ? 'Submitting…' : 'Submit for verification'}</button>
        {k.missing.length > 0 && <span style={{ alignSelf: 'center', fontSize: 12, color: 'var(--text3)' }}>Still needed: {k.missing.join(', ').replace(/_/g, ' ')}</span>}
      </div>}
    </div>
  );
}

/** Super Admin: review queue. */
export function KycReviewsPage() {
  const toast = useToast();
  const [status, setStatus] = useState('SUBMITTED'); const [rows, setRows] = useState(null); const [reject, setReject] = useState(null); const [reason, setReason] = useState(''); const reasonErr = useRef('');
  const load = useCallback(async () => { try { setRows((await gql(QUEUE, { s: status || null })).kycQueue); } catch (e) { toast(e.message, 'danger'); setRows([]); } }, [status]);
  useEffect(() => { setRows(null); load(); }, [load]);
  const review = async (t, a, r) => { try { await gql(REVIEW, { t, a, r }); toast(a ? 'KYC approved' : 'KYC rejected'); setReject(null); setReason(''); load(); } catch (e) { toast(e.message, 'danger'); } };
  return (
    <div>
      <div className="page-header"><div><h1 className="page-title">KYC Reviews</h1><p className="page-sub">Verify organizations before their listings and projects can go live.</p></div>
        <select className="form-control" style={{ width: 180 }} value={status} onChange={(e) => setStatus(e.target.value)}><option value="SUBMITTED">Awaiting review</option><option value="REJECTED">Rejected</option><option value="APPROVED">Approved</option><option value="NOT_SUBMITTED">Not submitted</option><option value="">All</option></select></div>
      {!rows ? <Spinner /> : !rows.length ? <div className="empty-state"><i className="ti ti-shield-check"></i><p>Nothing here.</p></div> : rows.map((k) => (
        <div key={k.tenantId} className="card" style={{ padding: 18, marginBottom: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <div><b style={{ fontSize: 16 }}>{k.companyName}</b> <KycBadge status={k.status} />
              <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 4 }}>{k.legalName || '—'} · PAN {k.pan || '—'}{k.gstin ? ` · GST ${k.gstin}` : ''}{k.reraNumber ? ` · RERA ${k.reraNumber}` : ''}</div>
              <div style={{ fontSize: 13, color: 'var(--text3)' }}>{k.addressLine || 'No address'}</div>
              {k.rejectionReason && <div style={{ fontSize: 12, color: '#b3261e', marginTop: 4 }}>Rejected: {k.rejectionReason}</div>}</div>
            {k.status === 'SUBMITTED' && <div style={{ display: 'flex', gap: 8, alignSelf: 'flex-start' }}><button className="btn btn-sm btn-primary" onClick={() => review(k.tenantId, true)}>Approve</button><button className="btn btn-sm btn-outline" onClick={() => { setReject(k); setReason(''); }}>Reject</button></div>}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
            {k.documents.map((d) => <button key={d.id} className="btn btn-sm btn-outline" onClick={() => openDoc(d).catch((e) => toast(e.message, 'danger'))}><i className="ti ti-file-text"></i> {d.docType.replace('_', ' ')}</button>)}
            {k.missing.length > 0 && <span style={{ fontSize: 12, color: 'var(--text3)', alignSelf: 'center' }}>Missing: {k.missing.join(', ').replace(/_/g, ' ')}</span>}
          </div>
        </div>
      ))}
      {reject && <Modal title={`Reject KYC — ${reject.companyName}`} onClose={() => setReject(null)} footer={<><button className="btn btn-outline" onClick={() => setReject(null)}>Cancel</button><button className="btn btn-primary" onClick={() => reason.trim().length < 5 ? (reasonErr.current = 'x', setReason(reason + ' ')) : review(reject.tenantId, false, reason.trim())}>Reject</button></>}>
        <Field label="Reason (shown to the organization)" required error={reasonErr.current && reason.trim().length < 5 ? 'Give a reason of at least 5 characters.' : ''}><textarea className="form-control" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></Field></Modal>}
    </div>
  );
}
