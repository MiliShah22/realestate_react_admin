import { AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { KPI, REVENUE_DATA, PIE_DATA, ACTIVITIES, PROPERTIES } from '../data/data.js';

const BADGE_MAP = { active:'badge-success', pending:'badge-warning', inactive:'badge-navy', flagged:'badge-danger', completed:'badge-success', new:'badge-rose' };

function KpiCard({ item }) {
  return (
    <div className="stat-card">
      <div className="stat-card-top">
        <div className={`stat-icon ${item.color}`}><i className={`ti ${item.icon}`}></i></div>
        <span className={`stat-trend ${item.up ? 'trend-up' : 'trend-dn'}`}>
          <i className={`ti ${item.up ? 'ti-trending-up' : 'ti-trending-down'}`}></i>{item.change}
        </span>
      </div>
      <div className="stat-num">{item.value}</div>
      <div className="stat-label">{item.label}</div>
      <div className="stat-bar">
        <div className="stat-bar-fill" style={{ width:`${item.bar}%`, background: item.up ? 'var(--success)' : 'var(--danger)' }}></div>
      </div>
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

const PIE_COLORS = ['#6B1A2A','#2D6A4F','#C9627A','#1B4F8A'];

export default function DashboardPage() {
  return (
    <div>
      <div className="page-header">
        <div><h1>Dashboard</h1><p>Welcome back! Here's what's happening with Estatiq today.</p></div>
        <div className="page-header-actions">
          <button className="btn btn-outline btn-sm"><i className="ti ti-calendar"></i> Nov 2024</button>
          <button className="btn btn-primary btn-sm"><i className="ti ti-download"></i> Export</button>
        </div>
      </div>

      {/* KPI */}
      <div className="grid-4 mb-20">{KPI.map(k => <KpiCard key={k.id} item={k} />)}</div>

      {/* Charts row 1 */}
      <div className="mb-20" style={{ display:'grid', gridTemplateColumns:'2fr 1fr', gap:20 }}>
        <div className="card">
          <div className="card-header">
            <span className="card-title">Revenue & Leads Overview</span>
            <div style={{ display:'flex', gap:6 }}>
              <button className="btn btn-outline btn-sm">Monthly</button>
              <button className="btn btn-primary btn-sm">Yearly</button>
            </div>
          </div>
          <div className="card-body" style={{ paddingTop:8 }}>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={REVENUE_DATA} margin={{ top:4, right:4, bottom:0, left:-20 }}>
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
                <Pie data={PIE_DATA} cx="50%" cy="50%" innerRadius={45} outerRadius={72} dataKey="value" paddingAngle={3}>
                  {PIE_DATA.map((_, i) => <Cell key={i} fill={PIE_COLORS[i]}/>)}
                </Pie>
                <Tooltip formatter={v => `${v}%`}/>
              </PieChart>
            </ResponsiveContainer>
            <div style={{ display:'flex', flexDirection:'column', gap:6, marginTop:8 }}>
              {PIE_DATA.map((d, i) => (
                <div key={d.name} style={{ display:'flex', alignItems:'center', gap:8, fontSize:12 }}>
                  <div style={{ width:10, height:10, borderRadius:2, background:PIE_COLORS[i], flexShrink:0 }}></div>
                  <span style={{ flex:1, color:'var(--text2)' }}>{d.name}</span>
                  <span style={{ fontWeight:700 }}>{d.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid-2 mb-20">
        <div className="card">
          <div className="card-header"><span className="card-title">Properties Listed per Month</span></div>
          <div className="card-body" style={{ paddingTop:8 }}>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={REVENUE_DATA} margin={{ top:4, right:4, bottom:0, left:-20 }}>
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
          <div className="card-header"><span className="card-title">Recent Activity</span><button className="btn btn-ghost btn-sm">View all</button></div>
          <div style={{ maxHeight:230, overflowY:'auto' }}>
            {ACTIVITIES.map(a => (
              <div key={a.id} style={{ display:'flex', gap:10, padding:'10px 16px', borderBottom:'1px solid var(--border)', alignItems:'flex-start' }}>
                <div className={`stat-icon ${a.color}`} style={{ width:32, height:32, fontSize:14, borderRadius:8, flexShrink:0 }}>
                  <i className={`ti ${a.icon}`}></i>
                </div>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:12, fontWeight:500, color:'var(--text1)', lineHeight:1.4 }}>{a.text}</div>
                  <div style={{ fontSize:11, color:'var(--text3)', marginTop:2 }}>{a.time}</div>
                </div>
                <span className={`badge ${BADGE_MAP[a.status]||'badge-navy'}`}>{a.status}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent properties */}
      <div className="card">
        <div className="card-header">
          <span className="card-title">Recent Properties</span>
          <a href="/properties" style={{ fontSize:13, color:'var(--rose)', fontWeight:600 }}>View all →</a>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead><tr><th>Property</th><th>City</th><th>Type</th><th>Price</th><th>Views</th><th>Leads</th><th>Status</th></tr></thead>
            <tbody>
              {PROPERTIES.slice(0,6).map(p => (
                <tr key={p.id}>
                  <td><span className="fw">{p.name}</span></td>
                  <td>{p.city}</td><td>{p.type}</td>
                  <td style={{ fontWeight:700 }}>{p.price}</td>
                  <td>{p.views.toLocaleString()}</td><td>{p.leads}</td>
                  <td><span className={`badge badge-${p.status==='active'?'success':p.status==='pending'?'warning':'navy'}`}>{p.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
