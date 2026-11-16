import React, { useState } from 'react';
import { X, UserCog } from 'lucide-react';
import { UserEntity } from '../../domain/types';

export interface TeamTechnicianFormData {
  nombreCompleto: string;
  correo?: string;
  clave?: string;
  telefono: string;
  documentoEntidad: string;
  nivelPrestigio: string;
  explicacionExperiencia?: string;
  disponible?: boolean;
}

interface TeamTechnicianModalProps {
  /** Técnico existente en modo edición; undefined en modo creación. */
  technician?: UserEntity;
  onClose: () => void;
  onSave: (data: TeamTechnicianFormData) => void;
}

const PRESTIGE_OPTIONS = [
  { value: 'EMPIRICO_SIN_CERTIFICADO', label: 'Empírico (sin certificado)' },
  { value: 'OTRO_INSTITUTO', label: 'Instituto / otro' },
  { value: 'ALTO_PRESTIGIO', label: 'Alto prestigio' },
] as const;

export const TeamTechnicianModal: React.FC<TeamTechnicianModalProps> = ({
  technician,
  onClose,
  onSave,
}) => {
  const isEdit = Boolean(technician);

  const [nombreCompleto, setNombreCompleto] = useState(technician?.fullName ?? '');
  const [correo, setCorreo] = useState(technician?.email ?? '');
  const [clave, setClave] = useState('');
  const [telefono, setTelefono] = useState(technician?.phone ?? '');
  const [documentoEntidad, setDocumentoEntidad] = useState(technician?.dniRuc ?? '');
  const [nivelPrestigio, setNivelPrestigio] = useState<string>(
    technician?.academicPrestige === 'high_prestige'
      ? 'ALTO_PRESTIGIO'
      : technician?.academicPrestige === 'other_institute'
        ? 'OTRO_INSTITUTO'
        : 'EMPIRICO_SIN_CERTIFICADO',
  );
  const [explicacionExperiencia, setExplicacionExperiencia] = useState('');
  const [disponible, setDisponible] = useState(technician?.isAvailable ?? true);
  const [error, setError] = useState<string | null>(null);

  const explicacionRequerida = nivelPrestigio === 'EMPIRICO_SIN_CERTIFICADO';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (explicacionRequerida && explicacionExperiencia.trim().length < 20) {
      setError('Debes justificar la experiencia del técnico con al menos 20 caracteres.');
      return;
    }
    if (!isEdit && clave.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    onSave({
      nombreCompleto: nombreCompleto.trim(),
      correo: isEdit ? undefined : correo.trim(),
      clave: isEdit ? undefined : clave,
      telefono: telefono.trim(),
      documentoEntidad: documentoEntidad.trim(),
      nivelPrestigio,
      explicacionExperiencia: explicacionRequerida ? explicacionExperiencia.trim() : undefined,
      disponible: isEdit ? disponible : undefined,
    });
  };

  return (
    <div className="modal-overlay">
      <div className="modal-container" style={{ maxWidth: '520px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <UserCog size={18} color="var(--primary)" />
            <h3 style={{ fontSize: '16px' }}>
              {isEdit ? `Editar técnico: ${technician?.fullName}` : 'Nuevo técnico de tienda'}
            </h3>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginBottom: '16px' }}>
          Los técnicos de tienda (EMPLEADO_SUCURSAL) solo reciben trabajos asignados por tu sucursal
          y no participan del marketplace.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Nombre completo:</label>
            <input
              type="text"
              required
              minLength={3}
              value={nombreCompleto}
              onChange={(e) => setNombreCompleto(e.target.value)}
              className="form-input"
            />
          </div>

          {!isEdit && (
            <>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Correo (será su usuario de acceso):</label>
                <input
                  type="email"
                  required
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  className="form-input"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Contraseña temporal:</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={clave}
                  onChange={(e) => setClave(e.target.value)}
                  className="form-input"
                />
              </div>
            </>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Teléfono:</label>
              <input
                type="text"
                required
                minLength={6}
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                className="form-input"
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">DNI:</label>
              <input
                type="text"
                required
                minLength={6}
                maxLength={20}
                value={documentoEntidad}
                onChange={(e) => setDocumentoEntidad(e.target.value)}
                className="form-input"
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Nivel académico:</label>
            <select
              value={nivelPrestigio}
              onChange={(e) => setNivelPrestigio(e.target.value)}
              className="form-select"
            >
              {PRESTIGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {explicacionRequerida && (
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">
                Justificación de experiencia (mín. 20 caracteres):
              </label>
              <textarea
                rows={3}
                required
                minLength={20}
                placeholder="Ej: 5 años reparando laptops en taller propio, especializado en cambio de pantallas..."
                value={explicacionExperiencia}
                onChange={(e) => setExplicacionExperiencia(e.target.value)}
                className="form-textarea"
              />
            </div>
          )}

          {isEdit && (
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={disponible}
                  onChange={(e) => setDisponible(e.target.checked)}
                />
                Técnico disponible para nuevas asignaciones
              </label>
            </div>
          )}

          {error && (
            <div style={{ color: 'var(--error)', fontSize: '12px' }}>{error}</div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary">
              {isEdit ? 'Guardar cambios' : 'Crear técnico'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
