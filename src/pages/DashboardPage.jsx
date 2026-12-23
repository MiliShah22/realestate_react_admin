import { useState, useEffect } from 'react';
import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { gql } from '../lib/api.js';
import { PROJECTS_LIST, DASHBOARD_STATS, MONTHLY_METRICS, PROPERTY_TYPE_BREAKDOWN, RECENT_PROPERTIES, RECENT_LEADS } from '../lib/queries.js';
import { useToast, useAuth, PLATFORM_ROLES } from '../context/AppContext.jsx';
import OrgDashboardPage from './OrgDashboardPage.jsx';

const BADGE_MAP = { ACTIVE:'badge-success', PENDING_REVIEW:'badge-warning', DRAFT:'badge-navy', INACTIVE:'badge-navy', REJECTED:'badge-danger', SOLD:'badge-success', ARCHIVED:'badge-navy', NEW:'badge-rose', CONTACTED:'badge-warning', FOLLOW_UP:'badge-warning', CONVERTED:'badge-success', LOST:'badge-danger' };

const PROPERTY_TYPE_LABELS = { APARTMENT:'Apartments', VILLA:'Villas', PLOT:'Plots', COMMERCIAL:'Commercial', OFFICE:'Office', PG_ROOM:'PG/Co-living' };
const PIE_COLORS = ['#6B1A2A','#2D6A4F','#C9627A','#1B4F8A','#E8A838','#8BAF9A'];

function paiseToLakhs(paise) {
  return Math.round(((paise || 0) / 100) / 100000 * 10) / 10; // ₹ Lakhs, 1 decimal
}

function KpiCard({ item }) {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <div className={`stat-icon ${item.color}`}><i className={`ti ${item.icon}`}></i></div>
      </div>
      <div className="stat-num">{item.value}</div>
      <div className="stat-label">{item.label}</div>
    </div>
  );
}

const Tip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:'#fff', border:'1px solid var(--border)', borderRadius:8, padding:'10px 14px', boxShadow:'var(--shadow-md)' }}>
      <p style={{ fontWeight:700, fontSize:12, marginBottom:6 }}>{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{ fontSize:12, color:p.color }}>
          {p.name}: <strong>{p.name==='revenue' ? `₹${p.value}L` : p.value}</strong>
        </p>
      ))}
    </div>
  );
};

