import { useEffect, useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import axios from 'axios';

const API = 'http://localhost:8000/api';
const auth = () => ({ Authorization: `Bearer ${JSON.parse(localStorage.getItem('saferoad_user') || '{}').token}` });

const TYPE_CFG = {
  ceinture:    { label: 'Ceinture',     detail: 'Non-port de ceinture',       badge: 'badge-orange', color: '#f97316' },
  telephone:   { label: 'Téléphone',    detail: 'Usage téléphone au volant',  badge: 'badge-blue',   color: '#3b82f6' },
  assurance:   { label: 'Assurance',    detail: 'Assurance expirée',           badge: 'badge-red',    color: '#ef4444' },
  vt:          { label: 'Visite tech.', detail: 'Contrôle technique invalide', badge: 'badge-green',  color: '#22c55e' },
  tvm:         { label: 'TVM',          detail: 'Taxe véhicule impayée',       badge: 'badge-purple', color: '#a855f7' },
};

const PIE_COLORS = ['#f97316','#3b82f6','#ef4444','#22c55e','#a855f7'];

const MOCK = {
  total_infractions: 0, infractions_comportementales: 0,
  infractions_administratives: 0, sms_envoyes: 0,
  validees_auto: 0, validees_manuel: 0, en_attente: 0,
  nb_ceinture: 0, nb_telephone: 0, nb_assurance_vt: 0, nb_tvm: 0,
  notifications_recentes: [], dernieres_infractions: [],
  graphique: [],
};

function StatCard({ label, value, color, sub1l, sub1v, sub2l, sub2v }) {
  return (
    <div className="card" style={{ borderTop: `2px solid ${color}` }}>
      <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:6, textTransform:'uppercase', letterSpacing:0.4 }}>{label}</div>
      <div style={{ fontSize:28, fontWeight:700, color, marginBottom:10 }}>{value}</div>
      {sub1l && (
        <div style={{ display:'flex', gap:8 }}>
          <div style={{ flex:1, background:'var(--bg-hover)', borderRadius:5, padding:'5px 8px', textAlign:'center' }}>
            <div style={{ fontSize:13, fontWeight:600, color:'var(--text-primary)' }}>{sub1v}</div>
            <div style={{ fontSize:10, color:'var(--text-muted)', marginTop:1 }}>{sub1l}</div>
          </div>
          {sub2l && (
            <div style={{ flex:1, background:'var(--bg-hover)', borderRadius:5, padding:'5px 8px', textAlign:'center' }}>
              <div style={{ fontSize:13, fontWeight:600, color:'var(--text-primary)' }}>{sub2v}</div>
              <div style={{ fontSize:10, color:'var(--text-muted)', marginTop:1 }}>{sub2l}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const TIP = { contentStyle:{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8, fontSize:12 } };

export default function Dashboard() {
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);

  async function fetchData() {
    try {
      const res = await axios.get(`${API}/dashboard/`, { headers: auth() });
      setData(res.data);
    } catch { setData(MOCK); }
    finally  { setLoading(false); }
  }

  useEffect(() => {
    fetchData();
    const i = setInterval(fetchData, 15000);
    return () => clearInterval(i);
  }, []);

  if (loading) return (
    <div style={{ color:'var(--text-muted)', textAlign:'center', padding:60 }}>
      Chargement...
    </div>
  );

  return (
    <div>
      <div className="page-title">Tableau de bord</div>

      {/* Stats */}
      <div className="grid-4" style={{ marginBottom:20 }}>
        <StatCard label="Total infractions"  value={data.total_infractions}            color="#ef4444"
          sub1l="Comport." sub1v={data.infractions_comportementales}
          sub2l="Admin."   sub2v={data.infractions_administratives} />
        <StatCard label="Comportementales"   value={data.infractions_comportementales} color="#f97316"
          sub1l="Ceinture"  sub1v={data.nb_ceinture  ?? 0}
          sub2l="Téléphone" sub2v={data.nb_telephone ?? 0} />
        <StatCard label="Administratives"    value={data.infractions_administratives}  color="#a855f7"
          sub1l="Assur.+VT" sub1v={data.nb_assurance_vt ?? 0}
          sub2l="TVM"       sub2v={data.nb_tvm         ?? 0} />
        <StatCard label="Validation"         value={(data.validees_auto ?? 0) + (data.validees_manuel ?? 0)} color="#22c55e"
          sub1l="Automatique" sub1v={data.validees_auto   ?? 0}
          sub2l="Manuelle"    sub2v={data.validees_manuel ?? 0} />
      </div>

      <div className="grid-2" style={{ marginBottom:20 }}>
        {/* Camembert */}
        <div className="card">
          <div style={{ fontSize:13, fontWeight:600, marginBottom:14, color:'var(--text-primary)' }}>
            Répartition par type
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <PieChart>
              <Pie data={data.graphique} dataKey="count" nameKey="type"
                cx="40%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={2}>
                {data.graphique.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip {...TIP} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize:11, color:'var(--text-secondary)' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Notifications récentes */}
        <div className="card">
          <div style={{ fontSize:13, fontWeight:600, marginBottom:14, color:'var(--text-primary)' }}>
            Notifications récentes
          </div>
          {data.notifications_recentes.length === 0 ? (
            <div style={{ fontSize:12, color:'var(--text-muted)', textAlign:'center', padding:20 }}>
              Aucune notification récente
            </div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {data.notifications_recentes.map(n => {
                const t  = TYPE_CFG[n.type] || {};
                const ok = n.statut === 'envoye';
                return (
                  <div key={n.id} style={{
                    display:'flex', alignItems:'center', gap:10,
                    padding:'8px 10px', borderRadius:7,
                    background:'var(--bg-hover)', border:'1px solid var(--border)'
                  }}>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:12, fontWeight:600, color:'var(--text-primary)' }}>
                        {n.proprietaire}
                        <span className="plate" style={{ marginLeft:8, fontSize:10 }}>🇧🇯 {n.plaque}</span>
                      </div>
                      <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>
                        {t.detail || n.type} · {n.telephone}
                      </div>
                    </div>
                    <div style={{ textAlign:'right', flexShrink:0 }}>
                      <div style={{ fontSize:11, fontWeight:600, color: ok ? 'var(--green)' : 'var(--red)' }}>
                        {ok ? 'Envoyé' : 'Échec'}
                      </div>
                      <div style={{ fontSize:10, color:'var(--text-muted)', marginTop:1 }}>{n.heure}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Dernières infractions */}
      <div className="card">
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
          <div style={{ fontSize:13, fontWeight:600, color:'var(--text-primary)' }}>5 dernières infractions</div>
          <a href="/infractions" style={{ fontSize:12, color:'var(--accent)', textDecoration:'none' }}>Voir tout</a>
        </div>
        <div style={{ overflowX:'auto' }}>
          <table>
            <thead><tr>
              <th>Type</th><th>Immatriculation</th><th>Marque / Couleur</th>
              <th>Propriétaire</th><th>Confiance</th><th>Validation</th><th>Date</th>
            </tr></thead>
            <tbody>
              {data.dernieres_infractions.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign:'center', color:'var(--text-muted)', padding:20 }}>
                  Aucune infraction
                </td></tr>
              ) : data.dernieres_infractions.map(inf => {
                const t   = TYPE_CFG[inf.type] || {};
                const pct = Math.round((inf.confiance || 0) * 100);
                return (
                  <tr key={inf.id}>
                    <td><span className={`badge ${t.badge || 'badge-gray'}`}>{t.label || inf.type}</span></td>
                    <td><span className="plate">🇧🇯 {inf.plaque}</span></td>
                    <td style={{ fontSize:12, color:'var(--text-secondary)' }}>{inf.marque} · {inf.couleur}</td>
                    <td>{inf.proprietaire}</td>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                        <div className="bar-wrap" style={{ width:55 }}>
                          <div className="bar-fill" style={{
                            width:`${pct}%`,
                            background: pct>=75 ? 'var(--green)' : pct>=50 ? 'var(--orange)' : 'var(--red)'
                          }}/>
                        </div>
                        <span style={{ fontSize:11, color:'var(--text-secondary)', minWidth:30 }}>{pct}%</span>
                      </div>
                    </td>
                    <td>
                      {inf.auto_valide
                        ? <span className="badge badge-green">Automatique</span>
                        : inf.valide
                          ? <span className="badge badge-blue">Manuel</span>
                          : <span className="badge badge-orange">En attente</span>}
                    </td>
                    <td style={{ fontSize:11, color:'var(--text-muted)' }}>{inf.date}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .grid-4 { grid-template-columns: 1fr 1fr !important; }
          .grid-2 { grid-template-columns: 1fr !important; }
        }
        @media (max-width: 600px) {
          .grid-4 { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}