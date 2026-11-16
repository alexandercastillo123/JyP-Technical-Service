import React, { useState, useEffect } from 'react';
import {
  Lock,
  Mail,
  Sun,
  Moon,
  ArrowRight,
  CheckCircle,
  Clock,
  MapPin,
} from 'lucide-react';

interface LoginViewProps {
  onLogin: (email: string, password: string) => Promise<boolean>;
  onGoRegister: () => void;
  onGoForgot: () => void;
  error?: string;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLogin,
  onGoRegister,
  onGoForgot,
  error: externalError,
  theme,
  onToggleTheme,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1200);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (externalError) setError(externalError);
  }, [externalError]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const ok = await onLogin(email.trim(), password);
      if (!ok) setError('Credenciales inválidas o cuenta no verificada.');
    } catch {
      setError('No se pudo conectar con el servidor.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-split">
      {/* Entry Loading Animation */}
      <div className={`login-loading ${loading ? 'visible' : ''}`}>
        <div className="login-loading-inner">
          <img
            src="/assets/jp_logo.png"
            alt="J&P PERIFÉRICOS S.A.C."
            className="login-loading-logo"
          />
          <div className="login-spinner">
            <div className="login-spinner-ring"></div>
            <div className="login-spinner-ring"></div>
            <div className="login-spinner-ring"></div>
          </div>
          <p className="login-loading-text">Inicializando plataforma...</p>
        </div>
      </div>

      {/* Theme Toggle — top right of the form panel */}
      <div className="login-theme-toggle">
        <button
          className="theme-toggle-btn"
          onClick={onToggleTheme}
          title={`Cambiar a modo ${theme === 'dark' ? 'claro' : 'oscuro'}`}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      {/* LEFT PANEL — illustration + short info */}
      <div className="login-left">
        <div className="login-left-bg" />

        {/* Decorative SVG circuit illustration */}
        <svg
          className="login-left-illustration"
          width="100%"
          height="100%"
          viewBox="0 0 480 600"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="gradLines" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.08)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.03)" />
            </linearGradient>
          </defs>

          {/* circuit nodes */}
          <circle cx="120" cy="100" r="4" fill="rgba(255,255,255,0.25)" />
          <circle cx="360" cy="90" r="4" fill="rgba(255,255,255,0.25)" />
          <circle cx="200" cy="260" r="5" fill="rgba(255,255,255,0.35)" />
          <circle cx="300" cy="260" r="4" fill="rgba(255,255,255,0.25)" />
          <circle cx="140" cy="420" r="4" fill="rgba(255,255,255,0.25)" />
          <circle cx="380" cy="430" r="5" fill="rgba(255,255,255,0.35)" />
          <circle cx="240" cy="520" r="4" fill="rgba(255,255,255,0.25)" />

          {/* circuit lines */}
          <path
            d="M120 100 C180 100, 190 260, 200 260"
            stroke="url(#gradLines)"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M360 90 C310 90, 300 255, 300 260"
            stroke="url(#gradLines)"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M200 260 L200 420"
            stroke="url(#gradLines)"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M300 260 C340 260, 380 430, 380 430"
            stroke="url(#gradLines)"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M380 430 C310 430, 260 520, 240 520"
            stroke="url(#gradLines)"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M360 90 C380 110, 390 260, 380 270"
            stroke="url(#gradLines)"
            strokeWidth="1"
            fill="none"
            opacity="0.3"
          />

          {/* hexagonal grid pattern */}
          <g opacity="0.15">
            <polygon points="80,160 95,150 110,160 95,170" fill="rgba(255,255,255,0.15)" />
            <polygon points="400,170 415,160 430,170 415,180" fill="rgba(255,255,255,0.15)" />
            <polygon points="300,400 315,390 330,400 315,410" fill="rgba(255,255,255,0.15)" />
            <polygon points="120,460 135,450 150,460 135,470" fill="rgba(255,255,255,0.15)" />
          </g>
        </svg>

        <div className="login-left-content">
          <img
            src="/assets/logo_blanco.png"
            alt="J&P PERIFÉRICOS S.A.C."
            className="login-left-logo"
          />

          <h1 className="login-left-title">
            Plataforma de Operaciones IT
          </h1>

          <p className="login-left-subtitle">
            Solución integral de soporte técnico con cobertura geolocalizada
            y gestión de servicios en tiempo real.
          </p>

          <ul className="login-left-features">
            <li>
              <CheckCircle size={16} />
              <span>Soporte técnico en domicilio o sucursal</span>
            </li>
            <li>
              <Clock size={16} />
              <span>Agenda y seguimiento en tiempo real</span>
            </li>
            <li>
              <MapPin size={16} />
              <span>Cobertura en todo el área metropolitana</span>
            </li>
          </ul>

          <div className="login-left-tag">
            J&P PERIFÉRICOS S.A.C. — RUC 20601829401
          </div>
        </div>
      </div>

      {/* RIGHT PANEL — login form only */}
      <div className="login-right">
        <div className="login-form-card">
          {/* Brand Logo Header */}
          <div style={{ textAlign: 'center', marginBottom: '28px' }}>
            <img
              src="/assets/jp_logo.png"
              alt="J&P PERIFÉRICOS S.A.C."
              style={{
                height: '64px',
                objectFit: 'contain',
                marginBottom: '12px',
                filter: theme === 'dark' ? 'drop-shadow(0 0 12px rgba(44, 31, 243, 0.6))' : 'none',
              }}
            />
            <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>
              Plataforma de Operaciones IT
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
              J&P PERIFÉRICOS S.A.C. — Acceso a Terminal y Servicios
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit}>
            {error && (
              <div
                style={{
                  padding: '10px 12px',
                  background: 'var(--danger-surface)',
                  border: '1px solid var(--danger)',
                  borderRadius: '6px',
                  color: 'var(--danger)',
                  fontSize: '12px',
                  marginBottom: '16px',
                }}
              >
                {error}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Correo Corporativo / Usuario:</label>
              <div style={{ position: 'relative' }}>
                <Mail
                  size={16}
                  color="var(--text-muted)"
                  style={{ position: 'absolute', left: '12px', top: '13px' }}
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '38px' }}
                />
              </div>
            </div>

            <div className="form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label className="form-label">Contraseña de Seguridad:</label>
                <button
                  type="button"
                  onClick={onGoForgot}
                  style={{ fontSize: 11, color: 'var(--primary)', cursor: 'pointer', background: 'none', border: 'none', padding: 0 }}
                >
                  ¿Olvidaste tu clave?
                </button>
              </div>
              <div style={{ position: 'relative' }}>
                <Lock
                  size={16}
                  color="var(--text-muted)"
                  style={{ position: 'absolute', left: '12px', top: '13px' }}
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="form-input"
                  style={{ paddingLeft: '38px' }}
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
              style={{ width: '100%', padding: '12px', fontSize: '14px', marginTop: '10px' }}
            >
              {submitting ? 'Iniciando sesión...' : 'Iniciar Sesión'} <ArrowRight size={16} />
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: 18 }}>
            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              ¿No tienes cuenta?{' '}
            </span>
            <button
              type="button"
              onClick={onGoRegister}
              style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)', cursor: 'pointer', background: 'none', border: 'none', padding: 0 }}
            >
              Regístrate aquí
            </button>
          </div>

          <div style={{ textAlign: 'center', marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              © 2026 J&P PERIFÉRICOS S.A.C. — RUC 20601829401. Todos los derechos reservados.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
