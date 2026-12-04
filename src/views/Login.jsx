import React, { useState } from 'react';
import senaLogo from '../assets/sena_logo.png';
import './Login.css';

export default function Login({ onLoginSuccess, onIrARecuperar }) {
  const [credenciales, setCredenciales] = useState({ correo: '', password: '' });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    setCredenciales({ ...credenciales, [e.target.name]: e.target.value });
    setError('');
  };

  const decodificarJwt = (token) => {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      return JSON.parse(atob(base64));
    } catch {
      return {};
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!credenciales.correo || !credenciales.password) {
      setError('Por favor, ingresa tu correo y contraseña.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('http://localhost:8080/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          correo: credenciales.correo.trim(),
          contrasena: credenciales.password
        })
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error('Credenciales incorrectas. Verifica tu correo o contraseña.');
        }
        throw new Error(`Error del servidor (${response.status}).`);
      }

      const data = await response.json();

      if (!data.token) {
        throw new Error('El servidor no devolvió un token de acceso.');
      }

      localStorage.setItem('token', data.token);

      const payload = decodificarJwt(data.token);
      const correoUsuario = payload.sub || credenciales.correo.trim();

      const usuarioAutenticado = {
        correo: correoUsuario,
        nombre: correoUsuario.split('@')[0],
        rol: payload.rol || 'SUPERADMIN'
      };

      localStorage.setItem('usuarioActivo', JSON.stringify(usuarioAutenticado));
      onLoginSuccess(usuarioAutenticado);
    } catch (err) {
      console.error('Error en login:', err);
      setError(err.message || 'No se pudo conectar con el servidor.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-page-container">
      <div className="login-card">
        {/* Panel Izquierdo Institucional */}
        <div className="login-brand-section">
          <h1 className="brand-title">STL EQUINOS</h1>
          <h3 className="brand-subtitle">Sistema de Gestión Equina</h3>

          <p className="brand-description">
            Plataforma integral de trazabilidad biométrica, sanitaria y reproductiva para unidad equina.
          </p>

          <div className="brand-footer">
            <span>Versión 1.0 (2026)</span>
            <span className="status-indicator"></span>
          </div>
        </div>

        {/* Panel Derecho de Formulario */}
        <div className="login-form-section">
          <div className="login-form-content">
            <div className="login-form-header">
              <img
                src={senaLogo}
                alt="Logo SENA"
                className="login-logo-top"
              />
              <h2>Iniciar Sesión</h2>
              <p>Ingresa con tu correo</p>
            </div>

            {error && <div className="login-error-msg">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="login-form-group">
                <label>Correo Electrónico</label>
                <input
                  type="email"
                  name="correo"
                  value={credenciales.correo}
                  onChange={handleChange}
                  className="login-input"
                  placeholder="nombre.apellido@sena.edu.co"
                  autoComplete="email"
                />
              </div>

              <div className="login-form-group">
                <label>Contraseña</label>
                <input
                  type="password"
                  name="password"
                  value={credenciales.password}
                  onChange={handleChange}
                  className="login-input"
                  placeholder="••••••••••••"
                  autoComplete="current-password"
                />
              </div>

              <div className="login-options">
                <label className="login-checkbox-group">
                  <input type="checkbox" /> Recordar credenciales
                </label>
                <button
                  type="button"
                  onClick={onIrARecuperar}
                  className="login-forgot-link"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>

              <button type="submit" className="btn-login" disabled={isLoading}>
                {isLoading ? 'Verificando...' : 'INICIAR SESIÓN'}
              </button>
            </form>

            <p className="login-help-text">
              ¿Necesitas ayuda para ingresar? Contacta a la Mesa de Ayuda Técnica de La Salada.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}