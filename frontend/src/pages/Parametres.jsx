import { useState, useEffect } from 'react';
import axios from 'axios';

const API  = 'http://localhost:8000/api';
const auth = () => ({ Authorization: `Bearer ${JSON.parse(localStorage.getItem('saferoad_user') || '{}').token}` });
const user = () => JSON.parse(localStorage.getItem('saferoad_user') || '{}');
const toArray = d => Array.isArray(d) ? d : d?.results || [];

function Toggle({ on, onToggle }) {
  return (
    <button onClick={onToggle} style={{
      width:34, height:18, borderRadius:9,
      background: on ? 'var(--green)' : 'var(--border)',
      border:'none', cursor:'pointer', position:'relative', flexShrink:0, transition:'background 0.2s',
    }}>
      <div style={{ width:14, height:14, borderRadius:'50%', background:'white', position:'absolute', top:2, left: on ? 18 : 2, transition:'left 0.2s' }}/>
    </button>
  );
}

function Section({ title, sub, children }) {
  return (
    <div className="card">
      <div style={{ marginBottom:16, paddingBottom:12, borderBottom:'1px solid var(--border)' }}>
        <div style={{ fontSize:13, fontWeight:600, color:'var(--text-primary)' }}>{title}</div>
        {sub && <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>{sub}</div>}
      </div>
      {children}
    </div>
  );
}

