import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { gql } from '../lib/api.js';
import { DASHBOARD_STATS, RECENT_PROPERTIES, RECENT_LEADS, COMPANY_INVENTORY, INVENTORY_ACTIVITY } from '../lib/queries.js';
import { useToast, useAuth } from '../context/AppContext.jsx';
import { STATUS_META } from '../components/Inventory.jsx';
import { inr } from '../components/ProjectManagement.jsx';

const BADGE_MAP = { ACTIVE:'badge-success', PENDING_REVIEW:'badge-warning', DRAFT:'badge-navy', INACTIVE:'badge-navy', REJECTED:'badge-danger', SOLD:'badge-success', ARCHIVED:'badge-navy', NEW:'badge-rose', CONTACTED:'badge-warning', FOLLOW_UP:'badge-warning', CONVERTED:'badge-success', LOST:'badge-danger' };
const STATUS_KEYS = Object.keys(STATUS_META);

function Kpi({ label, value, icon, color, to }) {
  const body = (
    <div className="stat-card">
      <div className="stat-card-top"><div className={`stat-icon ${color}`}><i className={`ti ${icon}`}></i></div></div>
      <div className="stat-num">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
  return to ? <Link to={to} style={{ textDecoration:'none', color:'inherit' }}>{body}</Link> : body;
}

const Empty = ({ text }) => <div className="empty-state" style={{ padding: 24 }}><p>{text}</p></div>;

export default function OrgDashboardPage() {
  const toast = useToast();
  const { admin, can } = useAuth();
  const [d, setD] = useState({ stats: null, inv: null, activity: [], leads: [], props: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let off = false;
    (async () => {
      try {
        // Every query is tenant-scoped on the server; sections the role may not see are skipped.
        const opt = (ok, q, v, pick, fallback) => ok ? gql(q, v).then(pick).catch(() => fallback) : Promise.resolve(fallback);
        const [stats, inv, activity, leads, props] = await Promise.all([
          gql(DASHBOARD_STATS).then(r => r.dashboardStats),
          opt(can('inventory.view'), COMPANY_INVENTORY, undefined, r => r.companyInventory, null),
          opt(can('inventory.view'), INVENTORY_ACTIVITY, { limit: 8 }, r => r.inventoryActivity, []),
          opt(can('leads.view'), RECENT_LEADS, { pagination: { page: 1, pageSize: 6 } }, r => r.leads.items, []),
          opt(can('properties.view'), RECENT_PROPERTIES, { pagination: { page: 1, pageSize: 6 } }, r => r.properties.items, []),
        ]);
        if (!off) setD({ stats, inv, activity, leads, props });
      } catch (e) {
        if (!off) { setError(e.message || 'Failed to load dashboard.'); toast(e.message, 'danger'); }
      } finally { if (!off) setLoading(false); }
    })();
    return () => { off = true; };
  }, []);

  if (loading) return <div className="empty-state" style={{ padding: 60 }}><p>Loading dashboard…</p></div>;
  if (error) return <div className="empty-state" style={{ padding: 60 }}><i className="ti ti-alert-circle"></i><p>{error}</p></div>;

  const { stats, inv, activity, leads, props } = d;
  const count = (s) => inv?.summary.byStatus.find(x => x.status === s)?.count || 0;
  const soldValue = inv ? inv.byProject.reduce((a, p) => a + Number(p.soldValuePaise || 0), 0) : 0;
  const barData = inv ? inv.byProject.map(p => ({ ...p, name: p.name.length > 18 ? p.name.slice(0, 17) + '…' : p.name })) : [];
  const pieData = inv ? STATUS_KEYS.map(s => ({ key: s, name: STATUS_META[s].label, value: count(s) })).filter(x => x.value > 0) : [];

  return (
    <div>
      <div className="page-header">
        <div><h1>{admin?.tenant?.name || 'Dashboard'}</h1><p>Welcome back{admin?.name ? `, ${admin.name}` : ''}! Live figures for your organization only.</p></div>
      </div>

      <div className="grid-4 mb-20">
        {inv && <Kpi label="Projects" value={inv.projectCount} icon="ti-building-skyscraper" color="si-navy" to="/projects" />}
        {inv && <Kpi label="Total Units" value={inv.summary.total} icon="ti-layout-grid" color="si-blue" to="/inventory" />}
        {inv && <Kpi label="Available" value={count('AVAILABLE')} icon="ti-circle-check" color="si-green" to="/inventory" />}
        {inv && <Kpi label="Reserved / Booked" value={`${count('RESERVED')} / ${count('BOOKED')}`} icon="ti-bookmark" color="si-gold" to="/inventory" />}
        {inv && <Kpi label="Sold" value={count('SOLD')} icon="ti-trophy" color="si-red" to="/inventory" />}
        {inv && <Kpi label="Sold Value" value={inr(soldValue)} icon="ti-currency-rupee" color="si-gold" />}
        <Kpi label="My Properties" value={stats.totalProperties.toLocaleString()} icon="ti-building" color="si-sage" to="/properties" />
        <Kpi label="New Leads (30d)" value={stats.newLeads} icon="ti-user-star" color="si-navy" to="/leads" />
      </div>

      {inv && (
        <div className="mb-20" style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:20 }}>
          <div className="card">
            <div className="card-header"><span className="card-title">Units by status, per project</span><Link to="/inventory" style={{ fontSize:13, color:'var(--rose)', fontWeight:600 }}>Open inventory →</Link></div>
            <div className="card-body" style={{ paddingTop:8 }}>
              {barData.length === 0 ? <Empty text="No projects yet" /> : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={barData} margin={{ top:4, right:4, bottom:0, left:-20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0ecee" />
                    <XAxis dataKey="name" tick={{ fontSize:11 }} /><YAxis allowDecimals={false} tick={{ fontSize:11 }} />
                    <Tooltip /><Legend iconSize={10} wrapperStyle={{ fontSize:12 }} />
                    {STATUS_KEYS.map(s => <Bar key={s} dataKey={s.toLowerCase()} name={STATUS_META[s].label} stackId="u" fill={STATUS_META[s].color} />)}
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
          <div className="card">
            <div className="card-header"><span className="card-title">Inventory mix</span></div>
            <div className="card-body" style={{ paddingTop:8 }}>
              {pieData.length === 0 ? <Empty text="No units yet" /> : (
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2}>
                      {pieData.map(p => <Cell key={p.key} fill={STATUS_META[p.key].color} />)}
                    </Pie>
                    <Tooltip /><Legend iconSize={10} wrapperStyle={{ fontSize:12 }} />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="mb-20" style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
        {inv && (
          <div className="card">
            <div className="card-header"><span className="card-title">Recent unit activity</span></div>
            <div style={{ maxHeight:280, overflowY:'auto' }}>
              {activity.length === 0 && <Empty text="No status changes yet" />}
              {activity.map(a => (
                <div key={a.id} style={{ display:'flex', gap:10, padding:'10px 16px', borderBottom:'1px solid var(--border)', alignItems:'center' }}>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:12, fontWeight:600 }}>Unit {a.unitNo} · {a.projectName}</div>
                    <div style={{ fontSize:11, color:'var(--text3)', marginTop:2 }}>{a.changedByName || 'System'} · {new Date(a.createdAt).toLocaleString()}</div>
                  </div>
                  <span style={{ fontSize:11, fontWeight:600, color:'var(--text3)' }}>{STATUS_META[a.fromStatus]?.label}</span>
                  <i className="ti ti-arrow-right" style={{ fontSize:12 }}></i>
                  <span style={{ fontSize:11, fontWeight:700, padding:'2px 8px', borderRadius:10, background:STATUS_META[a.toStatus]?.color, color:STATUS_META[a.toStatus]?.text }}>{STATUS_META[a.toStatus]?.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="card">
          <div className="card-header"><span className="card-title">Recent Leads</span><Link to="/leads" style={{ fontSize:13, color:'var(--rose)', fontWeight:600 }}>View all →</Link></div>
          <div style={{ maxHeight:280, overflowY:'auto' }}>
            {leads.length === 0 && <Empty text="No leads yet" />}
            {leads.map(l => (
              <div key={l.id} style={{ display:'flex', gap:10, padding:'10px 16px', borderBottom:'1px solid var(--border)', alignItems:'center' }}>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:12, fontWeight:500 }}>{l.contactName} → {l.property?.title || 'Unknown property'}</div>
                  <div style={{ fontSize:11, color:'var(--text3)', marginTop:2 }}>{new Date(l.createdAt).toLocaleDateString()}</div>
                </div>
                <span className={`badge ${BADGE_MAP[l.status] || 'badge-navy'}`}>{l.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {can('properties.view') && (
        <div className="card">
          <div className="card-header"><span className="card-title">Recent Properties</span><Link to="/properties" style={{ fontSize:13, color:'var(--rose)', fontWeight:600 }}>View all →</Link></div>
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Property</th><th>City</th><th>Type</th><th>Price</th><th>Views</th><th>Leads</th><th>Status</th></tr></thead>
              <tbody>
                {props.length === 0 && <tr><td colSpan={7}><Empty text="No properties yet" /></td></tr>}
                {props.map(p => (
                  <tr key={p.id}>
                    <td><span className="fw">{p.title}</span></td><td>{p.city}</td><td>{p.propertyType}</td>
                    <td style={{ fontWeight:700 }}>{p.priceDisplay}</td><td>{p.viewCount.toLocaleString()}</td><td>{p.leadCount}</td>
                    <td><span className={`badge ${BADGE_MAP[p.status] || 'badge-navy'}`}>{p.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
