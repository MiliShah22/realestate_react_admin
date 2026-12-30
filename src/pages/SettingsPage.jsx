import { useState } from 'react';
import { useAuth, useToast } from '../context/AppContext.jsx';
import { gql } from '../lib/api.js';
import { UPDATE_PROFILE, CHANGE_PASSWORD } from '../lib/queries.js';
import { DefaultFaqsPanel } from '../components/PropertyExtras.jsx';

const ROLE_LABELS = { SUPER_ADMIN: 'Super Admin', SUPPORT_AGENT: 'Support Agent', FRANCHISE_OWNER: 'Franchise Owner', FRANCHISE_STAFF: 'Franchise Staff' };

function Toggle({ initial = false, onChange }) {
  const [on, setOn] = useState(initial);
  return (
    <div
      onClick={() => { setOn(v => { onChange && onChange(!v); return !v; }); }}
      style={{
        width:44,height:24,background:on?'var(--primary)':'var(--border2)',borderRadius:12,
        position:'relative',cursor:'pointer',transition:'background 0.2s',flexShrink:0
      }}
    >
      <div style={{
        width:18,height:18,background:'#fff',borderRadius:'50%',
        position:'absolute',top:3,left:on?23:3,transition:'left 0.2s',
        boxShadow:'0 1px 3px rgba(0,0,0,0.2)'
      }}></div>
    </div>
  );
}

