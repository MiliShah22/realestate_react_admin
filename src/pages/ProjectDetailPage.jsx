import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { gql } from '../lib/api.js';
import {
  PROJECT_DETAIL, UPDATE_PROJECT, SET_PROJECT_STATUS, SET_PROJECT_CONSTRUCTION_STAGE, PUBLISH_PROJECT, DELETE_PROJECT,
  CREATE_TOWER, UPDATE_TOWER, DELETE_TOWER, CREATE_WING, UPDATE_WING, DELETE_WING,
  CREATE_FLOOR, CREATE_FLOORS, UPDATE_FLOOR, DELETE_FLOOR, CREATE_UNIT, SET_UNIT_STATUS, DELETE_UNIT,
  BRANCHES_LIST, TEAM_MEMBERS,
} from '../lib/queries.js';
import { useToast, useAuth } from '../context/AppContext.jsx';
import {
  ProjectFormModal, ProjectDashboard, ProjectInfo, TowerModal, WingModal, FloorModal, MediaPanel, DocumentsPanel,
  PROJECT_STATUSES, STATUS_BADGE, TOWER_STATUSES, pretty,
} from '../components/ProjectManagement.jsx';
import { CITIES } from '../components/OrgManagement.jsx';

const STAGES = ['PLANNING','FOUNDATION','PLINTH','STRUCTURE','BRICK_WORK','ELECTRICAL','PLASTER','PAINTING','POSSESSION','COMPLETED'];
const UNIT_STATUSES = ['AVAILABLE','RESERVED','BOOKED','SOLD','BLOCKED','HOLD','CANCELLED'];
const UNIT_STATUS_BADGE = { AVAILABLE:'badge-success', RESERVED:'badge-warning', BOOKED:'badge-warning', SOLD:'badge-navy', BLOCKED:'badge-danger', HOLD:'badge-danger', CANCELLED:'badge-danger' };
const PROPERTY_TYPES = ['APARTMENT','VILLA','PLOT','COMMERCIAL','OFFICE','PG_ROOM'];

