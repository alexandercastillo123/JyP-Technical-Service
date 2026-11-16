import React, { useState } from 'react';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Shield,
  Save,
  CheckCircle,
  Building,
  Key,
  LogOut,
} from 'lucide-react';
import { UserEntity } from '../../../domain/types';

interface ProfileViewProps {
  currentUser: UserEntity;
  onUpdateProfile: (updatedData: Partial<UserEntity>) => void;
  onLogout: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  currentUser,
  onUpdateProfile,
  onLogout,
}) => {
  const [fullName, setFullName] = useState(currentUser.fullName);
  const [phone, setPhone] = useState(currentUser.phone);
  const [email, setEmail] = useState(currentUser.email);
  const [address, setAddress] = useState(currentUser.address || 'Av. Larco 743, Miraflores, Lima');
  const [dniRuc, setDniRuc] = useState(currentUser.dniRuc || '20601829401');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      fullName,
      phone,
      email,
      address,
      dniRuc,
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ marginBottom: '24px' }}>
        <h2>Perfil de Usuario y Configuración de Cuenta</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
          J&P PERIFÉRICOS S.A.C. — Administra tus datos personales, credenciales y vinculación operativa.
        </p>
      </div>

      {savedSuccess && (
        <div
          style={{
            padding: '12px 16px',
            background: 'rgba(0, 230, 118, 0.12)',
            border: '1px solid var(--success)',
            borderRadius: '6px',
            color: 'var(--success)',
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '20px',
          }}
        >
          <CheckCircle size={18} />
          <span>¡Cambios de perfil guardados y sincronizados correctamente en la base de datos!</span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: '24px' }}>
        {/* User Card */}
        <div className="cyber-card" style={{ textAlign: 'center', padding: '24px 16px' }}>
          <img
            src={currentUser.avatarUrl}
            alt={currentUser.fullName}
            style={{
              width: '96px',
              height: '96px',
              borderRadius: '50%',
              objectFit: 'cover',
              border: '3px solid var(--primary)',
              margin: '0 auto 12px',
            }}
          />
          <h3 style={{ fontSize: '16px' }}>{currentUser.fullName}</h3>
          <span className="chip chip-in-progress" style={{ marginTop: '6px' }}>
            {currentUser.role.toUpperCase()}
          </span>

          <div
            style={{
              marginTop: '20px',
              paddingTop: '16px',
              borderTop: '1px solid var(--border)',
              textAlign: 'left',
              fontSize: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Empresa:</span>
              <div style={{ fontWeight: 600 }}>J&P PERIFÉRICOS S.A.C.</div>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>ID de Usuario:</span>
              <div className="mono" style={{ color: 'var(--primary)', fontWeight: 700 }}>
                {currentUser.id}
              </div>
            </div>
            <div>
              <span style={{ color: 'var(--text-muted)' }}>Miembro desde:</span>
              <div>Enero 2026</div>
            </div>
          </div>
        </div>

        {/* Edit Form */}
        <form onSubmit={handleSubmit} className="cyber-card">
          <div className="cyber-card-header">
            <div className="cyber-card-title">
              <User size={18} color="var(--primary)" />
              <span>Información Personal y de Contacto</span>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Nombre Completo / Razón Social:</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="form-input"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div className="form-group">
              <label className="form-label">Correo Electrónico:</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Teléfono Móvil:</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="form-input"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <div className="form-group">
              <label className="form-label">Documento DNI / RUC:</label>
              <input
                type="text"
                value={dniRuc}
                onChange={(e) => setDniRuc(e.target.value)}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Sede Asignada:</label>
              <input
                type="text"
                disabled
                value="J&P Sucursal Miraflores"
                className="form-input"
                style={{ opacity: 0.7 }}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Dirección Fiscal / Residencia:</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="form-input"
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px', alignItems: 'center' }}>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={onLogout}
              style={{ gap: '6px' }}
            >
              <LogOut size={15} /> Cerrar Sesión
            </button>
            <button type="submit" className="btn btn-primary" style={{ padding: '10px 24px' }}>
              <Save size={16} /> Guardar Cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
