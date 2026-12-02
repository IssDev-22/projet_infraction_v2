import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line,
  RadarChart, PolarGrid, PolarAngleAxis, Radar, Legend,
} from 'recharts';
import axios from 'axios';

const API  = 'http://localhost:8000/api';
const auth = () => ({ Authorization: `Bearer ${JSON.parse(localStorage.getItem('saferoad_user') || '{}').token}` });

const MOCK = {
  total:0, sms:0, taux_sms:0,
  validees_auto:0, validees_manuel:0, en_attente:0, taux_auto:0,
  evolution_mensuelle:[
    { semaine:'Sem 1', comportementales:0, administratives:0 },
    { semaine:'Sem 2', comportementales:0, administratives:0 },
    { semaine:'Sem 3', comportementales:0, administratives:0 },
    { semaine:'Sem 4', comportementales:0, administratives:0 },
  ],
  sms_evolution:[
    { jour:'Lun', envoyes:0, echecs:0 },
    { jour:'Mar', envoyes:0, echecs:0 },
    { jour:'Mer', envoyes:0, echecs:0 },
    { jour:'Jeu', envoyes:0, echecs:0 },
    { jour:'Ven', envoyes:0, echecs:0 },
    { jour:'Sam', envoyes:0, echecs:0 },
    { jour:'Dim', envoyes:0, echecs:0 },
  ],
  radar_data:[],
  heures: Array.from({ length:24 }, (_,h) => ({ heure:`${String(h).padStart(2,'0')}h`, count:0 })),
};

const TIP = {
  contentStyle:{ background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:8, fontSize:12 }
};

function KpiCard({ label, value, sub, color, progress }) {
  return (
    <div className="card" style={{ borderLeft:`2px solid ${color}` }}>
      <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:5, textTransform:'uppercase', letterSpacing:0.4 }}>{label}</div>
      <div style={{ fontSize:26, fontWeight:700, color, marginBottom:4 }}>{value}</div>
      {sub && <div style={{ fontSize:11, color:'var(--text-secondary)' }}>{sub}</div>}
      {progress !== undefined && (
        <div style={{ marginTop:8 }}>
          <div className="bar-wrap">
            <div className="bar-fill" style={{ width:`${Math.min(progress,100)}%`, background:color }} />
          </div>
          <div style={{ fontSize:10, color:'var(--text-muted)', marginTop:3, textAlign:'right' }}>{progress}%</div>
        </div>
      )}
    </div>
  );
}

export default function Statistiques() {
  const [stats,   setStats]   = useState(null);
  const [periode, setPeriode] = useState('semaine');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    axios.get(`${API}/stats/`, { headers: auth() })
      .then(r => setStats(r.data))
      .catch(() => setStats(MOCK))
      .finally(() => setLoading(false));
  }, []);

  // Recharge quand la période change
  useEffect(() => {
    if (!stats) return;
    axios.get(`${API}/stats/?periode=${periode}`, { headers: auth() })
      .then(r => setStats(r.data))
      .catch(() => {});
  }, [periode]);

  if (loading) return (
    <div style={{ color:'var(--text-muted)', textAlign:'center', padding:60 }}>
      Chargement des statistiques...
    </div>
  );

  const s = stats || MOCK;

  return (
    <div>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
        <div className="page-title" style={{ marginBottom:0 }}>Statistiques avancées</div>
        <div style={{ display:'flex', gap:6 }}>
          {['semaine','mois'].map(p => (
            <button key={p} onClick={() => setPeriode(p)} className="btn btn-neutral" style={{
              fontSize:12, padding:'6px 14px',
              background:  periode === p ? 'var(--accent)' : undefined,
              color:       periode === p ? '#fff'          : undefined,
              borderColor: periode === p ? 'var(--accent)' : undefined,
            }}>
              {p === 'semaine' ? '7 jours' : '30 jours'}
            </button>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid-4" style={{ marginBottom:20 }}>
        <KpiCard label="Total infractions" value={s.total}          sub="toutes catégories"              color="var(--red)"    progress={100} />
        <KpiCard label="SMS envoyés"       value={s.sms}            sub={`Taux : ${s.taux_sms}%`}       color="var(--green)"  progress={s.taux_sms} />
        <KpiCard label="Auto-validées"     value={s.validees_auto}  sub={`sur ${s.total} infractions`}  color="var(--blue)"   progress={s.taux_auto} />
        <KpiCard label="En attente"        value={s.en_attente}     sub="validation manuelle requise"   color="var(--orange)" progress={s.total > 0 ? Math.round(s.en_attente/s.total*100) : 0} />
      </div>

      {/* Graphiques ligne 1 */}
      <div className="grid-2" style={{ marginBottom:20 }}>
        <div className="card">
          <div style={{ fontSize:13, fontWeight:600, marginBottom:4, color:'var(--text-primary)' }}>
            Évolution {periode === 'semaine' ? '7 jours' : '30 jours'}
          </div>
          <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:14 }}>
            Comportementales vs Administratives
          </div>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={s.evolution_mensuelle} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="semaine" tick={{ fill:'var(--text-secondary)', fontSize:11 }} />
              <YAxis tick={{ fill:'var(--text-secondary)', fontSize:11 }} />
              <Tooltip {...TIP} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize:11 }} />
              <Bar dataKey="comportementales" name="Comportementales" fill="var(--orange)" radius={[3,3,0,0]} />
              <Bar dataKey="administratives"  name="Administratives"  fill="var(--blue)"   radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div style={{ fontSize:13, fontWeight:600, marginBottom:4, color:'var(--text-primary)' }}>
            Suivi des notifications SMS
          </div>
          <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:14 }}>
            Envoyés vs Échecs — 7 derniers jours
          </div>
          <ResponsiveContainer width="100%" height={210}>
            <LineChart data={s.sms_evolution}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="jour" tick={{ fill:'var(--text-secondary)', fontSize:11 }} />
              <YAxis tick={{ fill:'var(--text-secondary)', fontSize:11 }} />
              <Tooltip {...TIP} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize:11 }} />
              <Line type="monotone" dataKey="envoyes" name="Envoyés" stroke="var(--green)" strokeWidth={2} dot={{ r:3 }} />
              <Line type="monotone" dataKey="echecs"  name="Échecs"  stroke="var(--red)"   strokeWidth={2} dot={{ r:3 }} strokeDasharray="4 2" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Graphiques ligne 2 */}
      <div className="grid-2" style={{ marginBottom:20 }}>
        <div className="card">
          <div style={{ fontSize:13, fontWeight:600, marginBottom:4, color:'var(--text-primary)' }}>
            Radar des types d'infractions
          </div>
          <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:14 }}>
            Fréquence relative par catégorie
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <RadarChart data={s.radar_data}>
              <PolarGrid stroke="var(--border)" />
              <PolarAngleAxis dataKey="type" tick={{ fill:'var(--text-secondary)', fontSize:10 }} />
              <Radar name="Infractions" dataKey="valeur" stroke="var(--blue)" fill="var(--blue)" fillOpacity={0.2} />
              <Tooltip {...TIP} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <div style={{ fontSize:13, fontWeight:600, marginBottom:4, color:'var(--text-primary)' }}>
            Heures de pointe
          </div>
          <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:14 }}>
            Distribution horaire sur 24h
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={s.heures} margin={{ left:-16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="heure" tick={{ fill:'var(--text-secondary)', fontSize:9 }} interval={3} />
              <YAxis tick={{ fill:'var(--text-secondary)', fontSize:10 }} />
              <Tooltip {...TIP} />
              <Bar dataKey="count" name="Infractions" fill="var(--purple)" radius={[2,2,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}