export default function SettingsPage() {
  const { admin } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState('profile');
  const [showPwd, setShowPwd] = useState(false);
  const [profile, setProfile] = useState({ name: admin?.name || '', email: admin?.email || '', phone: admin?.phone || '', role: admin?.role || 'SUPER_ADMIN', timezone: 'Asia/Kolkata' });
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd]     = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [saving, setSaving] = useState(false);

  async function saveProfile(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await gql(UPDATE_PROFILE, { name: profile.name, phone: profile.phone, city: profile.city });
      toast('Profile updated successfully');
    } catch (err) {
      toast(err.message, 'danger');
    } finally {
      setSaving(false);
    }
  }

  async function changePwd(e) {
    e.preventDefault();
    if (!currentPwd || !newPwd || !confirmPwd) { toast('Fill all password fields','warning'); return; }
    if (newPwd !== confirmPwd) { toast('Passwords do not match','danger'); return; }
    try {
      await gql(CHANGE_PASSWORD, { currentPassword: currentPwd, newPassword: newPwd });
      toast('Password changed — please sign in again');
      setCurrentPwd(''); setNewPwd(''); setConfirmPwd('');
    } catch (err) {
      toast(err.message, 'danger');
    }
  }

  const TABS = [
    { key:'profile',       label:'Profile',       icon:'ti-user'      },
    { key:'security',      label:'Security',      icon:'ti-lock'      },
    { key:'notifications', label:'Notifications', icon:'ti-bell'      },
    { key:'system',        label:'System',        icon:'ti-settings'  },
    { key:'roles',         label:'Roles & Permissions', icon:'ti-shield' },
    { key:'integrations',  label:'Integrations',  icon:'ti-plug'      },
    ...(admin?.role === 'SUPER_ADMIN' ? [{ key:'faqs', label:'Default FAQs', icon:'ti-help-circle' }] : []),
  ];

  return (
    <div>
      <div className="page-header">
        <div><h1>Settings</h1><p>Manage your admin account and system configuration</p></div>
      </div>

      <div style={{display:'grid',gridTemplateColumns:'220px 1fr',gap:20}}>
        {/* Left Nav */}
        <div className="card" style={{padding:'8px 0',height:'fit-content',position:'sticky',top:80}}>
          {TABS.map(t => (
            <button key={t.key} className={`nav-item ${tab===t.key?'active':''}`}
              style={{padding:'10px 16px',borderRadius:0,fontSize:13}}
              onClick={()=>setTab(t.key)}>
              <i className={`ti ${t.icon}`}></i>
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Right Content */}
        <div>

          {/* PROFILE */}
          {tab==='profile' && (
            <div className="card">
              <div className="card-header"><span className="card-title">Profile Information</span></div>
              <div className="card-body">
                {/* Avatar section */}
                <div style={{display:'flex',alignItems:'center',gap:16,marginBottom:24,padding:16,background:'var(--bg)',borderRadius:'var(--radius-sm)'}}>
                  <div className="avatar avatar-lg av-primary" style={{width:64,height:64,fontSize:24,background:'var(--primary)',color:'#fff'}}>{profile.name ? profile.name.split(' ').map(n=>n[0]).join('').slice(0,2).toUpperCase() : 'SA'}</div>
                  <div>
                    <div style={{fontWeight:700,fontSize:16}}>{profile.name}</div>
                    <div style={{fontSize:13,color:'var(--text3)',marginTop:2}}>{ROLE_LABELS[profile.role] || profile.role}</div>
                    <div style={{marginTop:8,display:'flex',gap:8}}>
                      <button className="btn btn-outline btn-sm"><i className="ti ti-upload"></i> Upload Photo</button>
                      <button className="btn btn-ghost btn-sm" style={{color:'var(--danger)'}}>Remove</button>
                    </div>
                  </div>
                </div>

                <form onSubmit={saveProfile}>
                  <div className="grid-2" style={{gap:14}}>
                    <div className="form-group"><label className="form-label">Full Name</label><input className="form-control" value={profile.name} onChange={e=>setProfile(p=>({...p,name:e.target.value}))}/></div>
                    <div className="form-group"><label className="form-label">Email Address</label><input className="form-control" type="email" value={profile.email} onChange={e=>setProfile(p=>({...p,email:e.target.value}))}/></div>
                    <div className="form-group"><label className="form-label">Phone Number</label><input className="form-control" value={profile.phone} onChange={e=>setProfile(p=>({...p,phone:e.target.value}))}/></div>
                    <div className="form-group"><label className="form-label">Role</label><input className="form-control" value={ROLE_LABELS[profile.role] || profile.role} readOnly style={{background:'var(--bg)',cursor:'not-allowed'}}/></div>
                    <div className="form-group"><label className="form-label">Timezone</label>
                      <select className="form-control" value={profile.timezone} onChange={e=>setProfile(p=>({...p,timezone:e.target.value}))}>
                        <option value="Asia/Kolkata">Asia/Kolkata (IST +5:30)</option>
                        <option value="UTC">UTC</option>
                        <option value="America/New_York">America/New_York (EST)</option>
                      </select>
                    </div>
                    <div className="form-group"><label className="form-label">Language</label>
                      <select className="form-control"><option>English (India)</option><option>Hindi</option></select>
                    </div>
                  </div>
                  <div style={{marginTop:8,display:'flex',gap:10}}>
                    <button type="submit" className="btn btn-primary" disabled={saving}><i className="ti ti-check"></i> {saving ? 'Saving…' : 'Save Changes'}</button>
                    <button type="button" className="btn btn-outline">Discard</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* SECURITY */}
          {tab==='security' && (
            <div style={{display:'flex',flexDirection:'column',gap:16}}>
              <div className="card">
                <div className="card-header"><span className="card-title">Change Password</span></div>
                <div className="card-body">
                  {pwdSuccess && <div style={{background:'var(--success-bg)',border:'1px solid #86efac',borderRadius:'var(--radius-sm)',padding:'10px 14px',fontSize:13,color:'var(--success)',marginBottom:16,display:'flex',gap:8}}><i className="ti ti-circle-check"></i> Password changed successfully!</div>}
                  <form onSubmit={changePwd}>
                    <div style={{maxWidth:400}}>
                      <div className="form-group">
                        <label className="form-label">Current Password</label>
                        <div className="input-icon-wrap">
                          <i className="ti ti-lock"></i>
                          <input className="form-control" type={showPwd?'text':'password'} placeholder="Current password" value={currentPwd} onChange={e=>setCurrentPwd(e.target.value)}/>
                          <button type="button" className="eye-toggle" onClick={()=>setShowPwd(v=>!v)}><i className={`ti ${showPwd?'ti-eye-off':'ti-eye'}`}></i></button>
                        </div>
                        <div style={{marginTop:4,fontSize:12}}><a style={{color:'var(--primary)',cursor:'pointer',fontWeight:600}}>Forgot password?</a></div>
                      </div>
                      <div className="form-group">
                        <label className="form-label">New Password</label>
                        <div className="input-icon-wrap">
                          <i className="ti ti-lock-plus"></i>
                          <input className="form-control" type="password" placeholder="New password (min. 8 chars)" value={newPwd} onChange={e=>setNewPwd(e.target.value)}/>
                        </div>
                        {newPwd && (
                          <div style={{marginTop:6}}>
                            <div style={{height:4,background:'var(--border)',borderRadius:2,overflow:'hidden'}}>
                              <div style={{height:'100%',borderRadius:2,transition:'width 0.3s',width:`${Math.min(100,(newPwd.length>=8?25:0)+(/[A-Z]/.test(newPwd)?25:0)+(/[0-9]/.test(newPwd)?25:0)+(/[^A-Za-z0-9]/.test(newPwd)?25:0))}%`,background:newPwd.length<6?'var(--danger)':newPwd.length<10?'var(--warning)':'var(--success)'}}></div>
                            </div>
                            <div style={{fontSize:11,marginTop:3,color:newPwd.length<6?'var(--danger)':newPwd.length<10?'var(--warning)':'var(--success)',fontWeight:600}}>
                              {newPwd.length<6?'Weak':newPwd.length<10?'Fair':'Strong'}
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="form-group">
                        <label className="form-label">Confirm New Password</label>
                        <div className="input-icon-wrap">
                          <i className="ti ti-lock-check"></i>
                          <input className="form-control" type="password" placeholder="Repeat new password" value={confirmPwd} onChange={e=>setConfirmPwd(e.target.value)}/>
                        </div>
                        {confirmPwd && <div style={{fontSize:11,marginTop:3,color:newPwd===confirmPwd?'var(--success)':'var(--danger)',fontWeight:600,display:'flex',gap:4}}><i className={`ti ${newPwd===confirmPwd?'ti-check':'ti-x'}`} style={{fontSize:12}}></i>{newPwd===confirmPwd?'Passwords match':'Do not match'}</div>}
                      </div>
                      <button type="submit" className="btn btn-primary"><i className="ti ti-lock-check"></i> Update Password</button>
                    </div>
                  </form>
                </div>
              </div>

              <div className="card">
                <div className="card-header"><span className="card-title">Two-Factor Authentication</span></div>
                <div className="card-body">
                  <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12}}>
                    <div>
                      <div style={{fontWeight:600,marginBottom:4}}>Authenticator App</div>
                      <div style={{fontSize:13,color:'var(--text3)'}}>Secure your account with Google Authenticator or Authy</div>
                    </div>
                    <button className="btn btn-primary btn-sm"><i className="ti ti-shield-check"></i> Enable 2FA</button>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header"><span className="card-title">Active Sessions</span></div>
                <div className="card-body">
                  {[{device:'Chrome on MacOS',loc:'Bengaluru, India',time:'Current session',active:true},{device:'Mobile Safari on iPhone',loc:'Mumbai, India',time:'2 days ago',active:false}].map((s,i)=>(
                    <div key={i} style={{display:'flex',alignItems:'center',gap:12,padding:'10px 0',borderBottom:i===0?'1px solid var(--border)':'none'}}>
                      <div className={`stat-icon ${s.active?'si-green':'si-navy'}`} style={{width:36,height:36,fontSize:16,borderRadius:8}}><i className={`ti ${s.active?'ti-device-laptop':'ti-device-mobile'}`}></i></div>
                      <div style={{flex:1}}>
                        <div style={{fontWeight:600,fontSize:13}}>{s.device}</div>
                        <div style={{fontSize:12,color:'var(--text3)'}}>{s.loc} · {s.time}</div>
                      </div>
                      {s.active ? <span className="badge badge-success">Active</span> : <button className="btn btn-outline btn-sm" style={{color:'var(--danger)'}}>Revoke</button>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* NOTIFICATIONS */}
          {tab==='notifications' && (
            <div className="card">
              <div className="card-header"><span className="card-title">Notification Preferences</span></div>
              <div className="card-body">
                {[
                  {group:'Platform Alerts', items:[
                    {label:'New property submission',    sub:'When a franchise submits a new listing',    on:true},
                    {label:'User registrations',         sub:'When new customers or franchises sign up',  on:true},
                    {label:'Pending reviews',            sub:'When new reviews await moderation',         on:true},
                    {label:'Lead notifications',         sub:'When high-priority leads come in',          on:true},
                  ]},
                  {group:'Email Digests', items:[
                    {label:'Daily summary',              sub:'Daily performance report at 9:00 AM',       on:true},
                    {label:'Weekly analytics report',    sub:'Sent every Monday morning',                 on:false},
                    {label:'Monthly revenue report',     sub:'On the 1st of each month',                  on:true},
                  ]},
                  {group:'System Alerts', items:[
                    {label:'Security alerts',            sub:'Login from new device or location',         on:true},
                    {label:'System downtime alerts',     sub:'When services are degraded',                on:true},
                    {label:'Backup completion',          sub:'When scheduled backups finish',             on:false},
                  ]},
                ].map(group => (
                  <div key={group.group} style={{marginBottom:24}}>
                    <div style={{fontWeight:700,fontSize:13,color:'var(--text1)',marginBottom:12,paddingBottom:8,borderBottom:'1px solid var(--border)'}}>{group.group}</div>
                    {group.items.map(item => (
                      <div key={item.label} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'10px 0',borderBottom:'0.5px solid var(--border)'}}>
                        <div>
                          <div style={{fontSize:13,fontWeight:500}}>{item.label}</div>
                          <div style={{fontSize:12,color:'var(--text3)',marginTop:2}}>{item.sub}</div>
                        </div>
                        <Toggle initial={item.on} onChange={v=>toast(`${item.label}: ${v?'ON':'OFF'}`)}/>
                      </div>
                    ))}
                  </div>
                ))}
                <button className="btn btn-primary" onClick={()=>toast('Notification preferences saved')}><i className="ti ti-check"></i> Save Preferences</button>
              </div>
            </div>
          )}

          {/* SYSTEM */}
          {tab==='system' && (
            <div style={{display:'flex',flexDirection:'column',gap:16}}>
              <div className="card">
                <div className="card-header"><span className="card-title">General Configuration</span></div>
                <div className="card-body">
                  <div className="grid-2" style={{gap:14}}>
                    <div className="form-group"><label className="form-label">Platform Name</label><input className="form-control" defaultValue="Estatiq"/></div>
                    <div className="form-group"><label className="form-label">Support Email</label><input className="form-control" defaultValue="support@estatiq.in"/></div>
                    <div className="form-group"><label className="form-label">Commission Rate (%)</label><input className="form-control" type="number" defaultValue="4" step="0.5"/></div>
                    <div className="form-group"><label className="form-label">Max Listings per Franchise</label><input className="form-control" type="number" defaultValue="100"/></div>
                    <div className="form-group" style={{gridColumn:'1/-1'}}><label className="form-label">Default City</label>
                      <select className="form-control"><option>Bengaluru</option><option>Mumbai</option><option>Delhi</option></select>
                    </div>
                  </div>
                  <button className="btn btn-primary mt-8" onClick={()=>toast('System settings saved')}><i className="ti ti-check"></i> Save Configuration</button>
                </div>
              </div>

              <div className="card">
                <div className="card-header"><span className="card-title">Maintenance & Backups</span></div>
                <div className="card-body">
                  <div style={{display:'flex',flexDirection:'column',gap:14}}>
                    {[['Maintenance Mode','Take the site offline for maintenance',false],['Auto Backups','Daily automated database backups',true],['Debug Logging','Log all system errors for debugging',false]].map(([label,sub,on])=>(
                      <div key={label} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'10px 0',borderBottom:'1px solid var(--border)'}}>
                        <div><div style={{fontWeight:600,fontSize:13}}>{label}</div><div style={{fontSize:12,color:'var(--text3)',marginTop:2}}>{sub}</div></div>
                        <Toggle initial={on} onChange={()=>toast(`${label} toggled`)}/>
                      </div>
                    ))}
                  </div>
                  <button className="btn btn-outline mt-16" onClick={()=>toast('Manual backup started','info')}><i className="ti ti-database-export"></i> Run Manual Backup</button>
                </div>
              </div>
            </div>
          )}

          {/* ROLES */}
          {tab==='roles' && (
            <div className="card">
              <div className="card-header">
                <span className="card-title">Roles & Permissions</span>
                <button className="btn btn-primary btn-sm" onClick={()=>toast('Role creation coming soon','info')}><i className="ti ti-plus"></i> Add Role</button>
              </div>
              <div className="card-body">
                {[
                  {role:'Super Admin', users:1, permissions:['All access','Manage admins','System settings','Billing']},
                  {role:'Content Manager', users:3, permissions:['Properties','Reviews','Blog posts']},
                  {role:'Support Agent', users:8, permissions:['View users','Respond to enquiries','View leads']},
                  {role:'Analytics Viewer', users:4, permissions:['View reports','Export data']},
                ].map(r => (
                  <div key={r.role} style={{display:'flex',alignItems:'flex-start',gap:16,padding:'14px 0',borderBottom:'1px solid var(--border)'}}>
                    <div className="stat-icon si-primary" style={{width:38,height:38,fontSize:16,borderRadius:8,flexShrink:0}}><i className="ti ti-shield"></i></div>
                    <div style={{flex:1}}>
                      <div style={{display:'flex',gap:10,alignItems:'center',marginBottom:6,flexWrap:'wrap'}}>
                        <span style={{fontWeight:700,fontSize:14}}>{r.role}</span>
                        <span className="badge badge-navy">{r.users} user{r.users>1?'s':''}</span>
                      </div>
                      <div style={{display:'flex',gap:6,flexWrap:'wrap'}}>
                        {r.permissions.map(p=><span key={p} className="badge badge-success">{p}</span>)}
                      </div>
                    </div>
                    <div style={{display:'flex',gap:6}}>
                      <button className="btn btn-outline btn-sm" onClick={()=>toast(`Editing ${r.role}...`,'info')}>Edit</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* INTEGRATIONS */}
          {tab==='faqs' && admin?.role === 'SUPER_ADMIN' && <DefaultFaqsPanel/>}

          {tab==='integrations' && (
            <div className="card">
              <div className="card-header"><span className="card-title">Third-Party Integrations</span></div>
              <div className="card-body">
                {[
                  {name:'Google Maps API',  icon:'ti-map-2',         status:'connected', sub:'Used for property map view and location search'},
                  {name:'Razorpay',         icon:'ti-credit-card',   status:'connected', sub:'Payment gateway for franchise subscriptions'},
                  {name:'Twilio SMS',       icon:'ti-message',       status:'connected', sub:'OTP and notification SMS delivery'},
                  {name:'Firebase Auth',    icon:'ti-brand-firebase',status:'connected', sub:'User authentication and session management'},
                  {name:'Mailchimp',        icon:'ti-mail',          status:'disconnected',sub:'Email marketing and newsletters'},
                  {name:'Google Analytics', icon:'ti-chart-bar',     status:'disconnected',sub:'Website traffic and conversion tracking'},
                  {name:'WhatsApp Business',icon:'ti-brand-whatsapp',status:'disconnected',sub:'Customer engagement via WhatsApp'},
                ].map(i => (
                  <div key={i.name} style={{display:'flex',alignItems:'center',gap:14,padding:'14px 0',borderBottom:'1px solid var(--border)'}}>
                    <div className={`stat-icon ${i.status==='connected'?'si-green':'si-navy'}`} style={{width:40,height:40,fontSize:18,borderRadius:10,flexShrink:0}}><i className={`ti ${i.icon}`}></i></div>
                    <div style={{flex:1}}>
                      <div style={{fontWeight:600,fontSize:13}}>{i.name}</div>
                      <div style={{fontSize:12,color:'var(--text3)',marginTop:2}}>{i.sub}</div>
                    </div>
                    <div style={{display:'flex',gap:8,alignItems:'center'}}>
                      <span className={`badge ${i.status==='connected'?'badge-success':'badge-navy'}`}>{i.status}</span>
                      <button className={`btn btn-sm ${i.status==='connected'?'btn-outline':'btn-primary'}`}
                        onClick={()=>toast(`${i.name} ${i.status==='connected'?'disconnected':'connected'}`,i.status==='connected'?'warning':'success')}>
                        {i.status==='connected'?'Disconnect':'Connect'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`.eye-toggle{position:absolute;right:10px;top:50%;transform:translateY(-50%);background:none;border:none;font-size:15px;color:var(--text3);cursor:pointer;}`}</style>
    </div>
  );
}
