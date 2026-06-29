import { useState, useMemo } from 'react';
import { REVIEWS } from '../data/data.js';
import { useToast } from '../context/AppContext.jsx';

const STATUS_BADGE = { approved:'badge-success', pending:'badge-warning', rejected:'badge-danger' };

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

function ReviewModal({ review, onClose, onSave }) {
  const [status, setStatus] = useState(review.status);
  return (
    <div className="modal-overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">Review Details</span>
          <button className="modal-close" onClick={onClose}><i className="ti ti-x"></i></button>
        </div>
        <div className="modal-body">
          <div style={{background:'var(--bg)',borderRadius:'var(--radius-sm)',padding:16,marginBottom:16}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:10}}>
              <div>
                <div style={{fontWeight:700,fontSize:15}}>{review.user}</div>
                <div style={{fontSize:12,color:'var(--text3)',marginTop:2}}>{review.date}</div>
              </div>
              <Stars rating={review.rating}/>
            </div>
            <div style={{fontSize:13,color:'var(--text2)',lineHeight:1.6,fontStyle:'italic'}}>"{review.text}"</div>
          </div>
          <div style={{marginBottom:14}}>
            <div style={{fontSize:12,fontWeight:600,color:'var(--text3)',marginBottom:4}}>PROPERTY</div>
            <div style={{fontWeight:600}}>{review.property}</div>
          </div>
          <div className="form-group">
            <label className="form-label">Update Status</label>
            <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
              {['approved','pending','rejected'].map(s => (
                <button key={s} className={`btn ${status===s ? 'btn-primary' : 'btn-outline'} btn-sm`} onClick={()=>setStatus(s)}>
                  {s.charAt(0).toUpperCase()+s.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={()=>onSave({...review,status})}>Update Status</button>
        </div>
      </div>
    </div>
  );
}

export default function ReviewsPage() {
  const toast = useToast();
  const [reviews, setReviews] = useState(REVIEWS);
  const [search, setSearch] = useState('');
  const [statusF, setStatusF] = useState('all');
  const [ratingF, setRatingF] = useState('all');
  const [modal, setModal] = useState(null);

  const filtered = useMemo(() => reviews.filter(r => {
    const q = search.toLowerCase();
    const matchQ = !q || r.property.toLowerCase().includes(q) || r.user.toLowerCase().includes(q) || r.text.toLowerCase().includes(q);
    const matchS = statusF==='all' || r.status===statusF;
    const matchR = ratingF==='all' || r.rating===Number(ratingF);
    return matchQ && matchS && matchR;
  }), [reviews, search, statusF, ratingF]);

  function save(updated) {
    setReviews(r => r.map(x => x.id===updated.id ? updated : x));
    toast(`Review ${updated.status}`);
    setModal(null);
  }

  function quickAction(id, status) {
    setReviews(r => r.map(x => x.id===id ? {...x,status} : x));
    toast(`Review ${status}`);
  }

  function del(id) {
    if (!confirm('Delete this review?')) return;
    setReviews(r => r.filter(x => x.id!==id));
    toast('Review deleted','danger');
  }

  const pending  = reviews.filter(r=>r.status==='pending').length;
  const approved = reviews.filter(r=>r.status==='approved').length;
  const rejected = reviews.filter(r=>r.status==='rejected').length;
  const avgRating = (reviews.reduce((s,r)=>s+r.rating,0)/reviews.length).toFixed(1);

  return (
    <div>
      <div className="page-header">
        <div><h1>Reviews & Ratings</h1><p>Moderate property reviews before they go live</p></div>
        <div className="page-header-actions">
          <button className="btn btn-outline btn-sm"><i className="ti ti-download"></i> Export</button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid-4 mb-20">
        {[
          {label:'Total Reviews',  val:reviews.length, icon:'ti-message-circle', color:'si-blue' },
          {label:'Pending',        val:pending,         icon:'ti-clock',          color:'si-gold' },
          {label:'Approved',       val:approved,        icon:'ti-circle-check',   color:'si-green'},
          {label:'Avg Rating',     val:avgRating+'★',   icon:'ti-star',           color:'si-rose' },
        ].map(s => (
          <div className="stat-card" key={s.label}>
            <div className="stat-card-top">
              <div className={`stat-icon ${s.color}`}><i className={`ti ${s.icon}`}></i></div>
            </div>
            <div className="stat-num">{s.val}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="search-filter-bar">
        <div className="input-icon-wrap" style={{flex:1,maxWidth:320}}>
          <i className="ti ti-search"></i>
          <input className="form-control" placeholder="Search property, user, content…" value={search} onChange={e=>setSearch(e.target.value)}/>
        </div>
        <select className="form-control" style={{width:150}} value={statusF} onChange={e=>setStatusF(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
        <select className="form-control" style={{width:130}} value={ratingF} onChange={e=>setRatingF(e.target.value)}>
          <option value="all">All Ratings</option>
          {[5,4,3,2,1].map(r=><option key={r} value={r}>{r} Stars</option>)}
        </select>
      </div>

      {/* Review Cards */}
      <div style={{display:'flex',flexDirection:'column',gap:12}}>
        {filtered.length===0 && <div className="card"><div className="empty-state"><i className="ti ti-message-off"></i><p>No reviews found</p></div></div>}
        {filtered.map(r => (
          <div className="card" key={r.id}>
            <div className="card-body" style={{padding:'16px 20px'}}>
              <div style={{display:'flex',gap:16,flexWrap:'wrap'}}>
                {/* Left */}
                <div style={{flex:1,minWidth:280}}>
                  <div style={{display:'flex',alignItems:'center',gap:12,marginBottom:10}}>
                    <div className="avatar avatar-md av-primary">{r.user.charAt(0)}</div>
                    <div>
                      <div style={{fontWeight:700,fontSize:14}}>{r.user}</div>
                      <div style={{fontSize:12,color:'var(--text3)'}}>{r.date}</div>
                    </div>
                    <Stars rating={r.rating}/>
                    <span style={{fontSize:11,color:'var(--text3)',marginLeft:'auto'}}>{r.rating}/5</span>
                  </div>
                  <div style={{fontSize:13,color:'var(--text2)',lineHeight:1.7,fontStyle:'italic',marginBottom:10}}>
                    "{r.text}"
                  </div>
                  <div style={{display:'flex',alignItems:'center',gap:6,fontSize:12,color:'var(--text3)'}}>
                    <i className="ti ti-building" style={{fontSize:13}}></i>
                    <span style={{fontWeight:600,color:'var(--text2)'}}>{r.property}</span>
                  </div>
                </div>

                {/* Right */}
                <div style={{display:'flex',flexDirection:'column',gap:8,alignItems:'flex-end',justifyContent:'space-between',minWidth:140}}>
                  <span className={`badge ${STATUS_BADGE[r.status]}`}>
                    {r.status.charAt(0).toUpperCase()+r.status.slice(1)}
                  </span>
                  <div style={{display:'flex',gap:6,flexWrap:'wrap',justifyContent:'flex-end'}}>
                    {r.status==='pending' && (
                      <>
                        <button className="btn btn-success btn-sm" onClick={()=>quickAction(r.id,'approved')}><i className="ti ti-check"></i> Approve</button>
                        <button className="btn btn-danger btn-sm" onClick={()=>quickAction(r.id,'rejected')}><i className="ti ti-x"></i> Reject</button>
                      </>
                    )}
                    <button className="btn btn-outline btn-sm" onClick={()=>setModal(r)}><i className="ti ti-eye"></i> View</button>
                    <button className="btn btn-ghost btn-sm btn-icon" style={{color:'var(--danger)'}} onClick={()=>del(r.id)}><i className="ti ti-trash"></i></button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modal && <ReviewModal review={modal} onClose={()=>setModal(null)} onSave={save}/>}
    </div>
  );
}
