import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  authApi,
  fetchSpecialties,
  SpecialtyOption,
} from '../../../data/api/authApi';
import { FilePickerField } from '../../components/FilePickerField';

type Prestige = 'ALTO_PRESTIGIO' | 'OTRO_INSTITUTO' | 'EMPIRICO_SIN_CERTIFICADO';

interface RegisterTechnicianViewProps {
  onRegistered: (email: string, devCode?: string) => void;
  onBack: () => void;
}

const PRESTIGE_OPTIONS: Array<{
  value: Prestige;
  title: string;
  badge: string;
  badgeColor: string;
  subtitle: string;
}> = [
  {
    value: 'ALTO_PRESTIGIO',
    title: 'Certificado de Alto Prestigio',
    badge: 'Prioridad Alta',
    badgeColor: 'var(--primary)',
    subtitle: 'SENATI, UNMSM, UNI, CIBERTEC, TECSUP. Validación prioritaria rápida.',
  },
  {
    value: 'OTRO_INSTITUTO',
    title: 'Otro Instituto o Centro Técnico',
    badge: 'Revisión Extendida',
    badgeColor: 'var(--warning)',
    subtitle: 'Institutos locales, cursos o academias. Evaluación estándar de validez.',
  },
  {
    value: 'EMPIRICO_SIN_CERTIFICADO',
    title: 'Empírico / Por Oficio (Sin Certificado)',
    badge: 'Evaluación Manual',
    badgeColor: 'var(--info)',
    subtitle: 'Sin título formal. Requiere explicación detallada de trayectoria y experiencia.',
  },
];

function isAdult(isoDate: string): boolean {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return false;
  const now = new Date();
  let age = now.getFullYear() - date.getFullYear();
  const m = now.getMonth() - date.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < date.getDate())) age--;
  return age >= 18;
}

