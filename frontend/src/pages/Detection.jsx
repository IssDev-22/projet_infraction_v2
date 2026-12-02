import { useRef, useState, useEffect } from 'react';
import Webcam from 'react-webcam';
import axios from 'axios';
import Hls from 'hls.js';



const API  = 'http://localhost:8000/api';
const auth = () => ({ Authorization: `Bearer ${JSON.parse(localStorage.getItem('saferoad_user') || '{}').token}` });

const DOC_LABELS = {
  assurance: 'Assurance',
  vt:        'Visite technique',
  tvm:       'TVM',
};  



function DocStatus({ val }) {
  const ok = val === 'valide';
  return (
    <span className={`badge ${ok ? 'badge-green' : 'badge-red'}`}>
      {ok ? 'Valide' : 'Expiré'}
    </span>
  );
}

export default function Detection() {
  const webcamRef   = useRef(null);
  const videoRef = useRef(null);
  const intervalRef = useRef(null);
  const [active,       setActive]       = useState(false);
  const [result,       setResult]       = useState(null);
  const [log,          setLog]          = useState([]);
  const [lastCapture,  setLastCapture]  = useState(null);
  const [loading,      setLoading]      = useState(false);
  const [cameraActive, setCameraActive] = useState(null);

  const [frameCount,  setFrameCount]  = useState(0);
  const [analyseTime, setAnalyseTime] = useState(null);
  const [enAnalyse,   setEnAnalyse]   = useState(false);

  // Vérifie si une caméra IP est configurée et active
  useEffect(() => {
    axios.get(`${API}/cameras/`, { headers: auth() })
      .then(r => {
        const cameras = Array.isArray(r.data) ? r.data : r.data.results || [];
        const active  = cameras.find(c => c.utilisee && c.statut);
        if (active) setCameraActive(active);
      })
      .catch(() => {});
  }, []);

    useEffect(() => {
    if (!cameraActive || !videoRef.current) return;

    const video = videoRef.current;

    if (Hls.isSupported()) {
      const hls = new Hls({
        lowLatencyMode: true,
        liveSyncDurationCount: 1,
        maxBufferLength: 5,
      });

      hls.loadSource('http://localhost:8888/hikvision/index.m3u8');
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        console.log('✅ Manifest chargé');
        video.play().catch(err => {
          console.error('Erreur play:', err);
        });
      });

      hls.on(Hls.Events.ERROR, (event, data) => {
        console.error('❌ HLS Error:', data);
      });

      return () => {
        hls.destroy();
      };
    }

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = 'http://localhost:8888/hikvision/index.m3u8';

      video.addEventListener('loadedmetadata', () => {
        video.play();
      });
    }
  }, [cameraActive]);

  async function capture() {
    setEnAnalyse(true);
    setFrameCount(prev => prev + 1);
    const debut = Date.now();
    setLoading(true);

    try {
      let body = {};

      if (!cameraActive && webcamRef.current) {
        const image = webcamRef.current.getScreenshot();
        if (image) {
          setLastCapture(image);
          body = { image: image.split(',')[1] };
        }
      }

      const res = await axios.post(
        `${API}/infractions/analyser/`,
        body,
        { headers: auth() }
      );

      const r = res.data;
      setResult(r);
      setAnalyseTime(Date.now() - debut);

      // Capture depuis backend (Hikvision)
      if (r.capture_url) {
        setLastCapture(r.capture_url);
      }

      if (r.infraction_detectee) {
        setLog(prev => [{
          id:          Date.now(),
          type:        r.infractions_types?.[0] || 'Infraction',
          plaque:      r.plaque || 'Non lue',
          heure:       new Date().toLocaleTimeString('fr-FR'),
          auto_valide: r.auto_valide,
        }, ...prev].slice(0, 20));
      }
    } catch(e) {
      console.error('[Detection]', e);
    } finally {
      setLoading(false);
      setEnAnalyse(false);
    }
  }
  function startDetection() {
    setActive(true);
    capture();
    intervalRef.current = setInterval(capture, 3000);
  }

  function stopDetection() {
    setActive(false);
    clearInterval(intervalRef.current);
  }

  useEffect(() => () => clearInterval(intervalRef.current), []);

  return (
    <div>
      <div className="page-title">Détection en temps réel</div>

      <div style={{
        display:'grid',
        gridTemplateColumns:'minmax(0,1.1fr) minmax(0,1fr)',
        gap:16, marginBottom:16,
      }} className="detection-grid">

        {/* ── Zone caméra ── */}
        <div className="card">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <div style={{ fontSize:13, fontWeight:600, color:'var(--text-primary)' }}>
              Flux caméra
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:6 }}>
              <div style={{
                width:7, height:7, borderRadius:'50%',
                background: active ? 'var(--green)' : 'var(--red)',
                boxShadow:  active ? '0 0 6px var(--green)' : 'none',
              }}/>
              <span style={{ fontSize:11, fontWeight:600, color: active ? 'var(--green)' : 'var(--red)' }}>
                {active ? 'Actif' : 'Inactif'}
              </span>
            </div>
          </div>

          {/* Affichage flux vidéo */}
          {cameraActive ? (
            /* Flux HLS depuis MediaMTX */
            <div style={{ position:'relative', width:'100%', borderRadius:8, overflow:'hidden', background:'#0a140a', aspectRatio:'16/9' }}>
              <video
                ref={videoRef}
                autoPlay
                muted
                playsInline
                controls={false}
                style={{
                  width:'100%',
                  height:'100%',
                  objectFit:'cover'
                }} 
             
              />
              {/* Badge EN DIRECT */}
              <div style={{
                position:'absolute', top:8, left:8,
                background:'rgba(239,68,68,0.85)',
                color:'white', fontSize:10, fontWeight:600,
                padding:'2px 8px', borderRadius:4,
                display:'flex', alignItems:'center', gap:5,
              }}>
                {active && <div style={{
                  width:5, height:5, borderRadius:'50%',
                  background:'white', animation:'pulse 1.5s infinite'
                }}/>}
                {active ? 'EN DIRECT' : 'EN PAUSE'}
              </div>
              {/* Info caméra */}
              <div style={{
                position:'absolute', bottom:8, left:8,
                background:'rgba(0,0,0,0.65)',
                color:'white', fontSize:10,
                padding:'3px 8px', borderRadius:4,
              }}>
                {cameraActive.nom} · Hikvision DS-2CD1143G0-I · 4MP
              </div>
            </div>
          ) : (
            /* Webcam fallback si pas de caméra IP */
            <Webcam
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              style={{
                width:'100%', borderRadius:8,
                border:'1px solid var(--border)',
                background:'#0a0c12', display:'block'
              }}
              videoConstraints={{ facingMode:'user' }}
            />
          )}

          {/* Boutons démarrer/arrêter */}
          <div style={{ display:'flex', gap:10, marginTop:12 }}>
            {!active ? (
              <button
                className="btn btn-success"
                style={{ flex:1, justifyContent:'center' }}
                onClick={startDetection}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7z"/>
                </svg>
                Démarrer la détection
              </button>
            ) : (
              <button
                className="btn btn-danger"
                style={{ flex:1, justifyContent:'center' }}
                onClick={stopDetection}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="6" y="6" width="12" height="12"/>
                </svg>
                Arrêter
              </button>
            )}
          </div>

          {/* ← AJOUTE ICI — Indicateur analyse */}
          {active && (
            <div style={{
              marginTop:8, padding:'8px 12px',
              background:'var(--bg-hover)', borderRadius:6,
              display:'flex', justifyContent:'space-between', alignItems:'center',
            }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <div style={{
                  width:8, height:8, borderRadius:'50%',
                  background:    enAnalyse ? 'var(--orange)' : 'var(--green)',
                  boxShadow:     enAnalyse ? '0 0 6px var(--orange)' : '0 0 6px var(--green)',
                  animation:     enAnalyse ? 'pulse 0.5s infinite' : 'none',
                }}/>
                <span style={{ fontSize:11, color:'var(--text-secondary)' }}>
                  {enAnalyse ? 'Analyse en cours...' : 'En attente prochaine frame'}
                </span>
              </div>
              <div style={{ display:'flex', gap:12 }}>
                <span style={{ fontSize:11, color:'var(--text-muted)' }}>
                  {frameCount} frame{frameCount > 1 ? 's' : ''} analysée{frameCount > 1 ? 's' : ''}
                </span>
                {analyseTime && (
                  <span style={{ fontSize:11, color:'var(--text-muted)' }}>
                    {analyseTime}ms
                  </span>
                )}
              </div>
            </div>
          )}


     {/* ← AJOUTE ICI — Indicateur analyse */}
          {active && (
            <div style={{
              marginTop:8, padding:'8px 12px',
              background:'var(--bg-hover)', borderRadius:6,
              display:'flex', justifyContent:'space-between', alignItems:'center',
            }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <div style={{
                  width:8, height:8, borderRadius:'50%',
                  background:    enAnalyse ? 'var(--orange)' : 'var(--green)',
                  boxShadow:     enAnalyse ? '0 0 6px var(--orange)' : '0 0 6px var(--green)',
                  animation:     enAnalyse ? 'pulse 0.5s infinite' : 'none',
                }}/>
                <span style={{ fontSize:11, color:'var(--text-secondary)' }}>
                  {enAnalyse ? 'Analyse en cours...' : 'En attente prochaine frame'}
                </span>
              </div>
              <div style={{ display:'flex', gap:12 }}>
                <span style={{ fontSize:11, color:'var(--text-muted)' }}>
                  {frameCount} frame{frameCount > 1 ? 's' : ''} analysée{frameCount > 1 ? 's' : ''}
                </span>
                {analyseTime && (
                  <span style={{ fontSize:11, color:'var(--text-muted)' }}>
                    {analyseTime}ms
                  </span>
                )}
              </div>
            </div>
          )}

          {/* ← AJOUTE ICI — Plaque lue visible */}
          {active && result && (
            <div style={{
              marginTop:8, padding:'8px 12px',
              background:'var(--bg-hover)', borderRadius:6,
              display:'flex', justifyContent:'space-between', alignItems:'center',
            }}>
              <div>
                <div style={{ fontSize:10, color:'var(--text-muted)', marginBottom:3 }}>
                  LECTURE OCR
                </div>
                <span className="plate">
                  🇧🇯 {result.plaque || 'Aucune plaque détectée'}
                </span>
              </div>
              <div style={{ textAlign:'right' }}>
                {result.plaque && result.papiers && (
                  <span style={{ fontSize:11, color:'var(--green)', fontWeight:600 }}>
                    ✅ Véhicule identifié
                  </span>
                )}
                {result.plaque && !result.papiers && (
                  <span style={{ fontSize:11, color:'var(--orange)' }}>
                    ⚠️ Non trouvé en base
                  </span>
                )}
                {!result.plaque && (
                  <span style={{ fontSize:11, color:'var(--text-muted)' }}>
                    En attente de lecture...
                  </span>
                )}
              </div>
            </div>
          )}
 


          {/* Dernière capture */}
          {lastCapture && (
            <div style={{ marginTop:12 }}>
              <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:6 }}>
                Dernière capture analysée
              </div>
              <img
                src={lastCapture}
                alt="Capture"
                style={{
                  width:'100%', borderRadius:6,
                  opacity:0.85, display:'block',
                  border:'1px solid var(--border)'
                }}
                onError={e => e.target.style.display = 'none'}
              />
            </div>
          )}
        </div>

        {/* ── Résultats ── */}
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>

          {/* Analyse comportementale */}
          <div className="card">
            <div style={{ fontSize:13, fontWeight:600, marginBottom:12, color:'var(--text-primary)' }}>
              Analyse comportementale
            </div>
            {loading && (
              <div style={{ color:'var(--text-muted)', fontSize:12 }}>
                Analyse en cours...
              </div>
            )}
            {result && !loading && (
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <span style={{ fontSize:12, color:'var(--text-secondary)' }}>
                    Ceinture de sécurité
                  </span>
                  {result.ceinture === 'absente'
                    ? <span className="badge badge-red">Non portée</span>
                    : <span className="badge badge-green">Portée</span>}
                </div>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <span style={{ fontSize:12, color:'var(--text-secondary)' }}>
                    Téléphone au volant
                  </span>
                  {result.telephone === 'detecte'
                    ? <span className="badge badge-red">Détecté</span>
                    : <span className="badge badge-green">Non détecté</span>}
                </div>
                {result.confiance_comportemental !== undefined && (
                  <div>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                      <span style={{ fontSize:11, color:'var(--text-muted)' }}>
                        Score de confiance
                      </span>
                      <span style={{ fontSize:11, fontWeight:600, color:'var(--green)' }}>
                        {Math.round((result.confiance_comportemental || 0) * 100)}%
                      </span>
                    </div>
                    <div className="bar-wrap">
                      <div className="bar-fill" style={{
                        width:`${(result.confiance_comportemental || 0) * 100}%`,
                        background: (result.confiance_comportemental || 0) >= 0.75
                          ? 'var(--green)' : 'var(--orange)',
                      }}/>
                    </div>
                  </div>
                )}
                <div style={{
                  display:'flex', justifyContent:'space-between', alignItems:'center',
                  paddingTop:8, borderTop:'1px solid var(--border)'
                }}>
                  <span style={{ fontSize:11, color:'var(--text-muted)' }}>Validation</span>
                  {result.auto_valide
                    ? <span className="badge badge-green">Automatique</span>
                    : <span className="badge badge-blue">En attente</span>}
                </div>
              </div>
            )}
            {!result && !loading && (
              <div style={{ color:'var(--text-muted)', fontSize:12 }}>
                En attente de détection...
              </div>
            )}
          </div>

          {/* Vérification administrative */}
          <div className="card">
            <div style={{ fontSize:13, fontWeight:600, marginBottom:12, color:'var(--text-primary)' }}>
              Vérification administrative
            </div>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
              <span style={{ fontSize:12, color:'var(--text-muted)' }}>Plaque détectée</span>
              <span className="plate">🇧🇯 {result?.plaque || '---'}</span>
            </div>
            {result?.papiers ? (
              Object.entries(DOC_LABELS).map(([key, label]) => (
                <div key={key} style={{
                  display:'flex', justifyContent:'space-between', alignItems:'center',
                  padding:'6px 0', borderBottom:'1px solid var(--border)'
                }}>
                  <span style={{ fontSize:12, color:'var(--text-secondary)' }}>{label}</span>
                  <DocStatus val={result.papiers[key]} />
                </div>
              ))
            ) : (
              <div style={{ fontSize:12, color:'var(--text-muted)' }}>
                {result?.plaque ? 'Véhicule non trouvé' : 'En attente de lecture...'}
              </div>
            )}
            {result?.proprietaire && (
              <div style={{ marginTop:10, padding:'8px 10px', background:'var(--bg-hover)', borderRadius:6 }}>
                <div style={{ fontSize:12, fontWeight:600, color:'var(--text-primary)' }}>
                  {result.proprietaire}
                </div>
                <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>
                  {result.telephone_proprietaire}
                </div>
              </div>
            )}
          </div>

          {/* Notification SMS */}
          <div className="card">
            <div style={{ fontSize:13, fontWeight:600, marginBottom:10, color:'var(--text-primary)' }}>
              Notification SMS
            </div>
            {result?.sms_envoye === true  && (
              <div style={{ fontSize:12, color:'var(--green)', fontWeight:500 }}>
                SMS envoyé au propriétaire
              </div>
            )}
            {result?.sms_envoye === false && (
              <div style={{ fontSize:12, color:'var(--red)', fontWeight:500 }}>
                Échec d'envoi SMS
              </div>
            )}
            {!result && (
              <div style={{ fontSize:12, color:'var(--text-muted)' }}>En attente...</div>
            )}
          </div>

          {/* Source vidéo */}
          <div className="card">
            <div style={{ fontSize:13, fontWeight:600, marginBottom:10, color:'var(--text-primary)' }}>
              Source vidéo
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <div style={{
                width:8, height:8, borderRadius:'50%',
                background: result?.source_video?.includes('MediaMTX')
                  ? 'var(--green)' : cameraActive ? 'var(--green)' : 'var(--orange)',
                boxShadow: (result?.source_video?.includes('MediaMTX') || cameraActive)
                  ? '0 0 6px var(--green)' : 'none',
              }}/>
              <span style={{ fontSize:12, color:'var(--text-secondary)' }}>
                {result?.source_video || (cameraActive ? `MediaMTX (${cameraActive.nom})` : 'Webcam')}
              </span>
            </div>
            {cameraActive && (
              <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:6 }}>
                Flux Hikvision DS-2CD1143G0-I · 4MP
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Log session */}
      <div className="card">
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
          <div style={{ fontSize:13, fontWeight:600, color:'var(--text-primary)' }}>
            Log de session
          </div>
          <span style={{ fontSize:11, color:'var(--text-muted)' }}>
            {log.length} détection(s)
          </span>
        </div>
        {log.length === 0 ? (
          <div style={{ fontSize:12, color:'var(--text-muted)', textAlign:'center', padding:20 }}>
            Aucune infraction détectée dans cette session.
          </div>
        ) : (
          <div style={{ overflowX:'auto' }}>
            <table>
              <thead><tr>
                <th>Type</th><th>Plaque</th><th>Validation</th><th>Heure</th>
              </tr></thead>
              <tbody>
                {log.map(l => (
                  <tr key={l.id}>
                    <td><span className="badge badge-red">{l.type}</span></td>
                    <td><span className="plate">🇧🇯 {l.plaque}</span></td>
                    <td>
                      {l.auto_valide
                        ? <span className="badge badge-green">Automatique</span>
                        : <span className="badge badge-blue">Manuel</span>}
                    </td>
                    <td style={{ fontSize:11, color:'var(--text-muted)' }}>{l.heure}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <style>{`
        @media (max-width: 768px) {
          .detection-grid { grid-template-columns: 1fr !important; }
        }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }
      `}</style>
    </div>
  );
}