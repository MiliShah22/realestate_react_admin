import { useState, useRef } from 'react';
import { Modal, Section, F } from './ProjectManagement.jsx';
import { BuilderSelect, BrokerageFields, emptyBrokerage, validateBrokerage, brokerageToInput } from './PropertyExtras.jsx';

export const LISTING_TYPES = [['SALE', 'For Sale'], ['RENT', 'For Rent'], ['PG', 'PG / Co-living']];
export const PROPERTY_TYPES = [['APARTMENT', 'Apartment'], ['VILLA', 'Villa'], ['PLOT', 'Plot'], ['COMMERCIAL', 'Commercial'], ['OFFICE', 'Office'], ['PG_ROOM', 'PG Room']];
const POSSESSION = ['Ready to Move', 'Under Construction', 'New Launch'];
const CITY_HINTS = ['Bengaluru', 'Mumbai', 'Gurugram', 'Pune', 'Hyderabad', 'Delhi', 'Chennai', 'Ahmedabad'];
const NO_BHK = ['PLOT', 'COMMERCIAL', 'OFFICE'];

/** Indian-style short form so "5000000" is read back as ₹50.00 Lakh. */
export function rupeesShort(n) {
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (n >= 1e5) return `₹${(n / 1e5).toFixed(2)} Lakh`;
  return `₹${n.toLocaleString('en-IN')}`;
}

export const RERA_RE = /^[A-Za-z0-9/\-. ]{4,60}$/;

export function validateProperty(f) {
  const e = {};
  if (f.reraNumber.trim() && !RERA_RE.test(f.reraNumber.trim())) e.reraNumber = '4–60 characters: letters, digits, / - . and spaces.';
  const t = f.title.trim();
  if (!t) e.title = 'Title is required.'; else if (t.length < 3) e.title = 'Use at least 3 characters.'; else if (t.length > 200) e.title = 'Max 200 characters.';
  const price = f.price === '' ? NaN : Number(f.price);
  if (f.price === '') e.price = 'Price is required.'; else if (!Number.isFinite(price) || price < 1) e.price = 'Enter a price of at least ₹1.'; else if (price > 1e11) e.price = 'That price looks too large.';
  else if (!Number.isInteger(price)) e.price = 'Enter whole rupees.';
  if (f.maintenance !== '' && (!Number.isFinite(Number(f.maintenance)) || Number(f.maintenance) < 0)) e.maintenance = 'Must be 0 or more.';
  const carpet = f.carpetAreaSqft === '' ? null : Number(f.carpetAreaSqft); const built = f.builtupAreaSqft === '' ? null : Number(f.builtupAreaSqft);
  if (carpet !== null && (!Number.isFinite(carpet) || carpet <= 0)) e.carpetAreaSqft = 'Must be greater than 0.';
  if (built !== null && (!Number.isFinite(built) || built <= 0)) e.builtupAreaSqft = 'Must be greater than 0.';
  if (!e.carpetAreaSqft && !e.builtupAreaSqft && carpet && built && carpet > built) e.carpetAreaSqft = 'Cannot exceed the built-up area.';
  if (!f.city.trim()) e.city = 'City is required.';
  if (f.pincode.trim() && !/^\d{6}$/.test(f.pincode.trim())) e.pincode = 'Pincode must be 6 digits.';
  const lat = f.latitude === '' ? null : Number(f.latitude); const lng = f.longitude === '' ? null : Number(f.longitude);
  if (lat !== null && (!Number.isFinite(lat) || lat < -90 || lat > 90)) e.latitude = 'Between -90 and 90.';
  if (lng !== null && (!Number.isFinite(lng) || lng < -180 || lng > 180)) e.longitude = 'Between -180 and 180.';
  if (!e.latitude && !e.longitude && (lat === null) !== (lng === null)) e[lat === null ? 'latitude' : 'longitude'] = 'Enter both, or neither.';
  if (f.bhk.length > 20) e.bhk = 'Max 20 characters.';
  if (f.description.length > 5000) e.description = 'Max 5000 characters.';
  const am = f.amenities.split('\n').map((x) => x.trim()).filter(Boolean);
  if (am.some((a) => a.length > 80)) e.amenities = 'Each amenity must be at most 80 characters.'; else if (am.length > 60) e.amenities = 'At most 60 amenities.';
  return e;
}

