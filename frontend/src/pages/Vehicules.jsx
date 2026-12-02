import { useEffect, useState } from 'react';
import axios from 'axios';

const API = 'http://localhost:8000/api';
const auth = () => ({ Authorization: `Bearer ${JSON.parse(localStorage.getItem('saferoad_user') || '{}').token}` });
const toArray = d => Array.isArray(d) ? d : d?.results || [];

const STATUT_CFG = {
  regulier:       { label:'Régulier',       badge:'badge-green'  },
  comportemental: { label:'Comportemental', badge:'badge-orange' },
  administratif:  { label:'Administratif',  badge:'badge-blue'   },
  recidiviste:    { label:'Récidiviste',     badge:'badge-red'    },
};

const DOCS = [
  { key:'assurance',   label:'Assurance',        },
  { key:'vt',          label:'Visite technique', },
  { key:'tvm',         label:'TVM',              },
  { key:'carte_grise', label:'Carte grise',      },
];

const MOCK = [
  { id:1, immatriculation:'AB 1033 RB', marque:'Toyota',  modele:'Corolla', couleur:'Blanc', proprietaire:'AHOUNOU Kofi',  telephone:'+229 01 23 45 67 89', nb_infractions:5, statut:'recidiviste',    papiers:{ assurance:'expire', vt:'valide', tvm:'expire', carte_grise:'valide' } },
  { id:2, immatriculation:'CD 2047 RB', marque:'Peugeot', modele:'206',     couleur:'Gris',  proprietaire:'GBESSI Marie',  telephone:'+229 01 34 56 78 90', nb_infractions:1, statut:'comportemental', papiers:{ assurance:'valide', vt:'valide', tvm:'valide', carte_grise:'valide' } },
  { id:3, immatriculation:'EF 3058 RB', marque:'Honda',   modele:'Civic',   couleur:'Rouge', proprietaire:'DOSSOU Paul',   telephone:'+229 01 45 67 89 01', nb_infractions:2, statut:'administratif',  papiers:{ assurance:'valide', vt:'expire', tvm:'expire', carte_grise:'valide' } },
  { id:4, immatriculation:'GH 4012 RB', marque:'Nissan',  modele:'Micra',   couleur:'Bleu',  proprietaire:'AGBESSI Luc',   telephone:'+229 01 56 78 90 12', nb_infractions:0, statut:'regulier',       papiers:{ assurance:'valide', vt:'valide', tvm:'valide', carte_grise:'valide' } },
  { id:5, immatriculation:'IJ 5023 RB', marque:'Renault', modele:'Clio',    couleur:'Noir',  proprietaire:'KOFFI Ama',     telephone:'+229 01 67 89 01 23', nb_infractions:4, statut:'recidiviste',    papiers:{ assurance:'expire', vt:'expire', tvm:'valide', carte_grise:'expire' } },
  { id:6, immatriculation:'KL 6034 RB', marque:'Ford',    modele:'Focus',   couleur:'Blanc', proprietaire:'ZINSOU Felix',  telephone:'+229 01 78 90 12 34', nb_infractions:0, statut:'regulier',       papiers:{ assurance:'valide', vt:'valide', tvm:'valide', carte_grise:'valide' } },
];

function DocRow({ label, val }) {
  const ok = val === 'valide';
  return (
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'7px 0', borderBottom:'1px solid var(--border)', fontSize:12 }}>
      <span style={{ color:'var(--text-secondary)' }}>{label}</span>
      <span className={`badge ${ok ? 'badge-green' : 'badge-red'}`}>{ok ? 'Valide' : 'Expiré'}</span>
    </div>
  );
}

