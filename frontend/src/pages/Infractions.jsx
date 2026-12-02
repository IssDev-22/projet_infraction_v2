import { useEffect, useState } from 'react';
import axios from 'axios';

const API  = 'http://localhost:8000/api';
const auth = () => ({ Authorization: `Bearer ${JSON.parse(localStorage.getItem('saferoad_user') || '{}').token}` });
const toArray = d => Array.isArray(d) ? d : d?.results || [];

const TYPE_CFG = {
  ceinture:    { label:'Ceinture',     detail:'Non-port de ceinture',       badge:'badge-orange' },
  telephone:   { label:'Téléphone',    detail:'Usage téléphone au volant',  badge:'badge-blue'   },
  assurance:   { label:'Assurance',    detail:'Assurance expirée',           badge:'badge-red'    },
  vt:          { label:'Visite tech.', detail:'Contrôle technique invalide', badge:'badge-green'  },
  tvm:         { label:'TVM',          detail:'Taxe véhicule impayée',       badge:'badge-purple' },
};

export default function Infractions() {
  const [data,      setData]      = useState([]);
  const [filtered,  setFiltered]  = useState([]);
  const [catFilter, setCatFilter] = useState('Toutes');
  const [sousType,  setSousType]  = useState('Tous');
  const [dateDebut, setDateDebut] = useState('');
  const [dateFin,   setDateFin]   = useState('');
  const [search,    setSearch]    = useState('');
  const [modal,     setModal]     = useState(null);
  const [toast,     setToast]     = useState(null);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    fetchInfractions();
  }, []);

  async function fetchInfractions() {
    try {
      const res = await axios.get(`${API}/infractions/`, { headers: auth() });
      setData(toArray(res.data));
    } catch {
      setData([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let f = [...data];
    if (catFilter === 'Comportementales') f = f.filter(d => ['ceinture','telephone'].includes(d.type_code || d.type));
    if (catFilter === 'Administratives')  f = f.filter(d => ['assurance','vt','tvm'].includes(d.type_code || d.type));
    const sm = { Ceinture:'ceinture', Téléphone:'telephone', Assurance:'assurance', 'Visite tech.':'vt', TVM:'tvm' };
    if (sousType !== 'Tous') f = f.filter(d => (d.type_code || d.type) === sm[sousType]);
    if (dateDebut) f = f.filter(d => d.date_heure >= dateDebut);
    if (dateFin)   f = f.filter(d => d.date_heure <= dateFin + 'T23:59');
    if (search)    f = f.filter(d =>
      d.immatriculation?.toLowerCase().includes(search.toLowerCase()) ||
      d.nom_proprietaire?.toLowerCase().includes(search.toLowerCase())
    );
    setFiltered(f);
  }, [data, catFilter, sousType, dateDebut, dateFin, search]);

  function showToast(msg, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 2500);
  }

  function reinitialiser() {
    setCatFilter('Toutes');
    setSousType('Tous');
    setDateDebut('');
    setDateFin('');
    setSearch('');
  }

  async function validerInfraction(id) {
    try {
      await axios.post(
        `${API}/infractions/${id}/valider/`, {},
        { headers: auth() }
      );
      await fetchInfractions();
      showToast('Infraction validée !');
    } catch {
      showToast('Erreur lors de la validation', false);
    }
  }

  async function exportData(format) {
    try {
      const token = JSON.parse(
        localStorage.getItem('saferoad_user') || '{}'
      ).token;

      const response = await fetch(
        `http://localhost:8000/api/export/${format}/`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!response.ok) throw new Error(`Status ${response.status}`);

      const blob = await response.blob();
      const url  = window.URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = format === 'excel'
        ? 'infractions_saferoad.xlsx'
        : 'infractions_saferoad.csv';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      showToast('Export téléchargé !');
    } catch(e) {
      console.error('[Export]', e);
      showToast("Erreur lors de l'export", false);
    }
  }

  if (loading) return (
    <div style={{ color:'var(--text-muted)', textAlign:'center', padding:60 }}>
      Chargement...
    </div>
  );

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
        <div className="page-title" style={{ marginBottom:0 }}>
          Infractions <span style={{ fontSize:14, color:'var(--text-muted)', fontWeight:400 }}>({filtered.length})</span>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button className="btn btn-danger"  onClick={() => exportData('csv')}>
            Export CSV
          </button>
          <button className="btn btn-success" onClick={() => exportData('excel')}>
            Export Excel
          </button>
         
        </div>
      </div>

      {/* Filtres */}
      <div className="card" style={{ marginBottom:16 }}>
        <div style={{ display:'flex', gap:10, flexWrap:'wrap', alignItems:'flex-end' }}>
          <div className="field" style={{ flex:'1 1 130px' }}>
            <label className="field-label">Catégorie</label>
            <select value={catFilter} onChange={e => setCatFilter(e.target.value)}>
              {['Toutes','Comportementales','Administratives'].map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="field" style={{ flex:'1 1 130px' }}>
            <label className="field-label">Sous-type</label>
            <select value={sousType} onChange={e => setSousType(e.target.value)}>
              {['Tous','Ceinture','Téléphone','Assurance','Visite tech.','TVM'].map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="field" style={{ flex:'1 1 120px' }}>
            <label className="field-label">Date début</label>
            <input type="date" value={dateDebut} onChange={e => setDateDebut(e.target.value)} />
          </div>
          <div className="field" style={{ flex:'1 1 120px' }}>
            <label className="field-label">Date fin</label>
            <input type="date" value={dateFin} onChange={e => setDateFin(e.target.value)} />
          </div>
          <div className="field" style={{ flex:'2 1 200px' }}>
            <label className="field-label">Recherche</label>
            <input placeholder="Plaque ou propriétaire..." value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <button className="btn btn-neutral" onClick={reinitialiser}>Réinitialiser</button>
        </div>
      </div>

      {/* Tableau */}
      <div className="card" style={{ overflowX:'auto' }}>
        <table>
          <thead><tr>
            <th>Capture</th>
            <th>Type</th>
            <th>Immatriculation</th>
            <th>Marque / Couleur</th>
            <th>Propriétaire</th>
            <th>Téléphone</th>
            <th>Validation</th>
            <th>SMS</th>
            <th>Date</th>
            <th>Actions</th>
          </tr></thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={10} style={{ textAlign:'center', color:'var(--text-muted)', padding:32 }}>
                Aucune infraction trouvée.
              </td></tr>
            ) : filtered.map(inf => {
              const typeCode = inf.type_code || inf.type || '';
              const t = TYPE_CFG[typeCode] || {};
              const pct = Math.round((inf.confiance || 0) * 100);
              return (
                <tr key={inf.id}>
                  <td>
                    <div onClick={() => setModal(inf)} style={{
                      width:42, height:32, borderRadius:5,
                      background:'var(--bg-hover)', border:'1px solid var(--border)',
                      display:'flex', alignItems:'center', justifyContent:'center',
                      cursor:'pointer', color:'var(--text-muted)'
                    }}>
                      {inf.image_url ? (
                        <img src={inf.image_url} alt="capture"
                          style={{ width:'100%', height:'100%', objectFit:'cover', borderRadius:5 }} />
                      ) : (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                          <rect x="3" y="3" width="18" height="18" rx="2"/>
                          <circle cx="8.5" cy="8.5" r="1.5"/>
                          <polyline points="21 15 16 10 5 21"/>
                        </svg>
                      )}
                    </div>
                  </td>
                  <td><span className={`badge ${t.badge || 'badge-gray'}`}>{t.label || typeCode}</span></td>
                  <td><span className="plate">🇧🇯 {inf.immatriculation || '—'}</span></td>
                  <td style={{ fontSize:12, color:'var(--text-secondary)' }}>
                    {inf.marque ? `${inf.marque} ${inf.modele || ''}`.trim() : '—'} · {inf.couleur || '—'}
                  </td>
                  <td style={{ fontSize:13 }}>{inf.nom_proprietaire || '—'}</td>
                  <td style={{ fontSize:11, color:'var(--text-muted)', fontFamily:'monospace' }}>
                    {inf.telephone_proprietaire || '—'}
                  </td>
                  <td>
                    {inf.auto_valide
                      ? <span className="badge badge-green">Automatique</span>
                      : inf.valide
                        ? <span className="badge badge-blue">Manuel</span>
                        : <span className="badge badge-orange">En attente</span>}
                  </td>
                  <td>
                    <span style={{ fontSize:12, fontWeight:600, color: inf.statut_sms === 'envoye' ? 'var(--green)' : 'var(--red)' }}>
                      {inf.statut_sms === 'envoye' ? 'Envoyé' : inf.statut_sms === 'echec' ? 'Échec' : inf.statut_sms || '—'}
                    </span>
                  </td>
                  <td style={{ fontSize:11, color:'var(--text-muted)' }}>
                    {inf.date_heure ? new Date(inf.date_heure).toLocaleString('fr-FR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' }) : '—'}
                  </td>
                  <td>
                    {!inf.auto_valide && !inf.valide ? (
                      <button className="btn btn-success" style={{ fontSize:11, padding:'3px 10px' }}
                        onClick={() => validerInfraction(inf.id)}>
                        Valider
                      </button>
                    ) : (
                      <span style={{ fontSize:11, color:'var(--text-muted)' }}>—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
              <div style={{ fontSize:14, fontWeight:600 }}>
                Détail — <span className="plate">🇧🇯 {modal.immatriculation || '—'}</span>
              </div>
              <button onClick={() => setModal(null)} style={{ background:'none', border:'none', color:'var(--text-secondary)', cursor:'pointer', fontSize:20 }}>×</button>
            </div>
            {/* Image capture */}
            <div style={{ width:'100%', height:160, background:'var(--bg-hover)', borderRadius:8, border:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:14, overflow:'hidden' }}>
              {modal.image_url ? (
                <img src={modal.image_url} alt="capture" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
              ) : (
                <div style={{ textAlign:'center', color:'var(--text-muted)' }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ marginBottom:6 }}>
                    <rect x="3" y="3" width="18" height="18" rx="2"/>
                    <circle cx="8.5" cy="8.5" r="1.5"/>
                    <polyline points="21 15 16 10 5 21"/>
                  </svg>
                  <div style={{ fontSize:11 }}>Capture non disponible</div>
                </div>
              )}
            </div>
            {[
              ['Plaque',        modal.immatriculation || '—'],
              ['Type',          TYPE_CFG[modal.type_code || modal.type]?.label || modal.type_code || '—'],
              ['Détail',        TYPE_CFG[modal.type_code || modal.type]?.detail || '—'],
              ['Véhicule',      `${modal.marque || '—'} ${modal.modele || ''} · ${modal.couleur || '—'}`],
              ['Propriétaire',  modal.nom_proprietaire || '—'],
              ['Téléphone',     modal.telephone_proprietaire || '—'],
              ['Date',          modal.date_heure ? new Date(modal.date_heure).toLocaleString('fr-FR') : '—'],
              ['Confiance',     `${Math.round((modal.confiance || 0) * 100)}%`],
              ['Validation',    modal.auto_valide ? 'Automatique' : modal.valide ? 'Validé manuellement' : 'En attente'],
              ['SMS',           modal.statut_sms || '—'],
            ].map(([k, v]) => (
              <div key={k} style={{ display:'flex', justifyContent:'space-between', padding:'6px 0', borderBottom:'1px solid var(--border)', fontSize:12 }}>
                <span style={{ color:'var(--text-muted)' }}>{k}</span>
                <span style={{ fontWeight:500 }}>{v}</span>
              </div>
            ))}
            <button onClick={() => setModal(null)} className="btn btn-neutral" style={{ width:'100%', justifyContent:'center', marginTop:14 }}>
              Fermer
            </button>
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