export default function Parametres() {
  const u = user();
  const [users,    setUsers]    = useState([]);
  const [cameras,  setCameras]  = useState([]);
  const [newUser,  setNewUser]  = useState({ username:'', email:'', password:'', role:'operateur', actif:true });
  const [newCam,   setNewCam]   = useState({ nom:'', localisation:'', url:'' });
  const [editCam,  setEditCam]  = useState(null);
  const [stockage, setStockage] = useState({
    dossier:'/media/captures/', retention:'90 jours', auto_suppression:'Activée',
    nb_fichiers: 0, espace_utilise: '0 Mo',
  });
  const [toast, setToast] = useState(null);

  useEffect(() => {
    if (u.role !== 'admin') return;
    // Charger utilisateurs
    axios.get(`${API}/users/`, { headers: auth() })
      .then(r => setUsers(toArray(r.data)))
      .catch(() => {});
    // Charger caméras
    axios.get(`${API}/cameras/`, { headers: auth() })
      .then(r => setCameras(toArray(r.data)))
      .catch(() => {});
    // Charger infos stockage
    axios.get(`${API}/stockage/`, { headers: auth() })
      .then(r => setStockage(prev => ({ ...prev, ...r.data })))
      .catch(() => {});
  }, []);

  if (u.role !== 'admin') {
    return (
      <div className="card" style={{ textAlign:'center', padding:60 }}>
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" style={{ marginBottom:12 }}>
          <rect x="3" y="11" width="18" height="11" rx="2"/>
          <path d="M7 11V7a5 5 0 0110 0v4"/>
        </svg>
        <div style={{ fontSize:15, color:'var(--red)', fontWeight:600 }}>Accès réservé à l'Administrateur</div>
      </div>
    );
  }

  function notify(msg, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 2500);
  }

  // ── Utilisateurs ──────────────────────────────────────────
  async function addUser() {
    if (!newUser.username || !newUser.password) {
      notify('Identifiant et mot de passe requis', false); return;
    }
    try {
      const res = await axios.post(`${API}/users/`, {
        username:  newUser.username,
        email:     newUser.email,
        password:  newUser.password,
        role:      newUser.role,
        is_active: newUser.actif,
      }, { headers: auth() });
      setUsers(prev => [...prev, res.data]);
      setNewUser({ username:'', email:'', password:'', role:'operateur', actif:true });
      notify('Utilisateur créé !');
    } catch { notify('Erreur lors de la création', false); }
  }

  async function deleteUser(id) {
    try {
      await axios.delete(`${API}/users/${id}/`, { headers: auth() });
      setUsers(prev => prev.filter(u => u.id !== id));
      notify('Utilisateur supprimé');
    } catch { notify('Erreur lors de la suppression', false); }
  }

  async function resetMdp(id) {
    try {
      await axios.post(`${API}/users/${id}/reset-password/`,
        { password:'saferoad2024' }, { headers: auth() }
      );
      notify('Mot de passe réinitialisé → saferoad2024');
    } catch { notify('Erreur lors de la réinitialisation', false); }
  }

  // ── Caméras ───────────────────────────────────────────────
  async function addCamera() {
    if (!newCam.nom || !newCam.url) {
      notify('Nom et URL requis', false); return;
    }
    try {
      const res = await axios.post(`${API}/cameras/`, {
        nom:          newCam.nom,
        localisation: newCam.localisation,
        url_stream:   newCam.url,
        statut:       false,
        utilisee:     false,
      }, { headers: auth() });
      setCameras(prev => [...prev, res.data]);
      setNewCam({ nom:'', localisation:'', url:'' });
      notify('Caméra ajoutée !');
    } catch { notify("Erreur lors de l'ajout", false); }
  }

  async function deleteCamera(id) {
    try {
      await axios.delete(`${API}/cameras/${id}/`, { headers: auth() });
      setCameras(prev => prev.filter(c => c.id !== id));
      notify('Caméra supprimée');
    } catch { notify('Erreur lors de la suppression', false); }
  }

  async function toggleCamera(id) {
    const cam = cameras.find(c => c.id === id);
    try {
      const res = await axios.patch(`${API}/cameras/${id}/`,
        { statut: !cam.statut }, { headers: auth() }
      );
      setCameras(prev => prev.map(c => c.id === id ? res.data : c));
      notify('Statut caméra mis à jour');
    } catch { notify('Erreur', false); }
  }

  async function setUtilisee(id) {
    try {
      for (const cam of cameras) {
        await axios.patch(`${API}/cameras/${cam.id}/`,
          { utilisee: cam.id === id }, { headers: auth() }
        );
      }
      setCameras(prev => prev.map(c => ({ ...c, utilisee: c.id === id })));
      notify('Caméra définie pour la détection');
    } catch { notify('Erreur', false); }
  }

  async function saveEditCam() {
    try {
      const res = await axios.put(`${API}/cameras/${editCam.id}/`, {
        nom:          editCam.nom,
        localisation: editCam.localisation,
        url_stream:   editCam.url_stream,
        statut:       editCam.statut,
        utilisee:     editCam.utilisee,
      }, { headers: auth() });
      setCameras(prev => prev.map(c => c.id === editCam.id ? res.data : c));
      setEditCam(null);
      notify('Caméra modifiée');
    } catch { notify('Erreur lors de la modification', false); }
  }

  // ── Stockage ──────────────────────────────────────────────
  async function purgerCaptures() {
    try {
      await axios.post(`${API}/stockage/purger/`, {}, { headers: auth() });
      notify('Captures anciennes purgées');
      // Recharge les infos stockage
      const res = await axios.get(`${API}/stockage/`, { headers: auth() });
      setStockage(prev => ({ ...prev, ...res.data }));
    } catch { notify('Erreur lors de la purge', false); }
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
      <div className="page-title">Paramètres du système</div>

      {/* ===== CAMÉRAS ===== */}
      <Section title="Gestion des caméras" sub="Configuration des caméras IP connectées au système">
        <div style={{ overflowX:'auto', marginBottom:16 }}>
          <table>
            <thead><tr>
              <th>Nom</th><th>Localisation</th><th>URL RTSP</th>
              <th>Statut</th><th>Détection</th><th>Actions</th>
            </tr></thead>
            <tbody>
              {cameras.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign:'center', color:'var(--text-muted)', padding:20 }}>
                  Aucune caméra
                </td></tr>
              ) : cameras.map(cam => (
                <tr key={cam.id}>
                  <td style={{ fontWeight:500 }}>{cam.nom}</td>
                  <td style={{ fontSize:12, color:'var(--text-secondary)' }}>{cam.localisation}</td>
                  <td style={{ fontFamily:'monospace', fontSize:10, color:'var(--text-muted)' }}>{cam.url_stream}</td>
                  <td><span className={`badge ${cam.statut ? 'badge-green' : 'badge-gray'}`}>
                    {cam.statut ? 'Active' : 'Inactive'}
                  </span></td>
                  <td>
                    {cam.utilisee
                      ? <span className="badge badge-green">Sélectionnée</span>
                      : <button className="btn btn-neutral" style={{ fontSize:11, padding:'3px 8px' }} onClick={() => setUtilisee(cam.id)}>
                          Définir
                        </button>}
                  </td>
                  <td>
                    <div style={{ display:'flex', gap:5 }}>
                      <button className="btn btn-neutral" style={{ fontSize:11, padding:'3px 8px' }} onClick={() => toggleCamera(cam.id)}>
                        {cam.statut ? 'Désactiver' : 'Activer'}
                      </button>
                      <button className="btn btn-neutral" style={{ fontSize:11, padding:'3px 8px' }} onClick={() => setEditCam({ ...cam })}>
                        Modifier
                      </button>
                      <button className="btn btn-danger" style={{ fontSize:11, padding:'3px 8px' }} onClick={() => deleteCamera(cam.id)}>
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ borderTop:'1px solid var(--border)', paddingTop:14 }}>
          <div style={{ fontSize:11, fontWeight:600, color:'var(--text-muted)', marginBottom:10, textTransform:'uppercase', letterSpacing:0.4 }}>
            Ajouter une caméra
          </div>
          <div className="grid-3" style={{ marginBottom:12 }}>
            <div className="field">
              <label className="field-label">Nom</label>
              <input placeholder="Caméra 05" value={newCam.nom} onChange={e => setNewCam({ ...newCam, nom:e.target.value })}/>
            </div>
            <div className="field">
              <label className="field-label">Localisation</label>
              <input placeholder="Quartier, Ville" value={newCam.localisation} onChange={e => setNewCam({ ...newCam, localisation:e.target.value })}/>
            </div>
            <div className="field">
              <label className="field-label">URL RTSP</label>
              <input placeholder="rtsp://192.168.x.x:554/stream" value={newCam.url} onChange={e => setNewCam({ ...newCam, url:e.target.value })}/>
            </div>
          </div>
          <button className="btn btn-success" onClick={addCamera}>Ajouter la caméra</button>
        </div>
      </Section>

      {/* ===== UTILISATEURS ===== */}
      <Section title="Gestion des utilisateurs" sub="Rôles disponibles : Administrateur et Opérateur">
        <table style={{ marginBottom:20 }}>
          <thead><tr>
            <th>Identifiant</th><th>Email</th><th>Rôle</th><th>Statut</th><th>Actions</th>
          </tr></thead>
          <tbody>
            {users.length === 0 ? (
              <tr><td colSpan={5} style={{ textAlign:'center', color:'var(--text-muted)', padding:20 }}>
                Aucun utilisateur
              </td></tr>
            ) : users.map(u => (
              <tr key={u.id}>
                <td style={{ fontWeight:500 }}>{u.username}</td>
                <td style={{ fontSize:12, color:'var(--text-secondary)' }}>{u.email}</td>
                <td><span className={`badge ${u.role === 'admin' ? 'badge-orange' : 'badge-blue'}`}>
                  {u.role === 'admin' ? 'Administrateur' : 'Opérateur'}
                </span></td>
                <td><span className={`badge ${u.is_active ? 'badge-green' : 'badge-gray'}`}>
                  {u.is_active ? 'Actif' : 'Inactif'}
                </span></td>
                <td>
                  <div style={{ display:'flex', gap:5 }}>
                    <button className="btn btn-neutral" style={{ fontSize:11, padding:'3px 8px' }} onClick={() => resetMdp(u.id)}>
                      Réinit. MDP
                    </button>
                    <button className="btn btn-danger" style={{ fontSize:11, padding:'3px 8px' }}
                      onClick={() => deleteUser(u.id)}
                      disabled={u.username === user().username}>
                      Supprimer
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ borderTop:'1px solid var(--border)', paddingTop:14 }}>
          <div style={{ fontSize:11, fontWeight:600, color:'var(--text-muted)', marginBottom:10, textTransform:'uppercase', letterSpacing:0.4 }}>
            Créer un utilisateur
          </div>
          <div className="grid-3" style={{ marginBottom:12 }}>
            <div className="field">
              <label className="field-label">Identifiant</label>
              <input placeholder="operateur3" value={newUser.username} onChange={e => setNewUser({ ...newUser, username:e.target.value })}/>
            </div>
            <div className="field">
              <label className="field-label">Email</label>
              <input type="email" placeholder="email@saferoad.bj" value={newUser.email} onChange={e => setNewUser({ ...newUser, email:e.target.value })}/>
            </div>
            <div className="field">
              <label className="field-label">Mot de passe</label>
              <input type="password" placeholder="••••••••" value={newUser.password} onChange={e => setNewUser({ ...newUser, password:e.target.value })}/>
            </div>
          </div>
          <div className="grid-2" style={{ marginBottom:14 }}>
            <div className="field">
              <label className="field-label">Rôle</label>
              <select value={newUser.role} onChange={e => setNewUser({ ...newUser, role:e.target.value })}>
                <option value="operateur">Opérateur</option>
                <option value="admin">Administrateur</option>
              </select>
            </div>
            <div className="field">
              <label className="field-label">Statut initial</label>
              <select value={newUser.actif ? 'Actif' : 'Inactif'} onChange={e => setNewUser({ ...newUser, actif:e.target.value === 'Actif' })}>
                <option>Actif</option><option>Inactif</option>
              </select>
            </div>
          </div>
          <button className="btn btn-success" onClick={addUser}>Créer l'utilisateur</button>
        </div>
      </Section>

      {/* ===== STOCKAGE ===== */}
      <div className="field" style={{ marginBottom:14 }}>
        <label className="field-label">Dossier des captures</label>
        <div style={{ display:'flex', gap:8 }}>
          <input
            value={stockage.dossier || 'media/captures/'}
            readOnly
            style={{ fontFamily:'monospace', fontSize:12, opacity:0.7 }}
          />
          <button
            className="btn btn-neutral"
            style={{ whiteSpace:'nowrap' }}
            onClick={async () => {
              await axios.get(
                `${API}/stockage/?action=parcourir`,
                { headers: auth() }
              );
              notify('Dossier ouvert !');
            }}
          >
            Parcourir
          </button>
        </div>
        <div style={{ fontSize:10, color:'var(--text-muted)', marginTop:4 }}>
          Captures sauvegardées automatiquement à chaque infraction détectée
        </div>
      </div>
      {/* Modal modification caméra */}
      {editCam && (
        <div className="modal-overlay" onClick={() => setEditCam(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
              <div style={{ fontSize:14, fontWeight:600 }}>Modifier — {editCam.nom}</div>
              <button onClick={() => setEditCam(null)} style={{ background:'none', border:'none', color:'var(--text-secondary)', cursor:'pointer', fontSize:20 }}>×</button>
            </div>
            {[['Nom','nom','Caméra 01'],['Localisation','localisation','Quartier, Ville'],['URL RTSP','url_stream','rtsp://...']].map(([label, key, ph]) => (
              <div key={key} className="field" style={{ marginBottom:12 }}>
                <label className="field-label">{label}</label>
                <input placeholder={ph} value={editCam[key] || ''} onChange={e => setEditCam({ ...editCam, [key]:e.target.value })}/>
              </div>
            ))}
            <div style={{ display:'flex', gap:10, marginTop:16 }}>
              <button className="btn btn-success" style={{ flex:1, justifyContent:'center' }} onClick={saveEditCam}>Enregistrer</button>
              <button className="btn btn-neutral" style={{ flex:1, justifyContent:'center' }} onClick={() => setEditCam(null)}>Annuler</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" style={{
          background:  toast.ok ? 'var(--green-light)' : 'var(--red-light)',
          color:       toast.ok ? 'var(--green-text)'  : 'var(--red-text)',
          borderColor: toast.ok ? 'var(--green-border)': 'var(--red-border)',
        }}>{toast.msg}</div>
      )}
    </div>
  );
}