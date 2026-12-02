import { NavLink, useNavigate } from 'react-router-dom';

const MENU = [
  {
    section: 'Principal',
    items: [
      { path:'/',             label:'Tableau de bord', icon:<GridIcon/>   },
      { path:'/detection',    label:'Détection',       icon:<ScanIcon/>   },
      { path:'/infractions',  label:'Infractions',     icon:<WarnIcon/>   },
    ]
  },
  {
    section: 'Surveillance',
    items: [
      { path:'/vehicules',    label:'Véhicules',    icon:<CarIcon/>   },
      { path:'/cameras',      label:'Caméras',      icon:<CamIcon/>   },
      { path:'/statistiques', label:'Statistiques', icon:<ChartIcon/> },
    ]
  },
  {
    section: 'Système',
    items: [
      { path:'/parametres', label:'Paramètres', icon:<GearIcon/>, adminOnly:true },
    ]
  }
];

export default function Sidebar() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('saferoad_user') || '{}');

  function logout() {
    localStorage.removeItem('saferoad_user');
    navigate('/login');
  }

  return (
    <div className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div style={{ fontSize:17, fontWeight:800, color:'var(--accent)', letterSpacing:0.5 }}>
          SafeRoad
        </div>
        <div style={{ fontSize:10, color:'var(--text-muted)', marginTop:2 }}>Bénin · v2.0</div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        {MENU.map(group => (
          <div key={group.section}>
            <div className="nav-section-label">{group.section}</div>
            {group.items
              .filter(item => !item.adminOnly || user.role === 'admin')
              .map(item => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.path === '/'}
                  className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
          </div>
        ))}
      </nav>

      {/* Footer utilisateur — bouton déconnexion repensé */}
      <div className="sidebar-footer">
        {/* Info utilisateur */}
        <div style={{
          display:'flex', alignItems:'center', gap:10,
          padding:'10px 12px', borderRadius:8,
          background:'var(--bg-hover)', marginBottom:10,
          border:'1px solid var(--border)',
        }}>
          {/* Avatar initiales */}
          <div style={{
            width:32, height:32, borderRadius:'50%',
            background:'var(--accent-soft)',
            border:'1px solid var(--accent)',
            display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:13, fontWeight:700, color:'var(--accent)',
            flexShrink:0,
          }}>
            {(user.username || 'U')[0].toUpperCase()}
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:12, fontWeight:600, color:'var(--text-primary)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
              {user.username || 'Utilisateur'}
            </div>
            <div style={{ fontSize:10, color:'var(--text-muted)', marginTop:1 }}>
              {user.role === 'admin' ? 'Administrateur' : 'Opérateur'}
            </div>
          </div>
        </div>

        {/* Bouton déconnexion */}
        <button
          onClick={logout}
          style={{
            width:'100%', padding:'8px 12px',
            display:'flex', alignItems:'center', justifyContent:'center', gap:8,
            background:'transparent',
            border:'1px solid var(--border)',
            borderRadius:7, cursor:'pointer',
            fontSize:12, fontWeight:500,
            color:'var(--text-secondary)',
            transition:'all 0.15s',
          }}
          onMouseEnter={e => {
            e.currentTarget.style.background = 'var(--red-light)';
            e.currentTarget.style.color = 'var(--red-text)';
            e.currentTarget.style.borderColor = 'var(--red-border)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = 'var(--text-secondary)';
            e.currentTarget.style.borderColor = 'var(--border)';
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          Se déconnecter
        </button>
      </div>
    </div>
  );
}

/* Icons SVG sobres */
function GridIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>; }
function ScanIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 7V5a2 2 0 012-2h2M17 3h2a2 2 0 012 2v2M21 17v2a2 2 0 01-2 2h-2M7 21H5a2 2 0 01-2-2v-2"/><circle cx="12" cy="12" r="3"/></svg>; }
function WarnIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><circle cx="12" cy="17" r="0.5" fill="currentColor"/></svg>; }
function CarIcon()   { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 17H3v-5l2-5h14l2 5v5h-2"/><circle cx="7.5" cy="17" r="1.5"/><circle cx="16.5" cy="17" r="1.5"/></svg>; }
function CamIcon()   { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M15 10l4.55-2.07A1 1 0 0121 8.82v6.36a1 1 0 01-1.45.89L15 14"/><rect x="2" y="7" width="13" height="10" rx="2"/></svg>; }
function ChartIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>; }
function GearIcon()  { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>; }