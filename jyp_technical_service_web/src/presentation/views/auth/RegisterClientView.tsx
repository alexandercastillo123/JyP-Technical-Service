import React, { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { authApi } from '../../../data/api/authApi';
import { FilePickerField } from '../../components/FilePickerField';

interface RegisterClientViewProps {
  onRegistered: (email: string, devCode?: string) => void;
  onBack: () => void;
}

function isAdult(isoDate: string): boolean {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return false;
  const now = new Date();
  let age = now.getFullYear() - date.getFullYear();
  const m = now.getMonth() - date.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < date.getDate())) age--;
  return age >= 18;
}

export const RegisterClientView: React.FC<RegisterClientViewProps> = ({ onRegistered, onBack }) => {
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [dni, setDni] = useState('');
  const [fNacimiento, setFNacimiento] = useState('');
  const [clave, setClave] = useState('');
  const [dniFront, setDniFront] = useState<File | null>(null);
  const [dniBack, setDniBack] = useState<File | null>(null);
  const [aceptaTerminos, setAceptaTerminos] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!isAdult(fNacimiento)) {
      setError('Debes ser mayor de 18 años para registrarte en J&P.');
      return;
    }
    if (!dniFront || !dniBack) {
      setError('Adjunta ambas fotos de tu documento de identidad (frontal y dorsal).');
      return;
    }
    if (!aceptaTerminos) {
      setError('Debes declarar ser mayor de edad y aceptar los términos y condiciones.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.registerClient({
        nombre_completo: nombre,
        correo,
        clave,
        f_nacimiento: fNacimiento,
        telefono,
        documento_entidad: dni,
        files: { dniFront, dniBack },
      });
      onRegistered(correo.trim(), res.codigo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo registrar. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-split">
      <div className="login-left">
        <div className="login-left-bg" />
        <div className="login-left-content">
          <img src="/assets/logo_blanco.png" alt="J&P PERIFÉRICOS S.A.C." className="login-left-logo" />
          <h1 className="login-left-title">Registro de Cliente</h1>
          <p className="login-left-subtitle">
            Solicita servicios técnicos a domicilio con precios justos calculados por
            algoritmo y compra en tiendas verificadas.
          </p>
        </div>
      </div>

      <div className="login-right">
        <div className="login-form-card" style={{ maxWidth: 560, maxHeight: '92vh', overflowY: 'auto' }}>
          <button
            onClick={onBack}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12, marginBottom: 14, padding: 0 }}
          >
            <ArrowLeft size={14} /> Cambiar tipo de cuenta
          </button>

          <h2 style={{ fontSize: 19, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 16 }}>
            Crear cuenta de Cliente
          </h2>

          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{ padding: '10px 12px', background: 'var(--danger-surface)', border: '1px solid var(--danger)', borderRadius: 6, color: 'var(--danger)', fontSize: 12, marginBottom: 14 }}>
                {error}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Nombre completo:</label>
              <input className="form-input" required minLength={3} value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Correo electrónico:</label>
                <input className="form-input" type="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Teléfono celular:</label>
                <input className="form-input" type="tel" required minLength={9} value={telefono} onChange={(e) => setTelefono(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Número de DNI:</label>
                <input className="form-input" required minLength={8} maxLength={8} pattern="\d{8}" inputMode="numeric" value={dni} onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))} />
              </div>
              <div className="form-group">
                <label className="form-label">Fecha de nacimiento:</label>
                <input className="form-input" type="date" required value={fNacimiento} onChange={(e) => setFNacimiento(e.target.value)} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Contraseña de acceso:</label>
              <input className="form-input" type="password" required minLength={6} value={clave} onChange={(e) => setClave(e.target.value)} />
            </div>

            <div style={{ margin: '18px 0 10px' }}>
              <span className="form-label" style={{ display: 'block', marginBottom: 4 }}>
                Verificación de identidad y mayoría de edad (+18)
              </span>
              <span style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                Por seguridad en servicios a domicilio, adjunta foto de tu DNI (JPG, PNG o WEBP, máx. 5 MB).
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
              <FilePickerField label="DNI Frontal" file={dniFront} onChange={setDniFront} />
              <FilePickerField label="DNI Dorsal" file={dniBack} onChange={setDniBack} />
            </div>

            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, cursor: 'pointer', marginBottom: 16 }}>
              <input
                type="checkbox"
                checked={aceptaTerminos}
                onChange={(e) => setAceptaTerminos(e.target.checked)}
                style={{ marginTop: 2 }}
              />
              <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Declaro ser mayor de edad y acepto los{' '}
                <strong style={{ color: 'var(--primary)' }}>Términos y Condiciones</strong> de J&P.
              </span>
            </label>

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: '100%', padding: 12, fontSize: 14 }}>
              {submitting ? 'Registrando...' : 'Crear cuenta y recibir código'} <ArrowRight size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
