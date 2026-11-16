import React from 'react';
import { User, Wrench, Store, ArrowLeft } from 'lucide-react';

export type RegisterAccountType = 'client' | 'technician' | 'branch';

interface RegisterViewProps {
  onSelectType: (type: RegisterAccountType) => void;
  onBackToLogin: () => void;
}

const OPTIONS: Array<{
  type: RegisterAccountType;
  icon: React.ReactNode;
  color: string;
  title: string;
  subtitle: string;
  badge: string;
}> = [
  {
    type: 'client',
    icon: <User size={22} />,
    color: 'var(--client-color)',
    title: 'Cliente',
    subtitle: 'Solicita servicios técnicos a domicilio y compra partes IT en tiendas oficiales.',
    badge: 'Activación por correo',
  },
  {
    type: 'technician',
    icon: <Wrench size={22} />,
    color: 'var(--tech-color)',
    title: 'Técnico independiente',
    subtitle: 'Postula a solicitudes con el modelo inDrive, fija tus tarifas y crece con tu prestigio.',
    badge: 'Requiere verificación de certificados',
  },
  {
    type: 'branch',
    icon: <Store size={22} />,
    color: 'var(--branch-color)',
    title: 'Tienda / Sucursal',
    subtitle: 'Publica tu catálogo, vende en línea y atiende servicios con tus técnicos de planta.',
    badge: 'Aprobación del administrador',
  },
];

/** Paso 1 del registro: elección del tipo de cuenta (paridad con account_type_screen del móvil). */
export const RegisterView: React.FC<RegisterViewProps> = ({ onSelectType, onBackToLogin }) => {
  return (
    <div className="login-split">
      <div className="login-left">
        <div className="login-left-bg" />
        <div className="login-left-content">
          <img src="/assets/logo_blanco.png" alt="J&P PERIFÉRICOS S.A.C." className="login-left-logo" />
          <h1 className="login-left-title">Crea tu cuenta en J&P</h1>
          <p className="login-left-subtitle">
            Elige tu perfil. Todos los registros pasan por verificación de identidad
            y código de confirmación enviado a tu correo.
          </p>
        </div>
      </div>

      <div className="login-right">
        <div className="login-form-card" style={{ maxWidth: 520 }}>
          <button
            onClick={onBackToLogin}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              background: 'none',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              fontSize: 12,
              marginBottom: 16,
              padding: 0,
            }}
          >
            <ArrowLeft size={14} /> Volver a iniciar sesión
          </button>

          <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>
            ¿Cómo quieres unirte?
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginBottom: 22 }}>
            Selecciona el tipo de cuenta que vas a crear.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {OPTIONS.map((opt) => (
              <button
                key={opt.type}
                onClick={() => onSelectType(opt.type)}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 14,
                  padding: '16px',
                  textAlign: 'left',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  cursor: 'pointer',
                  transition: 'border-color .15s, transform .1s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = opt.color;
                  e.currentTarget.style.transform = 'translateY(-1px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border)';
                  e.currentTarget.style.transform = 'none';
                }}
              >
                <span
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 10,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: opt.color,
                    background: `color-mix(in srgb, ${opt.color} 14%, transparent)`,
                    flexShrink: 0,
                  }}
                >
                  {opt.icon}
                </span>
                <span style={{ flex: 1 }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 14, color: 'var(--text-primary)' }}>{opt.title}</strong>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: 6,
                        color: opt.color,
                        background: `color-mix(in srgb, ${opt.color} 12%, transparent)`,
                      }}
                    >
                      {opt.badge}
                    </span>
                  </span>
                  <span style={{ display: 'block', fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, lineHeight: 1.45 }}>
                    {opt.subtitle}
                  </span>
                </span>
              </button>
            ))}
          </div>

          <div style={{ textAlign: 'center', marginTop: 24, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              © 2026 J&P PERIFÉRICOS S.A.C. — RUC 20601829401
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
