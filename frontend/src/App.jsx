import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Detection from './pages/Detection';
import Infractions from './pages/Infractions';
import Vehicules from './pages/Vehicules';
import Statistiques from './pages/Statistiques';
import Parametres from './pages/Parametres';
import Cameras from './pages/Cameras';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import './index.css';

function Protected({ children }) {
  const user = JSON.parse(localStorage.getItem('saferoad_user') || 'null');
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function Layout({ children, theme, toggleTheme }) {
  return (
    <div className="app-layout" data-theme={theme}>
      <Sidebar />
      <div className="main-wrapper">
        <Topbar theme={theme} toggleTheme={toggleTheme} />
        <div className="page-content">
          {children}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('saferoad_theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('saferoad_theme', theme);
  }, [theme]);

  function toggleTheme() {
    setTheme(t => t === 'dark' ? 'light' : 'dark');
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<Protected><Layout theme={theme} toggleTheme={toggleTheme}><Dashboard /></Layout></Protected>} />
        <Route path="/detection" element={<Protected><Layout theme={theme} toggleTheme={toggleTheme}><Detection /></Layout></Protected>} />
        <Route path="/infractions" element={<Protected><Layout theme={theme} toggleTheme={toggleTheme}><Infractions /></Layout></Protected>} />
        <Route path="/vehicules" element={<Protected><Layout theme={theme} toggleTheme={toggleTheme}><Vehicules /></Layout></Protected>} />
        <Route path="/statistiques" element={<Protected><Layout theme={theme} toggleTheme={toggleTheme}><Statistiques /></Layout></Protected>} />
        <Route path="/cameras" element={<Protected><Layout theme={theme} toggleTheme={toggleTheme}><Cameras /></Layout></Protected>} />
        <Route path="/parametres" element={<Protected><Layout theme={theme} toggleTheme={toggleTheme}><Parametres /></Layout></Protected>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}