function PlatformDashboard() {
  const toast = useToast();
  const { admin, can } = useAuth();
  const isPlatform = PLATFORM_ROLES.includes(admin?.role);
  const [inv, setInv] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);
  const [monthly, setMonthly] = useState([]);
  const [pieData, setPieData] = useState([]);
  const [recentProperties, setRecentProperties] = useState([]);
  const [recentLeads, setRecentLeads] = useState([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [dash, months, breakdown, props, leads] = await Promise.all([
          gql(DASHBOARD_STATS),
          gql(MONTHLY_METRICS, { months: 12 }),
          gql(PROPERTY_TYPE_BREAKDOWN),
          gql(RECENT_PROPERTIES, { pagination: { page: 1, pageSize: 6 } }),
          gql(RECENT_LEADS, { pagination: { page: 1, pageSize: 6 } }),
        ]);
        if (cancelled) return;
        if (!isPlatform && admin?.tenant?.id && can('projects.view')) {
          try {
            const pr = (await gql(PROJECTS_LIST, { tenantId: admin.tenant.id, filter: {}, pagination: { page: 1, pageSize: 100 } })).projects;
            const sum = (k) => pr.items.reduce((a, p) => a + (p[k] || 0), 0);
            setInv({ projects: pr.pageInfo.totalCount, units: sum('unitCount'), available: sum('availableUnitCount'), sold: sum('soldUnitCount') });
          } catch { /* optional widget */ }
        }
        setStats(dash.dashboardStats);
        setMonthly(months.monthlyMetrics.map(m => ({
          month: m.month.split(' ')[0],
          revenue: paiseToLakhs(m.revenuePaise),
          leads: m.leads,
          properties: m.propertiesListed,
        })));
        setPieData(breakdown.propertyTypeBreakdown.map(b => ({
          name: PROPERTY_TYPE_LABELS[b.propertyType] || b.propertyType,
          value: b.percentage,
        })));
        setRecentProperties(props.properties.items);
        setRecentLeads(leads.leads.items);
      } catch (err) {
        if (!cancelled) { setError(err.message || 'Failed to load dashboard.'); toast(err.message, 'danger'); }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return <div className="empty-state" style={{ padding: 60 }}><i className="ti ti-loader-2" style={{ fontSize: 28, animation: 'spin 1s linear infinite' }}></i><p>Loading dashboard…</p><style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style></div>;
  }
  if (error) {
    return <div className="empty-state" style={{ padding: 60 }}><i className="ti ti-alert-circle"></i><p>{error}</p></div>;
  }

  const kpis = [
    { label:'Total Properties', value: stats.totalProperties.toLocaleString(), icon:'ti-building',       color:'si-blue' },
    { label:'Active Users',     value: stats.activeUsers.toLocaleString(),     icon:'ti-users',          color:'si-green' },
    { label:'Revenue (Month)',  value:`₹${paiseToLakhs(stats.monthlyRevenuePaise)}L`, icon:'ti-currency-rupee', color:'si-gold' },
    ...(isPlatform ? [
      { label:'Pending Reviews',  value: stats.pendingReviews,                 icon:'ti-clock',          color:'si-red' },
      { label:'Franchises',       value: stats.franchiseCount,                 icon:'ti-building-store', color:'si-navy' },
    ] : []),
    { label:'New Leads (30d)',  value: stats.newLeads,                         icon:'ti-user-star',      color:'si-sage' },
    ...(inv ? [
      { label:'Projects',         value: inv.projects,                         icon:'ti-building-skyscraper', color:'si-navy' },
      { label:'Units Available',  value: `${inv.available} / ${inv.units}`,    icon:'ti-layout-grid',    color:'si-green' },
      { label:'Units Sold',       value: inv.sold,                             icon:'ti-circle-check',   color:'si-red' },
    ] : []),
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1>Dashboard</h1><p>{isPlatform ? "Welcome back! Here's what's happening with Estatiq today." : `Welcome back${admin?.name ? `, ${admin.name}` : ''}! Here's what's happening at ${admin?.tenant?.name || 'your organization'}.`}</p></div>
      </div>

      <div className="grid-4 mb-20">{kpis.map(k => <KpiCard key={k.label} item={k} />)}</div>

      <div className="mb-20" style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:20 }}>
        <div className="card">
          <div className="card-header"><span className="card-title">Revenue & Leads Overview (12 months)</span></div>
          <div className="card-body" style={{ paddingTop:8 }}>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={monthly} margin={{ top:4, right:4, bottom:0, left:-20 }}>
                <defs>
                  <linearGradient id="gR" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="gG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0ecee"/>
                <XAxis dataKey="month" tick={{ fontSize:11 }}/>
                <YAxis tick={{ fontSize:11 }}/>
                <Tooltip content={<Tip/>}/>
                <Legend iconSize={10} wrapperStyle={{ fontSize:12 }}/>
                <Area type="monotone" dataKey="revenue" stroke="var(--primary)" fill="url(#gR)" strokeWidth={2}/>
                <Area type="monotone" dataKey="leads"   stroke="var(--accent)"  fill="url(#gG)" strokeWidth={2}/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><span className="card-title">Property Types</span></div>
          <div className="card-body" style={{ paddingTop:8 }}>
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={72} dataKey="value" paddingAngle={3}>
                  {pieData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]}/>)}
                </Pie>
                <Tooltip formatter={v => `${v}%`}/>
              </PieChart>
            </ResponsiveContainer>
            <div style={{ display:'flex', flexDirection:'column', gap:6, marginTop:8 }}>
              {pieData.map((d, i) => (
                <div key={d.name} style={{ display:'flex', alignItems:'center', gap:8, fontSize:12 }}>
                  <div style={{ width:10, height:10, borderRadius:2, background:PIE_COLORS[i % PIE_COLORS.length], flexShrink:0 }}></div>
                  <span style={{ flex:1, color:'var(--text2)' }}>{d.name}</span>
                  <span style={{ fontWeight:700 }}>{d.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2 mb-20">
        <div className="card">
          <div className="card-header"><span className="card-title">Properties Listed per Month</span></div>
          <div className="card-body" style={{ paddingTop:8 }}>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={monthly} margin={{ top:4, right:4, bottom:0, left:-20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0ecee"/>
                <XAxis dataKey="month" tick={{ fontSize:11 }}/>
                <YAxis tick={{ fontSize:11 }}/>
                <Tooltip/>
                <Bar dataKey="properties" fill="var(--primary)" radius={[4,4,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card">
          <div className="card-header"><span className="card-title">Recent Leads</span><a href="/leads" style={{ fontSize:13, color:'var(--rose)', fontWeight:600 }}>View all →</a></div>
          <div style={{ maxHeight:230, overflowY:'auto' }}>
            {recentLeads.length === 0 && <div className="empty-state" style={{ padding: 24 }}><p>No leads yet</p></div>}
            {recentLeads.map(l => (
              <div key={l.id} style={{ display:'flex', gap:10, padding:'10px 16px', borderBottom:'1px solid var(--border)', alignItems:'flex-start' }}>
                <div className="stat-icon si-gold" style={{ width:32, height:32, fontSize:14, borderRadius:8, flexShrink:0 }}>
                  <i className="ti ti-user-star"></i>
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:12, fontWeight:500, color:'var(--text1)', lineHeight:1.4 }}>{l.contactName} → {l.property?.title || 'Unknown property'}</div>
                  <div style={{ fontSize:11, color:'var(--text3)', marginTop:2 }}>{new Date(l.createdAt).toLocaleDateString()}</div>
                </div>
                <span className={`badge ${BADGE_MAP[l.status]||'badge-navy'}`}>{l.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Recent Properties</span>
          <a href="/properties" style={{ fontSize:13, color:'var(--rose)', fontWeight:600 }}>View all →</a>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Property</th><th>City</th><th>Type</th><th>Price</th><th>Views</th><th>Leads</th><th>Status</th></tr></thead>
            <tbody>
              {recentProperties.length === 0 && <tr><td colSpan={7}><div className="empty-state"><p>No properties yet</p></div></td></tr>}
              {recentProperties.map(p => (
                <tr key={p.id}>
                  <td><span className="fw">{p.title}</span></td>
                  <td>{p.city}</td><td>{p.propertyType}</td>
                  <td style={{ fontWeight:700 }}>{p.priceDisplay}</td>
                  <td>{p.viewCount.toLocaleString()}</td><td>{p.leadCount}</td>
                  <td><span className={`badge ${BADGE_MAP[p.status]||'badge-navy'}`}>{p.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { admin } = useAuth();
  return PLATFORM_ROLES.includes(admin?.role) ? <PlatformDashboard /> : <OrgDashboardPage />;
}
