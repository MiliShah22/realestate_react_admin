import { useState, useEffect } from 'react';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { gql } from '../lib/api.js';
import { MONTHLY_METRICS, CITY_METRICS, REVENUE_BREAKDOWN, PROPERTY_TYPE_BREAKDOWN } from '../lib/queries.js';
import { useToast } from '../context/AppContext.jsx';

const CustomTip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{background:'#fff',border:'1px solid var(--border)',borderRadius:8,padding:'10px 14px',boxShadow:'var(--shadow-md)',fontSize:12}}>
      <p style={{fontWeight:700,marginBottom:6}}>{label}</p>
      {payload.map(p => (
        <p key={p.name} style={{color:p.color,marginBottom:2}}>
          {p.name}: <strong>{p.name==='revenue'?`₹${p.value}L`:p.value}</strong>
        </p>
      ))}
    </div>
  );
};

function paiseToLakhs(paise) {
  return Math.round(((paise || 0) / 100) / 100000 * 10) / 10;
}
function paiseToInr(paise) {
  const rupees = (paise || 0) / 100;
  if (rupees >= 10000000) return `₹${(rupees / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  if (rupees >= 100000) return `₹${(rupees / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  return `₹${rupees.toLocaleString('en-IN')}`;
}

const PROPERTY_TYPE_LABELS = { APARTMENT:'Apartments', VILLA:'Villas', PLOT:'Plots', COMMERCIAL:'Commercial', OFFICE:'Office', PG_ROOM:'PG/Co-living' };
const PIE_COLORS = ['#6B1A2A','#2D6A4F','#C9627A','#1B4F8A','#E8A838','#8BAF9A'];

export default function ReportsPage() {
  const toast = useToast();
  const [months, setMonths] = useState(12);
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [monthly, setMonthly] = useState([]);
  const [cities, setCities] = useState([]);
  const [revenue, setRevenue] = useState(null);
  const [pieData, setPieData] = useState([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [m, c, r, p] = await Promise.all([
          gql(MONTHLY_METRICS, { months }),
          gql(CITY_METRICS),
          gql(REVENUE_BREAKDOWN).catch(() => null),   // platform-only: organizations don't get platform revenue
          gql(PROPERTY_TYPE_BREAKDOWN),
        ]);
        if (cancelled) return;
        setMonthly(m.monthlyMetrics.map(x => ({ month: x.month.split(' ')[0], revenue: paiseToLakhs(x.revenuePaise), leads: x.leads, properties: x.propertiesListed })));
        setCities(c.cityMetrics.map(x => ({ city: x.city, listings: x.listings, leads: x.leads, revenue: paiseToLakhs(x.revenuePaise) })));
        setRevenue(r ? r.revenueBreakdown : null);
        setPieData(p.propertyTypeBreakdown.map(x => ({ name: PROPERTY_TYPE_LABELS[x.propertyType] || x.propertyType, value: x.percentage })));
      } catch (err) {
        toast(err.message, 'danger');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [months]);

  const CONV_DATA = monthly.map(d => ({ month: d.month, newUsers: d.leads })); // convRate needs a "sales" metric we don't track separately yet

  if (loading) return <div className="empty-state" style={{ padding: 60 }}><i className="ti ti-loader-2" style={{ fontSize: 28, animation: 'spin 1s linear infinite' }}></i><p>Loading reports…</p></div>;

  return (
    <div>
      <div className="page-header">
        <div><h1>Reports & Analytics</h1><p>Business performance insights, platform-wide</p></div>
        <div className="page-header-actions">
          <div style={{display:'flex',gap:4,background:'var(--bg)',border:'1px solid var(--border)',borderRadius:'var(--radius-sm)',padding:3}}>
            {[{l:'6mo',v:6},{l:'12mo',v:12},{l:'24mo',v:24}].map(p => (
              <button key={p.v} className={`btn btn-sm ${months===p.v?'btn-primary':'btn-ghost'}`} onClick={()=>setMonths(p.v)}>{p.l}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid-4 mb-20">
        {[
          ...(revenue ? [
            {label:'Total Revenue (period)',  val: paiseToInr(revenue.totalRevenuePaise), icon:'ti-currency-rupee', color:'si-primary'},
            {label:'Subscription Revenue',     val: paiseToInr(revenue.subscriptionRevenuePaise), icon:'ti-credit-card', color:'si-blue'},
            {label:'Commission Revenue',       val: paiseToInr(revenue.commissionRevenuePaise), icon:'ti-percentage', color:'si-green'},
          ] : [
            {label:'Listings (top cities)',   val: cities.reduce((s,c)=>s+c.listings,0).toLocaleString(), icon:'ti-building', color:'si-primary'},
          ]),
          {label:'Leads (period)',           val: monthly.reduce((s,m)=>s+m.leads,0).toLocaleString(), icon:'ti-user-star', color:'si-gold'},
        ].map(s => (
          <div className="stat-card" key={s.label}>
            <div className="stat-card-top"><div className={`stat-icon ${s.color}`}><i className={`ti ${s.icon}`}></i></div></div>
            <div className="stat-num">{s.val}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="tab-bar">
        {['overview','revenue','leads','cities'].map(t => (
          <button key={t} className={`tab-item ${tab===t?'active':''}`} onClick={()=>setTab(t)}>
            {t.charAt(0).toUpperCase()+t.slice(1)}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <>
          <div className="grid-2 mb-20" style={{gridTemplateColumns:'2fr 1fr'}}>
            <div className="card">
              <div className="card-header"><span className="card-title">Revenue vs Leads</span></div>
              <div className="card-body" style={{paddingTop:8}}>
                <ResponsiveContainer width="100%" height={230}>
                  <AreaChart data={monthly} margin={{top:4,right:4,bottom:0,left:-18}}>
                    <defs>
                      <linearGradient id="gR" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="var(--primary)" stopOpacity={0.25}/><stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/></linearGradient>
                      <linearGradient id="gL" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="var(--accent)" stopOpacity={0.25}/><stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/></linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f8"/>
                    <XAxis dataKey="month" tick={{fontSize:11}}/>
                    <YAxis tick={{fontSize:11}}/>
                    <Tooltip content={<CustomTip/>}/>
                    <Legend iconSize={10} wrapperStyle={{fontSize:12}}/>
                    <Area type="monotone" dataKey="revenue" stroke="var(--primary)" fill="url(#gR)" strokeWidth={2}/>
                    <Area type="monotone" dataKey="leads"   stroke="var(--accent)"  fill="url(#gL)" strokeWidth={2}/>
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><span className="card-title">Property Mix</span></div>
              <div className="card-body" style={{paddingTop:8}}>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={42} outerRadius={68} dataKey="value" paddingAngle={3}>
                      {pieData.map((e,i)=><Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]}/>)}
                    </Pie>
                    <Tooltip formatter={v=>`${v}%`}/>
                  </PieChart>
                </ResponsiveContainer>
                <div style={{display:'flex',flexDirection:'column',gap:5,marginTop:8}}>
                  {pieData.map((d,i)=>(
                    <div key={d.name} style={{display:'flex',alignItems:'center',gap:8,fontSize:12}}>
                      <div style={{width:10,height:10,borderRadius:2,background:PIE_COLORS[i % PIE_COLORS.length],flexShrink:0}}></div>
                      <span style={{flex:1,color:'var(--text2)'}}>{d.name}</span>
                      <span style={{fontWeight:700}}>{d.value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header"><span className="card-title">Monthly Performance Summary</span></div>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Month</th><th>Revenue</th><th>Properties Listed</th><th>Leads</th></tr></thead>
                <tbody>
                  {monthly.map(r=>(
                    <tr key={r.month}>
                      <td className="fw">{r.month}</td>
                      <td style={{fontWeight:700,color:'var(--primary)'}}>₹{r.revenue}L</td>
                      <td>{r.properties}</td>
                      <td>{r.leads}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'revenue' && (
        <div className="card">
          <div className="card-header"><span className="card-title">Monthly Revenue (₹ Lakhs)</span></div>
          <div className="card-body" style={{paddingTop:8}}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={monthly} margin={{top:4,right:4,bottom:0,left:-18}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f8"/>
                <XAxis dataKey="month" tick={{fontSize:11}}/>
                <YAxis tick={{fontSize:11}}/>
                <Tooltip content={<CustomTip/>}/>
                <Bar dataKey="revenue" fill="var(--primary)" radius={[5,5,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {tab === 'leads' && (
        <div className="card">
          <div className="card-header"><span className="card-title">Lead Volume</span></div>
          <div className="card-body" style={{paddingTop:8}}>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={CONV_DATA} margin={{top:4,right:4,bottom:0,left:-18}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f8"/>
                <XAxis dataKey="month" tick={{fontSize:11}}/>
                <YAxis tick={{fontSize:11}}/>
                <Tooltip/>
                <Legend iconSize={10} wrapperStyle={{fontSize:12}}/>
                <Line type="monotone" dataKey="newUsers" stroke="var(--primary)" strokeWidth={2} name="Leads" dot={{r:4}}/>
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {tab === 'cities' && (
        <>
          <div className="card mb-20">
            <div className="card-header"><span className="card-title">Performance by City</span></div>
            <div className="card-body" style={{paddingTop:8}}>
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={cities} margin={{top:4,right:4,bottom:0,left:-18}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f8"/>
                  <XAxis dataKey="city" tick={{fontSize:11}}/>
                  <YAxis tick={{fontSize:11}}/>
                  <Tooltip/>
                  <Legend iconSize={10} wrapperStyle={{fontSize:12}}/>
                  <Bar dataKey="listings" fill="var(--primary)" radius={[4,4,0,0]} name="Listings"/>
                  <Bar dataKey="leads"    fill="var(--accent)"  radius={[4,4,0,0]} name="Leads"/>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="card">
            <div className="card-header"><span className="card-title">City Revenue Breakdown</span></div>
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>City</th><th>Listings</th><th>Leads</th><th>Revenue</th><th>Market Share</th></tr></thead>
                <tbody>
                  {cities.map(c=>{
                    const total=cities.reduce((s,x)=>s+x.revenue,0) || 1;
                    const share=((c.revenue/total)*100).toFixed(1);
                    return (
                      <tr key={c.city}>
                        <td className="fw">{c.city}</td>
                        <td>{c.listings}</td>
                        <td>{c.leads}</td>
                        <td style={{fontWeight:700,color:'var(--primary)'}}>₹{c.revenue}L</td>
                        <td>
                          <div style={{display:'flex',alignItems:'center',gap:8}}>
                            <div className="progress" style={{flex:1,maxWidth:120}}>
                              <div className="progress-fill" style={{width:`${share}%`,background:'var(--primary)'}}></div>
                            </div>
                            <span style={{fontSize:12,fontWeight:600}}>{share}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