export function PropertyFormModal({ onClose, onSave, companies, ownOrgName }) {
  const [tenantId, setTenantId] = useState('');
  const [f, setF] = useState({ title: '', listingType: 'SALE', propertyType: 'APARTMENT', bhk: '', price: '', maintenance: '', carpetAreaSqft: '', builtupAreaSqft: '',
    possessionStatus: '', possessionDate: '', builderName: '', reraNumber: '', addressLine: '', locality: '', city: '', state: '', pincode: '', latitude: '', longitude: '', amenities: '', description: '' });
  const [brokerage, setBrokerage] = useState(emptyBrokerage());
  const [touched, setTouched] = useState({}); const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false); const [serverErr, setServerErr] = useState('');
  const bodyRef = useRef(null);
  const errors = validateProperty(f);
  const brokerageErr = validateBrokerage(brokerage); if (brokerageErr) errors.brokerage = brokerageErr;
  if (companies && !tenantId) errors.tenantId = 'Choose the company this property belongs to.';
  const show = (k) => ((submitted || touched[k]) ? errors[k] : undefined);
  const set = (k, v) => { setServerErr(''); setF((x) => ({ ...x, [k]: v })); };
  const ctl = (k, props = {}) => <input className={`form-control${show(k) ? ' invalid' : ''}`} value={f[k]} onChange={(e) => set(k, e.target.value)} onBlur={() => setTouched((t) => ({ ...t, [k]: true }))} {...props} />;
  const sel = (k, opts) => <select className="form-control" value={f[k]} onChange={(e) => set(k, e.target.value)}>{opts}</select>;
  const rentLike = f.listingType !== 'SALE';

  async function submit() {
    setSubmitted(true);
    if (Object.keys(errors).length) { requestAnimationFrame(() => bodyRef.current?.querySelector('.form-control.invalid')?.focus()); return; }
    const n = (v) => (v === '' ? null : Number(v)); const s = (v) => (v.trim() === '' ? null : v.trim());
    const input = {
      title: f.title.trim(), listingType: f.listingType, propertyType: f.propertyType,
      bhk: NO_BHK.includes(f.propertyType) ? null : s(f.bhk), pricePaise: Math.round(Number(f.price) * 100),
      maintenancePaise: f.maintenance === '' ? null : Math.round(Number(f.maintenance) * 100),
      carpetAreaSqft: n(f.carpetAreaSqft), builtupAreaSqft: n(f.builtupAreaSqft),
      possessionStatus: s(f.possessionStatus), possessionDate: f.possessionDate ? new Date(f.possessionDate).toISOString() : null,
      builderName: s(f.builderName), reraNumber: s(f.reraNumber), addressLine: s(f.addressLine), locality: s(f.locality), city: f.city.trim(), state: s(f.state), pincode: s(f.pincode),
      latitude: n(f.latitude), longitude: n(f.longitude), description: s(f.description),
      amenities: f.amenities.split('\n').map((x) => x.trim()).filter(Boolean),
      brokerage: brokerageToInput(brokerage),
    };
    setSaving(true); setServerErr('');
    try { await onSave(input, tenantId); }
    catch (err) { setServerErr(err.message || 'Could not save the property.'); bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' }); }
    finally { setSaving(false); }
  }
  const errCount = submitted ? Object.keys(errors).length : 0;
  return (
    <Modal wide title="Add Property" onClose={saving ? () => {} : onClose} bodyRef={bodyRef} footer={<>
      {errCount > 0 && <span className="form-footer-note">{errCount} field{errCount > 1 ? 's' : ''} need attention</span>}
      <span className="form-footer-note" style={{ color: 'var(--text3)', fontWeight: 500, display: errCount ? 'none' : 'inline' }}>Goes to Super Admin for approval before it appears on the website.</span>
      <button className="btn btn-outline" disabled={saving} onClick={onClose}>Cancel</button>
      <button className="btn btn-primary" disabled={saving} onClick={submit}>{saving ? 'Saving…' : 'Save Property'}</button>
    </>}>
      {serverErr && <div className="form-alert"><i className="ti ti-alert-circle"></i><span>{serverErr}</span></div>}
      <Section icon="ti-home" title="Listing">
        {companies && <F s={show} k="tenantId" label="Company" req full><select className={`form-control${show('tenantId') ? ' invalid' : ''}`} value={tenantId} onChange={(e) => { setServerErr(''); setTenantId(e.target.value); }} onBlur={() => setTouched((t) => ({ ...t, tenantId: true }))}><option value="" disabled>Select a company…</option>{companies.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></F>}
        <F s={show} k="title" label="Title" req full>{ctl('title', { placeholder: '3 BHK apartment in Whitefield', maxLength: 200, autoFocus: true })}</F>
        <F s={show} k="listingType" label="Listing For">{sel('listingType', LISTING_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>))}</F>
        <F s={show} k="propertyType" label="Property Type">{sel('propertyType', PROPERTY_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>))}</F>
        {!NO_BHK.includes(f.propertyType) && <F s={show} k="bhk" label="Configuration">{ctl('bhk', { placeholder: '3 BHK', maxLength: 20 })}</F>}
        <F s={show} k="builderName" label="Builder / Owner"><BuilderSelect value={f.builderName} onChange={(v) => set('builderName', v)} names={companies ? companies.filter((c) => ['ACTIVE', 'TRIAL'].includes(c.status)).map((c) => c.name) : [ownOrgName]} /></F>
        <F s={show} k="reraNumber" label="RERA Number" hint="Optional — RERA registration number of the project">{ctl('reraNumber', { placeholder: 'e.g. PRM/KA/RERA/1251/309/PR/171014/001234', maxLength: 60 })}</F>
        <F s={show} k="description" label="Description" full hint={`${f.description.length}/5000`}><textarea className={`form-control${show('description') ? ' invalid' : ''}`} rows={3} value={f.description} onChange={(e) => set('description', e.target.value)} /></F>
      </Section>
      <Section icon="ti-currency-rupee" title="Price & area">
        <F s={show} k="price" label={rentLike ? 'Rent (₹ / month)' : 'Price (₹)'} req hint={rupeesShort(Number(f.price)) || 'Enter the amount in rupees'}>{ctl('price', { type: 'number', min: 1, step: 1, placeholder: '5000000' })}</F>
        <F s={show} k="maintenance" label="Maintenance (₹ / month)">{ctl('maintenance', { type: 'number', min: 0, step: 1 })}</F>
        <F s={show} k="carpetAreaSqft" label="Carpet Area (sq ft)">{ctl('carpetAreaSqft', { type: 'number', min: 0, step: 'any' })}</F>
        <F s={show} k="builtupAreaSqft" label="Built-up Area (sq ft)">{ctl('builtupAreaSqft', { type: 'number', min: 0, step: 'any' })}</F>
        <F s={show} k="possessionStatus" label="Possession"><select className="form-control" value={f.possessionStatus} onChange={(e) => set('possessionStatus', e.target.value)}><option value="">Not specified</option>{POSSESSION.map((p) => <option key={p}>{p}</option>)}</select></F>
        <F s={show} k="possessionDate" label="Possession Date">{ctl('possessionDate', { type: 'date' })}</F>
        <BrokerageFields value={brokerage} onChange={setBrokerage} error={(submitted || brokerage.value !== '') ? errors.brokerage : ''} price={Number(f.price) * 100 || 0} />
      </Section>
      <Section icon="ti-map-pin" title="Location">
        <F s={show} k="addressLine" label="Address" full>{ctl('addressLine', { maxLength: 300 })}</F>
        <F s={show} k="locality" label="Locality">{ctl('locality', { maxLength: 150 })}</F>
        <F s={show} k="city" label="City" req>{ctl('city', { list: 'prop-cities', placeholder: 'Choose or type a city', maxLength: 100 })}<datalist id="prop-cities">{CITY_HINTS.map((c) => <option key={c} value={c} />)}</datalist></F>
        <F s={show} k="state" label="State">{ctl('state', { maxLength: 100 })}</F>
        <F s={show} k="pincode" label="Pincode">{ctl('pincode', { inputMode: 'numeric', maxLength: 6 })}</F>
        <F s={show} k="latitude" label="Latitude">{ctl('latitude', { type: 'number', step: 'any' })}</F>
        <F s={show} k="longitude" label="Longitude">{ctl('longitude', { type: 'number', step: 'any' })}</F>
      </Section>
      <Section icon="ti-list-details" title="Amenities">
        <F s={show} k="amenities" label="Amenities" full hint="One per line"><textarea className={`form-control${show('amenities') ? ' invalid' : ''}`} rows={4} value={f.amenities} onChange={(e) => set('amenities', e.target.value)} placeholder={'Lift\nPower backup\nCovered parking'} /></F>
      </Section>
    </Modal>
  );
}
