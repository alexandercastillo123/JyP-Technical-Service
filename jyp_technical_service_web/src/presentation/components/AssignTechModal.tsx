import React, { useState } from 'react';
import { X, UserCheck, Star, Phone } from 'lucide-react';
import { ServiceRequest, UserEntity } from '../../domain/types';

interface AssignTechModalProps {
  request: ServiceRequest;
  technicians: UserEntity[];
  onClose: () => void;
  onAssign: (requestId: string, technicianId: string) => void;
}

export const AssignTechModal: React.FC<AssignTechModalProps> = ({
  request,
  technicians,
  onClose,
  onAssign,
}) => {
  const [selectedTechId, setSelectedTechId] = useState(technicians[0]?.id || '');

  const handleConfirm = () => {
    if (!selectedTechId) return;
    onAssign(request.id, selectedTechId);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h3 style={{ fontSize: '16px' }}>Asignar Técnico de Campo</h3>
            <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}>
              Ticket: {request.id} • {request.categoryLabel}
            </span>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        <div style={{ marginBottom: '16px', background: 'var(--bg-surface-2)', padding: '12px', borderRadius: '4px' }}>
          <div style={{ fontSize: '13px', fontWeight: 700 }}>{request.title}</div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Cliente: {request.clientName} ({request.district}) • {request.address}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Selecciona el Técnico Disponible:</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '240px', overflowY: 'auto' }}>
            {technicians.map((t) => {
              const isSelected = selectedTechId === t.id;

              return (
                <div
                  key={t.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '10px 12px',
                    borderRadius: '4px',
                    background: isSelected ? 'var(--primary-surface)' : 'var(--bg-input)',
                    border: `1px solid ${isSelected ? 'var(--primary)' : 'var(--border)'}`,
                    cursor: 'pointer',
                  }}
                  onClick={() => setSelectedTechId(t.id)}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <img
                      src={t.avatarUrl}
                      alt=""
                      style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '13px', color: isSelected ? 'var(--primary)' : 'var(--text-primary)' }}>
                        {t.fullName}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {t.phone}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--warning)' }}>
                      ★ {t.rating || 4.9}
                    </div>
                    <span className="chip chip-in-progress" style={{ fontSize: '9px', padding: '1px 4px' }}>
                      DISPONIBLE
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
          <button className="btn btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn btn-primary" onClick={handleConfirm}>
            <UserCheck size={14} /> Confirmar Asignación
          </button>
        </div>
      </div>
    </div>
  );
};
