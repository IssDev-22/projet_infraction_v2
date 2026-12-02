import { useState, useEffect } from 'react';
import axios from 'axios';

const API  = 'http://localhost:8000/api';
const auth = () => ({ Authorization: `Bearer ${JSON.parse(localStorage.getItem('saferoad_user') || '{}').token}` });

export default function Cameras() {
  const [cameras, setCameras] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API}/cameras/`, { headers: auth() })
      .then(r => {
        const data = Array.isArray(r.data) ? r.data : r.data.results || [];
        setCameras(data);
      })
      .catch(() => setCameras([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Skeleton />;

  return (
    <div>
      <div className="page-title">Surveillance caméras</div>

      {cameras.length === 0 ? (
        <div className="card" style={{ textAlign:'center', padding:60, color:'var(--text-muted)' }}>
          Aucune caméra configurée. Contactez l'administrateur.
        </div>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(280px, 1fr))', gap:16, marginBottom:20 }}>
          {cameras.map(cam => <CamCard key={cam.id} cam={cam} />)}
        </div>
      )}

      {/* Résumé */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr 2fr', gap:16 }}>
        <div className="card" style={{ textAlign:'center', padding:14 }}>
          <div style={{ fontSize:24, fontWeight:700, color:'var(--green)' }}>
            {cameras.filter(c => c.statut).length}
          </div>
          <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:3 }}>Caméras actives</div>
        </div>
        <div className="card" style={{ textAlign:'center', padding:14 }}>
          <div style={{ fontSize:24, fontWeight:700, color:'var(--text-secondary)' }}>
            {cameras.filter(c => !c.statut).length}
          </div>
          <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:3 }}>Hors ligne</div>
        </div>
        <div className="card" style={{ textAlign:'center', padding:14 }}>
          <div style={{ fontSize:24, fontWeight:700, color:'var(--blue)' }}>{cameras.length}</div>
          <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:3 }}>Total</div>
        </div>
        <div className="card" style={{ padding:14 }}>
          <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:6 }}>Caméra active pour la détection</div>
          {cameras.find(c => c.utilisee) ? (
            <div style={{ fontSize:13, fontWeight:600, color:'var(--green)' }}>
              {cameras.find(c => c.utilisee).nom} — {cameras.find(c => c.utilisee).localisation}
            </div>
          ) : (
            <div style={{ fontSize:13, color:'var(--red)' }}>Aucune caméra sélectionnée</div>
          )}
        </div>
      </div>

      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }`}</style>
    </div>
  );
}

function CamCard({ cam }) {
  return (
    <div className="card" style={{
      padding:0, overflow:'hidden',
      borderColor: cam.statut ? 'var(--green-border)' : 'var(--border)',
      transition:'border-color 0.2s',
    }}>
      <div style={{
        width:'100%', aspectRatio:'16/9',
        background: cam.statut ? '#0a140a' : 'var(--bg-hover)',
        display:'flex', alignItems:'center', justifyContent:'center',
        position:'relative',
      }}>
        <div style={{ textAlign:'center', color: cam.statut ? 'var(--green)' : 'var(--text-muted)' }}>
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" style={{ marginBottom:6 }}>
            <path d="M15 10l4.55-2.07A1 1 0 0121 8.82v6.36a1 1 0 01-1.45.89L15 14"/>
            <rect x="2" y="7" width="13" height="10" rx="2"/>
            {!cam.statut && <line x1="2" y1="2" x2="22" y2="22" stroke="var(--red)" strokeWidth="1.5"/>}
          </svg>
          <div style={{ fontSize:11 }}>{cam.statut ? 'Flux actif' : 'Hors ligne'}</div>
        </div>
        <div style={{
          position:'absolute', top:8, left:8,
          background: cam.statut ? 'rgba(239,68,68,0.15)' : 'rgba(100,100,100,0.2)',
          color:      cam.statut ? 'var(--red-text)'       : 'var(--text-muted)',
          border:`1px solid ${cam.statut ? 'var(--red-border)' : 'var(--border)'}`,
          fontSize:10, fontWeight:600, padding:'2px 8px', borderRadius:4,
          display:'flex', alignItems:'center', gap:5,
        }}>
          {cam.statut && <div style={{ width:5, height:5, borderRadius:'50%', background:'var(--red-text)', animation:'pulse 1.5s infinite' }}/>}
          {cam.statut ? 'EN DIRECT' : 'HORS LIGNE'}
        </div>
        {cam.utilisee && (
          <div style={{
            position:'absolute', top:8, right:8,
            background:'rgba(34,197,94,0.15)', color:'var(--green-text)',
            border:'1px solid var(--green-border)',
            fontSize:10, fontWeight:600, padding:'2px 8px', borderRadius:4,
          }}>
            Détection active
          </div>
        )}
      </div>
      <div style={{ padding:'12px 14px' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:4 }}>
          <div style={{ fontSize:13, fontWeight:600, color:'var(--text-primary)' }}>{cam.nom}</div>
          <span className={`badge ${cam.statut ? 'badge-green' : 'badge-gray'}`}>
            {cam.statut ? 'Active' : 'Inactive'}
          </span>
        </div>
        <div style={{ fontSize:11, color:'var(--text-secondary)', marginBottom:2 }}>{cam.localisation}</div>
        <div style={{ fontSize:10, color:'var(--text-muted)', fontFamily:'monospace' }}>{cam.url_stream}</div>
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div>
      <div className="page-title">Surveillance caméras</div>
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(280px, 1fr))', gap:16 }}>
        {[1,2,3,4].map(i => (
          <div key={i} className="card" style={{ padding:0, overflow:'hidden' }}>
            <div style={{ width:'100%', aspectRatio:'16/9', background:'var(--bg-hover)', animation:'shimmer 1.5s infinite' }}/>
            <div style={{ padding:'12px 14px' }}>
              <div style={{ height:14, width:'60%', background:'var(--bg-hover)', borderRadius:4, marginBottom:8 }}/>
              <div style={{ height:11, width:'80%', background:'var(--bg-hover)', borderRadius:4 }}/>
            </div>
          </div>
        ))}
      </div>
      <style>{`@keyframes shimmer { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>
    </div>
  );
}