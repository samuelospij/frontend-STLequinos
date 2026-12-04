import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Login from './views/Login';
import RecuperarClave from './views/RecuperarClave';
import Dashboard from './views/Dashboard';
import Ejemplares from './views/Ejemplares';
import Sanidad from './views/Sanidad';
import Reproduccion from './views/Reproduccion';
import NutricionBitacora from './views/NutricionBitacora';
import Bitacora from './views/Bitacora';
import ReportesAdmin from './views/ReportesAdmin';
import './App.css';

const obtenerTiempoRestanteToken = (token) => {
  if (!token) return 0;
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    if (!payload.exp) return 0;
    return payload.exp * 1000 - Date.now();
  } catch {
    return 0;
  }
};

export default function App() {
  const [vistaActual, setVistaActual] = useState('dashboard');
  const [pantallaAuth, setPantallaAuth] = useState('login');

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    const token = localStorage.getItem('token');
    return obtenerTiempoRestanteToken(token) > 0;
  });

  const [usuarioActivo, setUsuarioActivo] = useState(() => {
    const token = localStorage.getItem('token');
    if (obtenerTiempoRestanteToken(token) <= 0) return null;
    const guardado = localStorage.getItem('usuarioActivo');
    return guardado ? JSON.parse(guardado) : null;
  });

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuarioActivo');
    setIsAuthenticated(false);
    setUsuarioActivo(null);
    setVistaActual('dashboard');
    setPantallaAuth('login');
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    const tiempoRestante = obtenerTiempoRestanteToken(token);

    if (tiempoRestante <= 0) {
      if (isAuthenticated) handleLogout();
      return;
    }

    // Cierra la sesión automáticamente en cuanto se cumplan los 3 minutos del JWT
    const timer = setTimeout(() => {
      alert('Tu sesión ha expirado. Por favor inicia sesión nuevamente.');
      handleLogout();
    }, tiempoRestante);

    return () => clearTimeout(timer);
  }, [isAuthenticated]);

  const handleLoginSuccess = (usuario) => {
    setUsuarioActivo(usuario);
    setIsAuthenticated(true);
    setVistaActual('dashboard');
  };

  const renderizarVista = () => {
    switch (vistaActual) {
      case 'dashboard':
        return <Dashboard setVistaActual={setVistaActual} />;
      case 'ejemplares':
        return <Ejemplares />;
      case 'sanidad':
        return <Sanidad />;
      case 'reproduccion':
        return <Reproduccion />;
      case 'nutricion':
        return <NutricionBitacora />;
      case 'bitacora':
        return <Bitacora />;
      case 'reportes':
      case 'admin':
        return <ReportesAdmin usuarioActivo={usuarioActivo} />;
      default:
        return <Dashboard setVistaActual={setVistaActual} />;
    }
  };

  if (!isAuthenticated) {
    if (pantallaAuth === 'recuperar') {
      return <RecuperarClave onVolverLogin={() => setPantallaAuth('login')} />;
    }
    return (
      <Login
        onLoginSuccess={handleLoginSuccess}
        onIrARecuperar={() => setPantallaAuth('recuperar')}
      />
    );
  }

  return (
    <div className="app-layout min-h-screen bg-[#F8F9FA] flex flex-col">
      <Navbar usuarioActivo={usuarioActivo} setIsAuthenticated={setIsAuthenticated} />

      <div className="app-body flex flex-grow">
        <Sidebar
          vistaActual={vistaActual}
          setVistaActual={setVistaActual}
          rolUsuario={usuarioActivo?.rol}
          onLogout={handleLogout}
        />

        <main className="app-content flex-grow p-6">
          {renderizarVista()}
        </main>
      </div>
    </div>
  );
}