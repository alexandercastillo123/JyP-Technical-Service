import React, { useState } from 'react';
import {
  Users,
  Plus,
  Pencil,
  Trash2,
  Star,
  Phone,
  Mail,
  AlertCircle,
  UserCheck,
} from 'lucide-react';
import { UserEntity } from '../../../domain/types';
import {
  TeamTechnicianModal,
  TeamTechnicianFormData,
} from '../../components/TeamTechnicianModal';

interface BranchTeamViewProps {
  technicians: UserEntity[];
  onCreate: (data: TeamTechnicianFormData) => Promise<void>;
  onUpdate: (usuarioId: string, data: Partial<TeamTechnicianFormData>) => Promise<void>;
  onDelete: (usuarioId: string) => Promise<void>;
}

const PRESTIGE_LABELS: Record<string, string> = {
  high_prestige: 'Alto prestigio',
  other_institute: 'Instituto / otro',
  empirical: 'Empírico',
};

export const BranchTeamView: React.FC<BranchTeamViewProps> = ({
  technicians,
  onCreate,
  onUpdate,
  onDelete,
}) => {
  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingTech, setEditingTech] = useState<UserEntity | undefined>(undefined);
  const [deletingTech, setDeletingTech] = useState<UserEntity | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleOpenCreate = () => {
    setEditingTech(undefined);
    setError(null);
    setModalMode('create');
  };

  const handleOpenEdit = (tech: UserEntity) => {
    setEditingTech(tech);
    setError(null);
    setModalMode('edit');
  };

  const handleSave = async (data: TeamTechnicianFormData) => {
    setBusy(true);
    setError(null);
    try {
      if (modalMode === 'edit' && editingTech) {
        await onUpdate(editingTech.id, data);
      } else {
        await onCreate(data);
      }
      setModalMode(null);
    } catch (e: any) {
      setError(e?.message ?? 'No se pudo guardar el técnico. Revisa los datos e inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingTech) return;
    setBusy(true);
    setError(null);
    try {
      await onDelete(deletingTech.id);
      setDeletingTech(null);
    } catch (e: any) {
      setError(e?.message ?? 'No se pudo dar de baja al técnico.');
      setDeletingTech(null);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAvailable = async (tech: UserEntity, disponible: boolean) => {
    setError(null);
    try {
      await onUpdate(tech.id, { disponible });
    } catch (e: any) {
      setError(e?.message ?? 'No se pudo actualizar la disponibilidad.');
    }
  };

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
        }}
      >
        <div>
          <h2>Mi Equipo de Técnicos</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
            Crea, edita o da de baja a los técnicos internos de tu tienda. Solo reciben trabajos
            que tu sucursal les asigna y no participan del marketplace.
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleOpenCreate}>
          <Plus size={14} /> Nuevo técnico
        </button>
      </div>

      {error && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 14px',
            marginBottom: '16px',
            background: 'rgba(239,68,68,0.08)',
            border: '1px solid var(--danger)',
            borderRadius: '4px',
            color: 'var(--danger)',
            fontSize: '13px',
          }}
        >
          <AlertCircle size={15} />
          <span>{error}</span>
        </div>
      )}

      {technicians.length === 0 ? (
        <div className="cyber-card" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <Users size={36} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ color: 'var(--text-secondary)' }}>Aún no tienes técnicos en tu equipo</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '6px' }}>
            Crea tu primer técnico de tienda para poder asignarle solicitudes directas.
          </p>
          <button className="btn btn-primary btn-sm" style={{ marginTop: '14px' }} onClick={handleOpenCreate}>
            <Plus size={13} /> Crear primer técnico
          </button>
        </div>
      ) : (
        <div className="cyber-card">
          <div className="cyber-card-header">
            <div className="cyber-card-title">
              <Users size={18} color="var(--primary)" />
              <span>{technicians.length} técnico(s) interno(s)</span>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {technicians.map((tech) => (
              <div
                key={tech.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  background: 'var(--bg-surface-2)',
                  borderRadius: '4px',
                  border: '1px solid var(--border)',
                  gap: '12px',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: '220px' }}>
                  <img
                    src={tech.avatarUrl || '/assets/jp_logo_square.png'}
                    alt=""
                    style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '14px' }}>{tech.fullName}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Mail size={11} /> {tech.email}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Phone size={11} /> {tech.phone}
                      {tech.dniRuc && <span>• DNI: {tech.dniRuc}</span>}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      Nivel
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 600 }}>
                      {PRESTIGE_LABELS[tech.academicPrestige ?? 'empirical'] ?? 'Empírico'}
                    </div>
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                      Servicios
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '3px' }}>
                      <Star size={11} color="var(--warning)" /> {tech.completedJobs ?? 0}
                    </div>
                  </div>

                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '12px',
                      cursor: 'pointer',
                      color: tech.isAvailable ? 'var(--primary)' : 'var(--text-muted)',
                      fontWeight: tech.isAvailable ? 700 : 500,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={tech.isAvailable ?? true}
                      onChange={(e) => void handleToggleAvailable(tech, e.target.checked)}
                    />
                    {tech.isAvailable ? 'Disponible' : 'No disponible'}
                  </label>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleOpenEdit(tech)}
                      title="Editar técnico"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}
                      onClick={() => {
                        setError(null);
                        setDeletingTech(tech);
                      }}
                      title="Dar de baja"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {modalMode && (
        <TeamTechnicianModal
          technician={editingTech}
          onClose={() => setModalMode(null)}
          onSave={(data) => void handleSave(data)}
        />
      )}

      {deletingTech && (
        <div className="modal-overlay">
          <div className="modal-container" style={{ maxWidth: '420px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <UserCheck size={18} color="var(--danger)" />
              <h3 style={{ fontSize: '16px' }}>Dar de baja a {deletingTech.fullName}</h3>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.6 }}>
              El técnico perderá acceso a la plataforma. Si tiene servicios en curso, la baja será
              rechazada hasta que se reasignen o completen.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '18px' }}>
              <button className="btn btn-secondary" onClick={() => setDeletingTech(null)} disabled={busy}>
                Cancelar
              </button>
              <button
                className="btn btn-primary"
                style={{ background: 'var(--danger)', borderColor: 'var(--danger)' }}
                onClick={() => void handleConfirmDelete()}
                disabled={busy}
              >
                <Trash2 size={14} /> Confirmar baja
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
