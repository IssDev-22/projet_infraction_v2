import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API = 'http://localhost:8000/api';

export default function Login() {
  const [form,    setForm]    = useState({ username: '', password: '' });
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const theme = localStorage.getItem('saferoad_theme') || 'dark';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
 
  }, []);

  async function handleLogin() {
    if (!form.username || !form.password) {
      setError('Veuillez remplir tous les champs.');
      return;
    }
    setLoading(true);
    setError('');

    try {
      const res = await axios.post(`${API}/auth/login/`, {
        username: form.username,
        password: form.password,
      });

      const userData = res.data;

      // Vérification que le rôle est bien présent
      if (!userData.role) {
        // Fallback : si is_staff ou is_superuser → admin
        userData.role = userData.is_staff || userData.is_superuser
          ? 'admin'
          : 'operateur';
      }

      console.log('[LOGIN] Données reçues:', userData);

      localStorage.setItem('saferoad_user', JSON.stringify(userData));
      navigate('/');

    } catch (err) {
      const msg = err.response?.data?.error || 'Identifiants incorrects.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div data-theme={theme} style={{
      minHeight: '100vh',
      background: 'var(--bg-main)',
      display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div className="card" style={{ width: 400, padding: 40 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>🛡️</div>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--accent)', letterSpacing: 1 }}>
            SafeRoad
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
            Système de surveillance routière — Bénin v2.0
          </div>
        </div>

        <div className="field" style={{ marginBottom: 14 }}>
          <label className="field-label">Identifiant</label>
          <input
            type="text"
            placeholder="Identifiant"
            value={form.username}
            onChange={e => setForm({ ...form, username: e.target.value })}
            onKeyDown={e => e.key === 'Enter' && handleLogin()}
            autoComplete="username"
          />
        </div>

        <div className="field" style={{ marginBottom: 22 }}>
          <label className="field-label">Mot de passe</label>
          <input
            type="password"
            placeholder="••••••••"
            value={form.password}
            onChange={e => setForm({ ...form, password: e.target.value })}
            onKeyDown={e => e.key === 'Enter' && handleLogin()}
            autoComplete="current-password"
          />
        </div>

        {error && (
          <div style={{
            background: 'var(--red-light)',
            border: '1px solid var(--red-border)',
            borderRadius: 8, padding: '10px 14px',
            color: 'var(--red-text)', fontSize: 12, marginBottom: 16
          }}>
            {error}
          </div>
        )}

        <button
          className="btn btn-primary"
          style={{ width: '100%', padding: 12, fontSize: 14, justifyContent: 'center' }}
          onClick={handleLogin}
          disabled={loading}
        >
          {loading ? 'Connexion en cours...' : 'Se connecter'}
        </button>

        <div style={{ textAlign: 'center', marginTop: 18, fontSize: 11, color: 'var(--text-muted)' }}>
          Accès réservé au personnel autorisé
        </div>
      </div>
    </div>
  );
}