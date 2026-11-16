import React, { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { authApi } from '../../../data/api/authApi';
import { FilePickerField } from '../../components/FilePickerField';

interface RegisterBranchViewProps {
  onRegistered: (email: string, devCode?: string) => void;
  onBack: () => void;
}

export const RegisterBranchView: React.FC<RegisterBranchViewProps> = ({ onRegistered, onBack }) => {
  const [nombreSucursal, setNombreSucursal] = useState('');
  const [ruc, setRuc] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [direccion, setDireccion] = useState('');
  const [distrito, setDistrito] = useState('Miraflores');
  const [clave, setClave] = useState('');
  const [fachada, setFachada] = useState<File | null>(null);
  const [licencia, setLicencia] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!fachada || !licencia) {
      setError('Adjunta la foto de fachada y la licencia de funcionamiento.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.registerBranch({
        nombre_completo: nombreSucursal, // representante (nombre comercial en el móvil)
        correo,
        clave,
        telefono,
        nombre_sucursal: nombreSucursal,
        ruc,
        direccion,
        distrito,
        files: { fachada, licencia },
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
          <h1 className="login-left-title">Registrar Sucursal Externa</h1>
          <p className="login-left-subtitle">
            Publica tu catálogo de productos, vende con Culqi y atiende servicios con
            tus propios técnicos de planta. El administrador central validará tus archivos.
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

          <h2 style={{ fontSize: 19, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>
            Solicitud de registro de Tienda / Sucursal
          </h2>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
            Tu tienda quedará pendiente hasta que el administrador apruebe tu expediente.
          </p>

          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{ padding: '10px 12px', background: 'var(--danger-surface)', border: '1px solid var(--danger)', borderRadius: 6, color: 'var(--danger)', fontSize: 12, marginBottom: 14 }}>
                {error}
              </div>
            )}

            <span className="form-label" style={{ display: 'block', margin: '4px 0 10px', fontWeight: 700 }}>1. Datos de la empresa y ubicación</span>

            <div className="form-group">
              <label className="form-label">Nombre comercial de la Tienda / Sucursal:</label>
              <input className="form-input" required minLength={3} value={nombreSucursal} onChange={(e) => setNombreSucursal(e.target.value)} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Número de RUC (11 dígitos):</label>
                <input className="form-input" required minLength={11} maxLength={11} pattern="\d{11}" inputMode="numeric" value={ruc} onChange={(e) => setRuc(e.target.value.replace(/\D/g, ''))} />
              </div>
              <div className="form-group">
                <label className="form-label">Correo de contacto corporativo:</label>
                <input className="form-input" type="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Teléfono de atención:</label>
                <input className="form-input" type="tel" required minLength={7} value={telefono} onChange={(e) => setTelefono(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Distrito:</label>
                <input className="form-input" required minLength={2} value={distrito} onChange={(e) => setDistrito(e.target.value)} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Dirección física del local:</label>
              <input className="form-input" required minLength={5} value={direccion} onChange={(e) => setDireccion(e.target.value)} />
            </div>

            <div className="form-group">
              <label className="form-label">Contraseña para panel administrativo:</label>
              <input className="form-input" type="password" required minLength={6} value={clave} onChange={(e) => setClave(e.target.value)} />
            </div>

            <span className="form-label" style={{ display: 'block', margin: '14px 0 6px', fontWeight: 700 }}>2. Evidencia física y legal</span>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 10 }}>
              El administrador central de J&P validará estos archivos en su panel web.
            </span>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 18 }}>
              <FilePickerField label="Foto de Fachada" file={fachada} onChange={setFachada} />
              <FilePickerField label="Licencia / Ficha RUC" file={licencia} onChange={setLicencia} acceptDocs hint="JPG, PNG, WEBP o PDF — máx. 5 MB" />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: '100%', padding: 12, fontSize: 14 }}>
              {submitting ? 'Enviando solicitud...' : 'Enviar solicitud de sucursal'} <ArrowRight size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
