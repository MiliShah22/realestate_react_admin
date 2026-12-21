import { useState, useEffect, useCallback } from 'react';
import { gql } from '../lib/api.js';
import { REVIEWS_LIST, MODERATE_REVIEW, DELETE_REVIEW } from '../lib/queries.js';
import { useToast } from '../context/AppContext.jsx';

const STATUS_BADGE = { APPROVED:'badge-success', PENDING:'badge-warning', REJECTED:'badge-danger' };

function Stars({ rating }) {
  return (
    <div style={{display:'flex',gap:2}}>
      {[1,2,3,4,5].map(i => (
        <i key={i} className={`ti ${i<=rating ? 'ti-star-filled' : 'ti-star'}`}
          style={{fontSize:14, color: i<=rating ? 'var(--gold)' : 'var(--border2)'}}></i>
      ))}
    </div>
  );
}

export default function ReviewsPage() {
  const toast = useToast();
  const [items, setItems] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusF, setStatusF] = useState('all');
  const [ratingF, setRatingF] = useState('all');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const filter = {};
      if (search) filter.search = search;
      if (statusF !== 'all') filter.status = statusF;
      if (ratingF !== 'all') filter.minRating = Number(ratingF);
      const data = await gql(REVIEWS_LIST, { filter, pagination: { page, pageSize } });
      setItems(data.reviews.items);
      setTotalCount(data.reviews.pageInfo.totalCount);
    } catch (err) {
      toast(err.message, 'danger');
    } finally {
      setLoading(false);
    }
  }, [search, statusF, ratingF, page]);

  useEffect(() => { load(); }, [load]);

  async function quickAction(id, status) {
    try { await gql(MODERATE_REVIEW, { id, status }); toast(`Review ${status.toLowerCase()}`); load(); }
    catch (err) { toast(err.message, 'danger'); }
  }
  async function del(id) {
    if (!confirm('Delete this review?')) return;
    try { await gql(DELETE_REVIEW, { id }); toast('Review deleted', 'danger'); load(); }
    catch (err) { toast(err.message, 'danger'); }
  }

  const pending = items.filter(r=>r.status==='PENDING').length;
  const approved = items.filter(r=>r.status==='APPROVED').length;
  const avgRating = items.length ? (items.reduce((s,r)=>s+r.rating,0)/items.length).toFixed(1) : '0.0';

  return (
    <div>
      <div className="page-header">
        <div><h1>Reviews & Ratings</h1><p>Moderate property reviews before they go live</p></div>
      </div>

      <div className="grid-4 mb-20">
        {[
          {label:'Total (this page)', val:totalCount,      icon:'ti-message-circle', color:'si-blue' },
          {label:'Pending (page)',    val:pending,          icon:'ti-clock',          color:'si-gold' },
          {label:'Approved (page)',   val:approved,         icon:'ti-circle-check',   color:'si-green'},
          {label:'Avg Rating (page)', val:avgRating+'★',    icon:'ti-star',           color:'si-rose' },
        ].map(s => (
          <div className="stat-card" key={s.label}>
            <div className="stat-card-top"><div className={`stat-icon ${s.color}`}><i className={`ti ${s.icon}`}></i></div></div>
            <div className="stat-num">{s.val}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="search-filter-bar">
        <div className="input-icon-wrap" style={{flex:1,maxWidth:320}}>
          <i className="ti ti-search"></i>
          <input className="form-control" placeholder="Search review content…" value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/>
        </div>
        <select className="form-control" style={{width:150}} value={statusF} onChange={e=>{setStatusF(e.target.value);setPage(1);}}>
          <option value="all">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <select className="form-control" style={{width:130}} value={ratingF} onChange={e=>{setRatingF(e.target.value);setPage(1);}}>
          <option value="all">All Ratings</option>
          {[5,4,3,2,1].map(r=><option key={r} value={r}>{r}+ Stars</option>)}
        </select>
      </div>

      <div style={{display:'flex',flexDirection:'column',gap:12}}>
        {loading && <div className="card"><div className="empty-state"><i className="ti ti-loader-2" style={{animation:'spin 1s linear infinite'}}></i><p>Loading…</p></div></div>}
        {!loading && items.length===0 && <div className="card"><div className="empty-state"><i className="ti ti-message-off"></i><p>No reviews found</p></div></div>}
        {!loading && items.map(r => (
          <div className="card" key={r.id}>
            <div className="card-body" style={{padding:'16px 20px'}}>
              <div style={{display:'flex',gap:16,flexWrap:'wrap'}}>
                <div style={{flex:1,minWidth:280}}>
                  <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:10}}>
                    <div className="avatar avatar-md av-primary">{r.user.name.charAt(0)}</div>
                    <div>
                      <div style={{fontWeight:700,fontSize:14}}>{r.user.name}</div>
                      <div style={{fontSize:12,color:'var(--text3)'}}>{new Date(r.createdAt).toLocaleDateString()}</div>
                    </div>
                    <Stars rating={r.rating}/>
                    <span style={{fontSize:11,color:'var(--text3)',marginLeft:'auto'}}>{r.rating}/5</span>
                  </div>
                  <div style={{fontSize:13,color:'var(--text2)',lineHeight:1.7,fontStyle:'italic',marginBottom:10}}>
                    "{r.body}"
                  </div>
                  <div style={{display:'flex',alignItems:'center',gap:6,fontSize:12,color:'var(--text3)'}}>
                    <i className="ti ti-building" style={{fontSize:13}}></i>
                    <span style={{fontWeight:600,color:'var(--text2)'}}>{r.property.title}</span>
                  </div>
                </div>
                <div style={{display:'flex',flexDirection:'column',gap:8,alignItems:'flex-end',justifyContent:'space-between',minWidth:140}}>
                  <span className={`badge ${STATUS_BADGE[r.status]}`}>{r.status}</span>
                  <div style={{display:'flex',gap:6,flexWrap:'wrap',justifyContent:'flex-end'}}>
                    {r.status==='PENDING' && (
                      <>
                        <button className="btn btn-success btn-sm" onClick={()=>quickAction(r.id,'APPROVED')}><i className="ti ti-check"></i> Approve</button>
                        <button className="btn btn-danger btn-sm" onClick={()=>quickAction(r.id,'REJECTED')}><i className="ti ti-x"></i> Reject</button>
                      </>
                    )}
                    <button className="btn btn-ghost btn-sm btn-icon" style={{color:'var(--danger)'}} onClick={()=>del(r.id)}><i className="ti ti-trash"></i></button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card-footer" style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginTop:12}}>
        <span className="text-muted">Showing {items.length} of {totalCount} reviews</span>
        <div style={{display:'flex',gap:6}}>
          <button className="btn btn-outline btn-sm" disabled={page===1} onClick={()=>setPage(p=>p-1)}>← Prev</button>
          <button className="btn btn-primary btn-sm">{page}</button>
          <button className="btn btn-outline btn-sm" disabled={page*pageSize>=totalCount} onClick={()=>setPage(p=>p+1)}>Next →</button>
        </div>
      </div>
    </div>
  );
}