export const RegisterTechnicianView: React.FC<RegisterTechnicianViewProps> = ({ onRegistered, onBack }) => {
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [telefono, setTelefono] = useState('');
  const [dni, setDni] = useState('');
  const [fNacimiento, setFNacimiento] = useState('');
  const [clave, setClave] = useState('');
  const [dniFront, setDniFront] = useState<File | null>(null);
  const [dniBack, setDniBack] = useState<File | null>(null);
  const [prestige, setPrestige] = useState<Prestige>('ALTO_PRESTIGIO');
  const [institucion, setInstitucion] = useState('SENATI');
  const [certTitulo, setCertTitulo] = useState('Técnico en Soporte y Redes');
  const [certFile, setCertFile] = useState<File | null>(null);
  const [bioEmpirica, setBioEmpirica] = useState('');
  const [especialidades, setEspecialidades] = useState<number[]>([]);
  const [catalogo, setCatalogo] = useState<SpecialtyOption[] | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isEmpirical = prestige === 'EMPIRICO_SIN_CERTIFICADO';

  useEffect(() => {
    let cancelled = false;
    fetchSpecialties()
      .then((list) => { if (!cancelled) setCatalogo(list); })
      .catch(() => { if (!cancelled) setCatalogo([]); });
    return () => { cancelled = true; };
  }, []);

  const toggleSpecialty = (id: number) => {
    setEspecialidades((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    if (!isAdult(fNacimiento)) {
      setError('Debes ser mayor de 18 años para registrarte en J&P.');
      return;
    }
    if (!dniFront || !dniBack) {
      setError('Adjunta las fotos de tu documento de identidad (frontal y dorsal).');
      return;
    }
    if (!isEmpirical && !certFile) {
      setError('Adjunta el certificado que acredita tu nivel de formación.');
      return;
    }
    if (especialidades.length === 0) {
      setError('Selecciona al menos una especialidad que atiendes.');
      return;
    }
    if (isEmpirical && bioEmpirica.trim().length < 20) {
      setError('Detalla tu experiencia práctica (mínimo 20 caracteres).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.registerTechnician({
        nombre_completo: nombre,
        correo,
        clave,
        f_nacimiento: fNacimiento,
        telefono,
        documento_entidad: dni,
        nivel_prestigio_academico: prestige,
        explicacion_experiencia: isEmpirical ? bioEmpirica : undefined,
        especialidades,
        certificado: isEmpirical
          ? undefined
          : {
              titulo: certTitulo.trim() || 'Certificado técnico',
              institucion: institucion.trim() || 'Instituto no especificado',
              nivel_prestigio: prestige === 'ALTO_PRESTIGIO' ? 'ALTO_PRESTIGIO' : 'OTRO_INSTITUTO',
            },
        files: { dniFront, dniBack, certificado: certFile },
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
          <h1 className="login-left-title">Únete como Técnico IT</h1>
          <p className="login-left-subtitle">
            Postula a solicitudes con el modelo inDrive, fija tus tarifas y aumenta tus
            ingresos. El administrador verificará tu expediente para darte de alta.
          </p>
        </div>
      </div>

      <div className="login-right">
        <div className="login-form-card" style={{ maxWidth: 580, maxHeight: '92vh', overflowY: 'auto' }}>
          <button
            onClick={onBack}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12, marginBottom: 14, padding: 0 }}
          >
            <ArrowLeft size={14} /> Cambiar tipo de cuenta
          </button>

          <h2 style={{ fontSize: 19, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>
            Solicitud de registro de Técnico
          </h2>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 16 }}>
            Tu perfil quedará pendiente de aprobación del administrador tras la verificación del correo.
          </p>

          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{ padding: '10px 12px', background: 'var(--danger-surface)', border: '1px solid var(--danger)', borderRadius: 6, color: 'var(--danger)', fontSize: 12, marginBottom: 14 }}>
                {error}
              </div>
            )}

            <span className="form-label" style={{ display: 'block', margin: '4px 0 10px', fontWeight: 700 }}>1. Datos personales y DNI</span>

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

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Número de DNI:</label>
                <input className="form-input" required minLength={8} maxLength={8} pattern="\d{8}" inputMode="numeric" value={dni} onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))} />
              </div>
              <div className="form-group">
                <label className="form-label">Fecha de nacimiento:</label>
                <input className="form-input" type="date" required value={fNacimiento} onChange={(e) => setFNacimiento(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Contraseña:</label>
                <input className="form-input" type="password" required minLength={6} value={clave} onChange={(e) => setClave(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, margin: '6px 0 18px' }}>
              <FilePickerField label="DNI Frontal" file={dniFront} onChange={setDniFront} />
              <FilePickerField label="DNI Dorsal" file={dniBack} onChange={setDniBack} />
            </div>

            <span className="form-label" style={{ display: 'block', margin: '4px 0 6px', fontWeight: 700 }}>2. Nivel de acreditación y certificados</span>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 10 }}>
              El administrador en la web verificará tu expediente para darte de alta.
            </span>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
              {PRESTIGE_OPTIONS.map((opt) => {
                const selected = prestige === opt.value;
                return (
                  <button
                    type="button"
                    key={opt.value}
                    onClick={() => setPrestige(opt.value)}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      padding: 12,
                      textAlign: 'left',
                      background: selected ? 'var(--primary-surface)' : 'var(--bg-input)',
                      border: `1.5px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
                      borderRadius: 10,
                      cursor: 'pointer',
                    }}
                  >
                    <input type="radio" checked={selected} onChange={() => setPrestige(opt.value)} style={{ marginTop: 3 }} />
                    <span style={{ flex: 1 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 13, color: selected ? 'var(--primary)' : 'var(--text-primary)' }}>{opt.title}</strong>
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 6, color: opt.badgeColor, background: `color-mix(in srgb, ${opt.badgeColor} 12%, transparent)` }}>
                          {opt.badge}
                        </span>
                      </span>
                      <span style={{ display: 'block', fontSize: 11, color: 'var(--text-secondary)', marginTop: 3 }}>{opt.subtitle}</span>
                    </span>
                  </button>
                );
              })}
            </div>

            {!isEmpirical ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Institución emisora:</label>
                    <input className="form-input" required value={institucion} onChange={(e) => setInstitucion(e.target.value)} placeholder="Ej. SENATI" />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    <label className="form-label">Título de la certificación:</label>
                    <input className="form-input" required value={certTitulo} onChange={(e) => setCertTitulo(e.target.value)} />
                  </div>
                </div>
                <FilePickerField label="Certificado (foto o PDF)" file={certFile} onChange={setCertFile} acceptDocs hint="JPG, PNG, WEBP o PDF — máx. 5 MB" />
              </div>
            ) : (
              <div className="form-group" style={{ marginBottom: 18 }}>
                <label className="form-label">Explicación de experiencia práctica (mín. 20 caracteres):</label>
                <textarea
                  className="form-input"
                  rows={4}
                  required
                  minLength={20}
                  value={bioEmpirica}
                  onChange={(e) => setBioEmpirica(e.target.value)}
                  placeholder="Ej: Soy técnico de computadoras desde los 17 años en Wilson CompuPlaza, con más de 8 años armando PCs gamer y haciendo microsoldadura..."
                  style={{ resize: 'vertical', fontFamily: 'inherit' }}
                />
              </div>
            )}

            <span className="form-label" style={{ display: 'block', margin: '4px 0 6px', fontWeight: 700 }}>3. Especialidades que atiendes</span>
            <span style={{ fontSize: 11, color: 'var(--text-secondary)', display: 'block', marginBottom: 10 }}>
              Tus especialidades ayudan al algoritmo a notificarte solicitudes acordes a tu perfil.
            </span>

            {catalogo === null ? (
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>Cargando catálogo de especialidades...</div>
            ) : catalogo.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--danger)', marginBottom: 14 }}>
                No se pudo cargar el catálogo de especialidades. Revisa tu conexión.
              </div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
                {catalogo.map((s) => {
                  const selected = especialidades.includes(s.id);
                  return (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() => toggleSpecialty(s.id)}
                      style={{
                        padding: '6px 12px',
                        fontSize: 12,
                        borderRadius: 999,
                        cursor: 'pointer',
                        border: `1.5px solid ${selected ? 'var(--primary)' : 'var(--border)'}`,
                        background: selected ? 'var(--primary-surface)' : 'var(--bg-input)',
                        color: selected ? 'var(--primary)' : 'var(--text-secondary)',
                        fontWeight: selected ? 700 : 500,
                      }}
                    >
                      {s.nombre}
                    </button>
                  );
                })}
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: '100%', padding: 12, fontSize: 14 }}>
              {submitting ? 'Enviando solicitud...' : 'Enviar solicitud de registro'} <ArrowRight size={16} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
