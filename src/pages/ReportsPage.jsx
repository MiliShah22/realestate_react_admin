import { useState } from 'react';
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { REVENUE_DATA, MONTHLY_REPORTS, PIE_DATA } from '../data/data.js';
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

const CITY_DATA = [
  {city:'Bengaluru', listings:482, leads:1840, revenue:18.4},
  {city:'Mumbai',    listings:418, leads:1620, revenue:22.6},
  {city:'Gurugram',  listings:210, leads:980,  revenue:14.2},
  {city:'Pune',      listings:188, leads:720,  revenue:8.8},
  {city:'Hyderabad', listings:162, leads:640,  revenue:7.4},
  {city:'Chennai',   listings:98,  leads:380,  revenue:4.2},
];

const CONV_DATA = REVENUE_DATA.map(d => ({
  month: d.month,
  convRate: +(d.leads > 0 ? ((d.properties / d.leads) * 100).toFixed(1) : 0),
  newUsers: Math.floor(d.leads * 0.6 + 80),
}));

export default function ReportsPage() {
  const toast = useToast();
  const [period, setPeriod] = useState('yearly');
  const [tab, setTab] = useState('overview');

  const chartData = period === 'yearly' ? REVENUE_DATA : REVENUE_DATA.slice(-6);

  return (
    <div>
      <div className="page-header">
        <div><h1>Reports & Analytics</h1><p>Business performance insights and data exports</p></div>
        <div className="page-header-actions">
          <div style={{display:'flex',gap:4,background:'var(--bg)',border:'1px solid var(--border)',borderRadius:'var(--radius-sm)',padding:3}}>
            {['monthly','quarterly','yearly'].map(p => (
              <button key={p} className={`btn btn-sm ${period===p?'btn-primary':'btn-ghost'}`} onClick={()=>setPeriod(p)} style={{textTransform:'capitalize'}}>
                {p}
              </button>
            ))}
          </div>
          <button className="btn btn-outline btn-sm"><i className="ti ti-file-export"></i> Export PDF</button>
          <button className="btn btn-primary btn-sm" onClick={()=>toast('Report downloaded!')}><i className="ti ti-download"></i> Download CSV</button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid-4 mb-20">
        {[
          {label:'Total Revenue (YTD)',  val:'₹5.14Cr', change:'+21%', up:true,  icon:'ti-currency-rupee', color:'si-primary'},
          {label:'Total Leads',          val:'7,364',    change:'+18%', up:true,  icon:'ti-user-star',      color:'si-green'},
          {label:'Properties Listed',    val:'2,481',    change:'+12%', up:true,  icon:'ti-building',       color:'si-blue'},
          {label:'Conversion Rate',      val:'12.4%',    change:'+1.2%',up:true,  icon:'ti-chart-arrows',   color:'si-gold'},
        ].map(s => (
          <div className="stat-card" key={s.label}>
            <div className="stat-card-top">
              <div className={`stat-icon ${s.color}`}><i className={`ti ${s.icon}`}></i></div>
              <span className={`stat-trend ${s.up?'trend-up':'trend-dn'}`}>
                <i className={`ti ${s.up?'ti-trending-up':'ti-trending-down'}`}></i>{s.change}
              </span>
            </div>
            <div className="stat-num">{s.val}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Tab Bar */}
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
            {/* Revenue Area */}
            <div className="card">
              <div className="card-header"><span className="card-title">Revenue vs Leads</span></div>
              <div className="card-body" style={{paddingTop:8}}>
                <ResponsiveContainer width="100%" height={230}>
                  <AreaChart data={chartData} margin={{top:4,right:4,bottom:0,left:-18}}>
                    <defs>
                      <linearGradient id="gR" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="var(--primary)" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="var(--primary)" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="gL" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="var(--accent)" stopOpacity={0.25}/>
                        <stop offset="95%" stopColor="var(--accent)" stopOpacity={0}/>
                      </linearGradient>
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

            {/* Property Mix Pie */}
            <div className="card">
              <div className="card-header"><span className="card-title">Property Mix</span></div>
              <div className="card-body" style={{paddingTop:8}}>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={PIE_DATA} cx="50%" cy="50%" innerRadius={42} outerRadius={68} dataKey="value" paddingAngle={3}>
                      {PIE_DATA.map((e,i)=><Cell key={i} fill={['var(--primary)','var(--accent)','var(--rose)','var(--gold)'][i]}/>)}
                    </Pie>
                    <Tooltip formatter={v=>`${v}%`}/>
                  </PieChart>
                </ResponsiveContainer>
                <div style={{display:'flex',flexDirection:'column',gap:5,marginTop:8}}>
                  {PIE_DATA.map((d,i)=>(
                    <div key={d.name} style={{display:'flex',alignItems:'center',gap:8,fontSize:12}}>
                      <div style={{width:10,height:10,borderRadius:2,background:['var(--primary)','var(--accent)','var(--rose)','var(--gold)'][i],flexShrink:0}}></div>
                      <span style={{flex:1,color:'var(--text2)'}}>{d.name}</span>
                      <span style={{fontWeight:700}}>{d.value}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Monthly Table */}
          <div className="card">
            <div className="card-header"><span className="card-title">Monthly Performance Summary</span></div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Month</th><th>Revenue</th><th>Properties</th><th>Leads</th><th>New Users</th><th>Franchises</th><th>Conv. Rate</th></tr>
                </thead>
                <tbody>
                  {MONTHLY_REPORTS.map(r=>(
                    <tr key={r.month}>
                      <td className="fw">{r.month}</td>
                      <td style={{fontWeight:700,color:'var(--primary)'}}>{r.revenue}</td>
                      <td>{r.properties}</td>
                      <td>{r.leads}</td>
                      <td>{r.users}</td>
                      <td>{r.franchises}</td>
                      <td><span className="badge badge-success">{r.conversion}</span></td>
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
              <BarChart data={chartData} margin={{top:4,right:4,bottom:0,left:-18}}>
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
          <div className="card-header"><span className="card-title">Lead Volume & Conversion Rate</span></div>
          <div className="card-body" style={{paddingTop:8}}>
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={CONV_DATA} margin={{top:4,right:4,bottom:0,left:-18}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f2f8"/>
                <XAxis dataKey="month" tick={{fontSize:11}}/>
                <YAxis tick={{fontSize:11}}/>
                <Tooltip/>
                <Legend iconSize={10} wrapperStyle={{fontSize:12}}/>
                <Line type="monotone" dataKey="convRate" stroke="var(--accent)"  strokeWidth={2} name="Conv. Rate (%)" dot={{r:4}}/>
                <Line type="monotone" dataKey="newUsers" stroke="var(--primary)" strokeWidth={2} name="New Users"      dot={{r:4}}/>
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
                <BarChart data={CITY_DATA} margin={{top:4,right:4,bottom:0,left:-18}}>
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
                  {CITY_DATA.map(c=>{
                    const total=CITY_DATA.reduce((s,x)=>s+x.revenue,0);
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
