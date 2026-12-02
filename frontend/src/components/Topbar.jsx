import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

const TITLES = {
  '/':            'Tableau de bord',
  '/detection':   'Détection en temps réel',
  '/infractions': 'Gestion des infractions',
  '/vehicules':   'Registre des véhicules',
  '/statistiques':'Statistiques avancées',
  '/cameras':     'Surveillance caméras',
  '/parametres':  'Paramètres du système',
};

export default function Topbar({ theme, toggleTheme }) {
  const [time, setTime] = useState(new Date());
  const location = useLocation();

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="topbar">
      <h1 style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
        {TITLES[location.pathname] || 'SafeRoad'}
      </h1>

      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
        {/* Live */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div className="live-dot" />
          <span style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600, letterSpacing: 0.3 }}>
            EN DIRECT
          </span>
        </div>

        {/* Horloge */}
        <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'monospace' }}>
          {time.toLocaleTimeString('fr-FR')}
        </span>

        {/* Date */}
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          {time.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}
        </span>

        {/* Theme toggle */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ fontSize: 13 }}>{theme === 'dark' ? '🌙' : '☀️'}</span>
          <button
            onClick={toggleTheme}
            className={`theme-toggle${theme === 'light' ? ' light' : ''}`}
            title="Changer de thème"
          />
        </div>
      </div>
    </div>
  );
}