export default function Vehicules() {
  const [data,     setData]     = useState([]);
  const [search,   setSearch]   = useState('');
  const [selected, setSelected] = useState(null);


  useEffect(() => {
    axios.get(`${API}/vehicules/`, { headers: auth() })
      .then(r => {
        const data = toArray(r.data);
        setData(data);
      })
      .catch(() => setData(MOCK));
  }, []);

  const filtered = data.filter(v =>
    v.immatriculation.toLowerCase().includes(search.toLowerCase()) ||
    v.proprietaire.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div className="page-title">Registre des véhicules</div>

      <div className="card" style={{ marginBottom:16 }}>
        <input placeholder="Rechercher par immatriculation ou propriétaire..."
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div style={{ display:'grid', gridTemplateColumns: selected ? '1.4fr 1fr' : '1fr', gap:16 }}>
        {/* Tableau */}
        <div className="card" style={{ overflowX:'auto' }}>
          <table>
            <thead><tr>
              <th>Immatriculation</th><th>Marque / Modèle</th><th>Couleur</th>
              <th>Propriétaire</th><th>Téléphone</th><th>Infractions</th><th>Statut</th>
            </tr></thead>
            <tbody>
              {filtered.length===0 ? (
                <tr><td colSpan={7} style={{ textAlign:'center', color:'var(--text-muted)', padding:32 }}>Aucun véhicule trouvé.</td></tr>
              ) : filtered.map(v => {
                const s = STATUT_CFG[v.statut] || {};
                return (
                  <tr key={v.id} onClick={() => setSelected(v)} style={{ cursor:'pointer' }}>
                    <td><span className="plate">🇧🇯 {v.immatriculation}</span></td>
                    <td style={{ fontSize:13 }}>{v.marque} {v.modele}</td>
                    <td style={{ fontSize:12, color:'var(--text-secondary)' }}>{v.couleur}</td>
                    <td style={{ fontSize:13 }}>{v.proprietaire}</td>
                    <td style={{ fontSize:11, color:'var(--text-muted)', fontFamily:'monospace' }}>{v.telephone}</td>
                    <td style={{ textAlign:'center' }}>
                      <span style={{
                        background: v.nb_infractions>2 ? 'var(--red-light)' : 'var(--bg-hover)',
                        color:      v.nb_infractions>2 ? 'var(--red-text)'  : 'var(--text-muted)',
                        padding:'2px 10px', borderRadius:4, fontSize:12, fontWeight:600
                      }}>{v.nb_infractions}</span>
                    </td>
                    <td><span className={`badge ${s.badge}`}>{s.label}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Fiche */}
        {selected && (
          <div className="card">
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
              <div style={{ fontSize:13, fontWeight:600 }}>Fiche véhicule</div>
              <button onClick={() => setSelected(null)} style={{ background:'none', border:'none', color:'var(--text-secondary)', cursor:'pointer', fontSize:20 }}>×</button>
            </div>

            {/* Plaque */}
            <div style={{ display:'flex', justifyContent:'center', marginBottom:16 }}>
              <div style={{ background:'#1e3a6e', border:'2px solid #2d4f8e', borderRadius:6, padding:'8px 22px', display:'flex', alignItems:'center', gap:8 }}>
                <span style={{ fontSize:16 }}>🇧🇯</span>
                <span style={{ fontFamily:'monospace', fontSize:20, fontWeight:800, color:'#e8f0fe', letterSpacing:2 }}>
                  {selected.immatriculation}
                </span>
              </div>
            </div>

            {[
              ['Marque / Modèle', `${selected.marque} ${selected.modele}`],
              ['Couleur',         selected.couleur],
              ['Propriétaire',    selected.proprietaire],
              ['Téléphone',       selected.telephone],
            ].map(([k,v]) => (
              <div key={k} style={{ display:'flex', justifyContent:'space-between', padding:'7px 0', borderBottom:'1px solid var(--border)', fontSize:12 }}>
                <span style={{ color:'var(--text-muted)' }}>{k}</span>
                <span style={{ fontWeight:500 }}>{v}</span>
              </div>
            ))}

            <div style={{ display:'flex', justifyContent:'space-between', padding:'7px 0', borderBottom:'1px solid var(--border)', fontSize:12 }}>
              <span style={{ color:'var(--text-muted)' }}>Statut</span>
              <span className={`badge ${STATUT_CFG[selected.statut]?.badge}`}>{STATUT_CFG[selected.statut]?.label}</span>
            </div>

            <div style={{ display:'flex', justifyContent:'space-between', padding:'7px 0', borderBottom:'1px solid var(--border)', fontSize:12 }}>
              <span style={{ color:'var(--text-muted)' }}>Total infractions</span>
              <span style={{ fontSize:18, fontWeight:800, color: selected.nb_infractions>2 ? 'var(--red)' : 'var(--green)' }}>
                {selected.nb_infractions}
              </span>
            </div>

            {/* Documents */}
            <div style={{ marginTop:14 }}>
              <div style={{ fontSize:10, fontWeight:600, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:0.5, marginBottom:8 }}>
                Documents administratifs
              </div>
              {DOCS.map(({ key, label }) => (
                <DocRow key={key} label={label} val={selected.papiers?.[key]} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}