function UnitModal({ onClose, onSave }) {
  const [form, setForm] = useState({ unitNo:'', propertyType:'APARTMENT', unitType:'', areaSqft:'', carpetAreaSqft:'', superBuiltupSqft:'', facing:'', price:'', plc:'', parkingCount:'0' });
  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  return (
    <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="modal">
        <div className="modal-header"><span className="modal-title">Add Unit</span><button className="modal-close" onClick={onClose}><i className="ti ti-x"></i></button></div>
        <div className="modal-body">
          <div className="grid-2" style={{gap:14}}>
            <div className="form-group"><label className="form-label">Unit No</label><input className="form-control" value={form.unitNo} onChange={e=>set('unitNo',e.target.value)} placeholder="A-1204"/></div>
            <div className="form-group"><label className="form-label">Type</label><select className="form-control" value={form.propertyType} onChange={e=>set('propertyType',e.target.value)}>{PROPERTY_TYPES.map(t=><option key={t}>{t}</option>)}</select></div>
            <div className="form-group"><label className="form-label">Unit Type (BHK)</label><input className="form-control" value={form.unitType} onChange={e=>set('unitType',e.target.value)} placeholder="2 BHK"/></div>
            <div className="form-group"><label className="form-label">Facing</label><input className="form-control" value={form.facing} onChange={e=>set('facing',e.target.value)} placeholder="North East"/></div>
            <div className="form-group"><label className="form-label">Area (sqft)</label><input className="form-control" type="number" value={form.areaSqft} onChange={e=>set('areaSqft',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Carpet Area (sqft)</label><input className="form-control" type="number" value={form.carpetAreaSqft} onChange={e=>set('carpetAreaSqft',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Super Built-up (sqft)</label><input className="form-control" type="number" value={form.superBuiltupSqft} onChange={e=>set('superBuiltupSqft',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Parking Count</label><input className="form-control" type="number" value={form.parkingCount} onChange={e=>set('parkingCount',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">Price (₹)</label><input className="form-control" type="number" value={form.price} onChange={e=>set('price',e.target.value)}/></div>
            <div className="form-group"><label className="form-label">PLC (₹)</label><input className="form-control" type="number" value={form.plc} onChange={e=>set('plc',e.target.value)} placeholder="Preferred location charge"/></div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!form.unitNo || !form.price} onClick={()=>onSave({
            unitNo: form.unitNo, propertyType: form.propertyType, unitType: form.unitType || null,
            areaSqft: form.areaSqft ? Number(form.areaSqft) : null,
            carpetAreaSqft: form.carpetAreaSqft ? Number(form.carpetAreaSqft) : null,
            superBuiltupSqft: form.superBuiltupSqft ? Number(form.superBuiltupSqft) : null,
            facing: form.facing || null,
            pricePaise: Math.round(Number(form.price) * 100),
            plcPaise: form.plc ? Math.round(Number(form.plc) * 100) : 0,
            parkingCount: Number(form.parkingCount) || 0,
          })}>Add Unit</button>
        </div>
      </div>
    </div>
  );
}

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { can } = useAuth();
  const canEdit = can('projects.edit');
  const canDelete = can('projects.delete');
  const canUnits = can('inventory.create');
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const [expandTower, setExpandTower] = useState(null);
  const [expandFloor, setExpandFloor] = useState(null);
  const [wingFilter, setWingFilter] = useState({});
  const [modal, setModal] = useState(null); // {type, ...}
  const [branches, setBranches] = useState([]);
  const [managers, setManagers] = useState([]);

  const load = useCallback(async () => {
    try { setProject((await gql(PROJECT_DETAIL, { id })).project); }
    catch (err) { toast(err.message, 'danger'); }
    finally { setLoading(false); }
  }, [id]);
  useEffect(() => { load(); }, [load]);

  const run = async (fn, msg) => { try { const r = await fn(); if (msg) toast(typeof msg === 'function' ? msg(r) : msg); setModal(null); await load(); } catch (err) { toast(err.message, 'danger'); } };

  async function openEdit() {
    try {
      const tid = project.tenant?.id;
      const [b, t] = await Promise.all([
        gql(BRANCHES_LIST, { tenantId: tid }),
        can('users.view') ? gql(TEAM_MEMBERS, { tenantId: tid, status: 'active', pagination: { page: 1, pageSize: 100 } }) : { teamMembers: { items: [] } },
      ]);
      setBranches(b.branches.filter((x) => x.isActive || x.id === project.branch?.id));
      setManagers(t.teamMembers.items);
      setModal({ type: 'project' });
    } catch (err) { toast(err.message, 'danger'); }
  }

  if (loading) return <div className="empty-state" style={{padding:60}}><i className="ti ti-loader-2" style={{fontSize:28,animation:'spin 1s linear infinite'}}></i><p>Loading project…</p></div>;
  if (!project) return <div className="empty-state" style={{padding:60}}><i className="ti ti-alert-circle"></i><p>Project not found</p></div>;

  const TABS = [['overview','Overview','ti-layout-dashboard'],['structure','Structure & Inventory','ti-building-skyscraper'],['media','Images & Videos','ti-photo'],['documents','Documents','ti-files']];

  return (
    <div>
      {modal?.type === 'project' && <ProjectFormModal project={project} branches={branches} managers={managers} cities={CITIES} onClose={()=>setModal(null)} onSave={(input)=>run(()=>gql(UPDATE_PROJECT,{id,input}),'Project updated')} />}
      {modal?.type === 'tower' && <TowerModal tower={modal.tower} onClose={()=>setModal(null)} onSave={(input)=>run(()=>modal.tower ? gql(UPDATE_TOWER,{id:modal.tower.id,input}) : gql(CREATE_TOWER,{projectId:id,input}), modal.tower ? 'Tower updated' : 'Tower added')} />}
      {modal?.type === 'wing' && <WingModal wing={modal.wing} onClose={()=>setModal(null)} onSave={(input)=>run(()=>modal.wing ? gql(UPDATE_WING,{id:modal.wing.id,input}) : gql(CREATE_WING,{towerId:modal.tower.id,input}), modal.wing ? 'Wing updated' : 'Wing added')} />}
      {modal?.type === 'floor' && <FloorModal floor={modal.floor} wings={modal.tower.wings} onClose={()=>setModal(null)}
        onSave={(input)=>run(()=>modal.floor ? gql(UPDATE_FLOOR,{id:modal.floor.id,input}) : gql(CREATE_FLOOR,{towerId:modal.tower.id,input}), modal.floor ? 'Floor updated' : 'Floor added')}
        onSaveRange={(input)=>run(()=>gql(CREATE_FLOORS,{towerId:modal.tower.id,input}), (r)=>`${r.createFloors.length} floor(s) created (existing ones skipped)`)} />}
      {modal?.type === 'unit' && <UnitModal onClose={()=>setModal(null)} onSave={(input)=>run(()=>gql(CREATE_UNIT,{floorId:modal.floor.id,input}),'Unit added')} />}

      <div className="page-header">
        <div>
          <button className="btn btn-ghost btn-sm" onClick={()=>navigate(-1)} style={{marginBottom:8}}><i className="ti ti-arrow-left"></i> Back</button>
          <h1>{project.name} <span className="text-muted" style={{fontSize:14,fontWeight:500}}>{project.code}</span></h1>
          <p>{project.locality ? `${project.locality}, ` : ''}{project.city}{project.reraNumber ? ` · RERA ${project.reraNumber}` : ''}</p>
          <p style={{fontSize:12,color:'var(--text3)',marginTop:2}}>{project.tenant?.name}{project.branch ? ` · ${project.branch.name}` : ''}{project.manager ? ` · Manager: ${project.manager.name}` : ''}</p>
        </div>
        <div className="page-header-actions" style={{display:'flex',gap:8,alignItems:'center',flexWrap:'wrap'}}>
          {canEdit ? (
            <select className={`badge ${STATUS_BADGE[project.status]}`} value={project.status} onChange={(e)=>run(()=>gql(SET_PROJECT_STATUS,{id,status:e.target.value}),'Status updated')} style={{border:'none',cursor:'pointer',fontWeight:600,padding:'6px 10px'}}>
              {PROJECT_STATUSES.map((s)=><option key={s} value={s}>{pretty(s)}</option>)}
            </select>
          ) : <span className={`badge ${STATUS_BADGE[project.status]}`}>{pretty(project.status)}</span>}
          {canEdit && <button className="btn btn-outline btn-sm" onClick={openEdit}><i className="ti ti-edit"></i> Edit</button>}
          <button className={`btn btn-sm ${project.isPublished ? 'btn-outline' : 'btn-primary'}`} onClick={()=>run(()=>gql(PUBLISH_PROJECT,{id,isPublished:!project.isPublished}), project.isPublished?'Unpublished':'Published')}>
            <i className={`ti ${project.isPublished ? 'ti-eye-off' : 'ti-eye'}`}></i> {project.isPublished ? 'Unpublish' : 'Publish'}
          </button>
          {canDelete && <button className="btn btn-danger btn-sm" onClick={()=>{ if (confirm('Delete this project? It will be hidden from everyone.')) run(async()=>{ await gql(DELETE_PROJECT,{id}); navigate(-1); },'Project deleted'); }}><i className="ti ti-trash"></i></button>}
        </div>
      </div>

      <div style={{display:'flex',gap:6,marginBottom:18,flexWrap:'wrap'}}>
        {TABS.map(([k,l,ic])=><button key={k} className={`btn btn-sm ${tab===k?'btn-primary':'btn-outline'}`} onClick={()=>setTab(k)}><i className={`ti ${ic}`}></i> {l}</button>)}
      </div>

      {tab==='overview' && (<>
        <ProjectDashboard project={project} />
        <div className="card mb-20">
          <div className="card-header"><span className="card-title">Construction status — {project.constructionProgressPct}%</span></div>
          <div className="card-body">
            <div style={{display:'flex',gap:8,flexWrap:'wrap',marginBottom:12}}>
              {STAGES.map((s) => (
                <button key={s} disabled={!canEdit} className={`btn btn-sm ${project.constructionStage===s ? 'btn-primary' : 'btn-outline'}`} onClick={()=>run(()=>gql(SET_PROJECT_CONSTRUCTION_STAGE,{id,stage:s}),'Construction stage updated')}>{s.replace('_',' ')}</button>
              ))}
            </div>
            <div className="progress"><div className="progress-fill" style={{width:`${project.constructionProgressPct}%`,background:'var(--primary)'}}></div></div>
            {canEdit && <div style={{display:'flex',gap:10,alignItems:'center',marginTop:12,fontSize:13}}>Progress %
              <input type="range" min="0" max="100" defaultValue={project.constructionProgressPct} key={project.constructionProgressPct} onMouseUp={(e)=>run(()=>gql(SET_PROJECT_CONSTRUCTION_STAGE,{id,stage:project.constructionStage,progressPct:Number(e.target.value)}),'Progress updated')} onTouchEnd={(e)=>run(()=>gql(SET_PROJECT_CONSTRUCTION_STAGE,{id,stage:project.constructionStage,progressPct:Number(e.target.value)}),'Progress updated')} style={{flex:1,maxWidth:300}}/></div>}
          </div>
        </div>
        <ProjectInfo p={project} />
      </>)}

      {tab==='media' && <MediaPanel projectId={id} />}
      {tab==='documents' && <DocumentsPanel projectId={id} />}

      {tab==='structure' && (<>
        <div className="page-header" style={{marginBottom:12}}>
          <div><h2 style={{fontSize:18}}>Towers, wings &amp; floors</h2><p style={{fontSize:12,color:'var(--text3)'}}>Units are created and priced here through the Inventory module — project structure never duplicates them.</p></div>
          <div className="page-header-actions">{canEdit && <button className="btn btn-primary btn-sm" onClick={()=>setModal({type:'tower'})}><i className="ti ti-plus"></i> Add Tower</button>}</div>
        </div>
        {project.towers.length === 0 && <div className="card"><div className="empty-state" style={{padding:32}}><i className="ti ti-building-skyscraper"></i><p>No towers yet — add one to start building the structure</p></div></div>}
        <div style={{display:'flex',flexDirection:'column',gap:12}}>
          {project.towers.map((tower) => {
            const wf = wingFilter[tower.id] || '';
            const floors = tower.allFloors.filter((f) => !wf || (wf === 'none' ? !f.wing : f.wing?.id === wf));
            return (
            <div className="card" key={tower.id}>
              <div style={{padding:'16px 20px',display:'flex',alignItems:'center',gap:12,cursor:'pointer',flexWrap:'wrap'}} onClick={()=>setExpandTower(expandTower===tower.id?null:tower.id)}>
                <div className="avatar avatar-md av-navy">{(tower.code || tower.name.charAt(0)).slice(0,2).toUpperCase()}</div>
                <div style={{flex:1,minWidth:200}}>
                  <div style={{fontWeight:700,fontSize:14}}>{tower.name} <span className="badge badge-navy" style={{marginLeft:6}}>{pretty(tower.status)}</span></div>
                  <div style={{fontSize:12,color:'var(--text3)'}}>{tower.wingCount} wings · {tower.floorCount} floors{tower.totalFloors ? ` of ${tower.totalFloors}` : ''} · {tower.unitCount} units</div>
                </div>
                {canEdit && <>
                  <button className="btn btn-outline btn-sm" onClick={(e)=>{e.stopPropagation();setModal({type:'wing',tower});}}><i className="ti ti-plus"></i> Wing</button>
                  <button className="btn btn-outline btn-sm" onClick={(e)=>{e.stopPropagation();setModal({type:'floor',tower});}}><i className="ti ti-plus"></i> Floors</button>
                  <button className="btn btn-outline btn-sm btn-icon" title="Edit tower" onClick={(e)=>{e.stopPropagation();setModal({type:'tower',tower});}}><i className="ti ti-edit"></i></button>
                </>}
                {can('projects.delete') && <button className="btn btn-danger btn-sm btn-icon" title="Delete tower" onClick={(e)=>{e.stopPropagation(); if (confirm(`Delete ${tower.name}? Its empty wings and floors go with it.`)) run(()=>gql(DELETE_TOWER,{id:tower.id}),'Tower deleted');}}><i className="ti ti-trash"></i></button>}
                <i className={`ti ${expandTower===tower.id?'ti-chevron-up':'ti-chevron-down'}`} style={{fontSize:16,color:'var(--text3)'}}></i>
              </div>

              {expandTower===tower.id && (
                <div style={{padding:'0 20px 20px',borderTop:'1px solid var(--border)'}}>
                  {Object.keys(tower.specifications||{}).length>0 && <div style={{marginTop:12,fontSize:12,color:'var(--text3)'}}>{Object.entries(tower.specifications).map(([k,v])=>`${k}: ${v}`).join(' · ')}</div>}
                  {tower.wings.length>0 && (
                    <div style={{marginTop:12,display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
                      <span style={{fontSize:12,color:'var(--text3)'}}>Wings:</span>
                      {tower.wings.map((w)=>(
                        <span key={w.id} className="badge badge-navy" style={{display:'inline-flex',gap:6,alignItems:'center'}}>
                          {w.name}{w.code?` (${w.code})`:''} · {w.floorCount}F
                          {canEdit && <i className="ti ti-edit" style={{cursor:'pointer'}} onClick={()=>setModal({type:'wing',tower,wing:w})}></i>}
                          {can('projects.delete') && <i className="ti ti-x" style={{cursor:'pointer'}} onClick={()=>{ if (confirm(`Delete ${w.name}? Its empty floors go with it.`)) run(()=>gql(DELETE_WING,{id:w.id}),'Wing deleted'); }}></i>}
                        </span>
                      ))}
                      <select className="form-control" style={{maxWidth:180,marginLeft:'auto'}} value={wf} onChange={(e)=>setWingFilter({...wingFilter,[tower.id]:e.target.value})}>
                        <option value="">All floors</option><option value="none">No wing (common)</option>{tower.wings.map((w)=><option key={w.id} value={w.id}>{w.name}</option>)}
                      </select>
                    </div>
                  )}
                  {floors.length === 0 && <div className="empty-state" style={{padding:20}}><p>No floors yet</p></div>}
                  {floors.map((floor) => (
                    <div key={floor.id} style={{marginTop:14,border:'1px solid var(--border)',borderRadius:'var(--radius-sm)'}}>
                      <div style={{padding:'10px 14px',display:'flex',alignItems:'center',gap:10,cursor:'pointer',background:'var(--bg)',flexWrap:'wrap'}} onClick={()=>setExpandFloor(expandFloor===floor.id?null:floor.id)}>
                        <span style={{fontWeight:600,fontSize:13}}>{floor.label || `Floor ${floor.floorNumber}`}</span>
                        {floor.wing && <span className="badge badge-navy">{floor.wing.name}</span>}
                        <span className="text-muted" style={{fontSize:12}}>#{floor.floorNumber} · {floor.unitCount} units</span>
                        <span style={{marginLeft:'auto',display:'flex',gap:6}}>
                          {canUnits && <button className="btn btn-outline btn-sm" onClick={(e)=>{e.stopPropagation();setModal({type:'unit',floor});}}><i className="ti ti-plus"></i> Unit</button>}
                          {canEdit && <button className="btn btn-outline btn-sm btn-icon" onClick={(e)=>{e.stopPropagation();setModal({type:'floor',tower,floor});}}><i className="ti ti-edit"></i></button>}
                          {can('projects.delete') && <button className="btn btn-danger btn-sm btn-icon" onClick={(e)=>{e.stopPropagation(); if (confirm('Delete this floor?')) run(()=>gql(DELETE_FLOOR,{id:floor.id}),'Floor deleted');}}><i className="ti ti-trash"></i></button>}
                        </span>
                      </div>
                      {expandFloor===floor.id && (
                        <div className="table-wrap"><table className="data-table">
                          <thead><tr><th>Unit No</th><th>Type</th><th>Area</th><th>Carpet</th><th>Facing</th><th>Price</th><th>Parking</th><th>Status</th><th></th></tr></thead>
                          <tbody>
                            {floor.units.length === 0 && <tr><td colSpan={9}><div className="empty-state" style={{padding:16}}><p>No units on this floor</p></div></td></tr>}
                            {floor.units.map((u) => (
                              <tr key={u.id}>
                                <td className="fw">{u.unitNo}</td><td>{u.unitType || u.propertyType}</td>
                                <td>{u.areaSqft ? `${u.areaSqft} sqft` : '—'}</td><td>{u.carpetAreaSqft ? `${u.carpetAreaSqft} sqft` : '—'}</td>
                                <td>{u.facing || '—'}</td><td style={{fontWeight:700}}>{u.priceDisplay}</td><td>{u.parkingCount}</td>
                                <td><select className={`badge ${UNIT_STATUS_BADGE[u.status]}`} value={u.status} onChange={(e)=>run(()=>gql(SET_UNIT_STATUS,{id:u.id,status:e.target.value}),`Unit status → ${e.target.value}`)} style={{border:'none',cursor:'pointer',fontWeight:600,fontSize:11,background:'transparent',padding:'3px 6px'}}>{UNIT_STATUSES.map((s)=><option key={s} value={s}>{s}</option>)}</select></td>
                                <td><button className="btn btn-ghost btn-sm btn-icon" style={{color:'var(--danger)'}} onClick={()=>{ if (confirm('Delete this unit?')) run(()=>gql(DELETE_UNIT,{id:u.id}),'Unit deleted'); }}><i className="ti ti-trash"></i></button></td>
                              </tr>
                            ))}
                          </tbody>
                        </table></div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>);
          })}
        </div>
      </>)}
    </div>
  );
}
