import React, { useState } from 'react';
import {
  Radio,
  UserCheck,
  MapPin,
  Clock,
  ArrowRight,
  Filter,
  CheckCircle2,
  AlertCircle,
  Laptop,
} from 'lucide-react';
import { ServiceRequest, ServiceStatus, UserEntity } from '../../../domain/types';

interface LiveDispatchViewProps {
  requests: ServiceRequest[];
  technicians: UserEntity[];
  onUpdateStatus: (requestId: string, newStatus: ServiceStatus) => void;
  onAssignTech: (request: ServiceRequest) => void;
}

export const LiveDispatchView: React.FC<LiveDispatchViewProps> = ({
  requests,
  technicians,
  onUpdateStatus,
  onAssignTech,
}) => {
  const [filterPriority, setFilterPriority] = useState<string>('all');

  const columns: { status: ServiceStatus; label: string; color: string }[] = [
    { status: 'pending', label: '1. Solicitudes Entrantes', color: 'var(--warning)' },
    { status: 'assigned', label: '2. Técnico Asignado', color: 'var(--info)' },
    { status: 'on_the_way', label: '3. En Ruta al Cliente', color: '#8C52FF' },
    { status: 'in_progress', label: '4. En Taller / Sitio', color: 'var(--primary)' },
    { status: 'completed', label: '5. Finalizados', color: 'var(--success)' },
  ];

  const filtered = requests.filter((r) => {
    if (filterPriority !== 'all' && r.priority !== filterPriority) return false;
    return true;
  });

  return (
    <div>
      {/* Title & Filter Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h2>Centro de Despacho en Vivo (Live Dispatch)</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
            Control dinámico de servicios técnicos a domicilio. Mueve estados y asigna especialistas.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Filter size={16} color="var(--text-muted)" />
          <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
            PRIORIDAD:
          </span>
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="form-select"
            style={{ width: '130px', padding: '6px 10px', height: '32px', fontSize: '12px' }}
          >
            <option value="all">Todas</option>
            <option value="urgent">Urgente</option>
            <option value="high">Alta</option>
            <option value="normal">Normal</option>
          </select>
        </div>
      </div>

      {/* Kanban Board Columns */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: '14px',
          alignItems: 'start',
          minHeight: '650px',
        }}
      >
        {columns.map((col) => {
          // EN_PUNTO / EN_DIAGNOSTICO también pertenecen a la fase "En Sitio".
          const columnaEstados: ServiceStatus[] =
            col.status === 'in_progress'
              ? ['on_site', 'in_diagnosis', 'in_progress']
              : [col.status];
          const columnItems = filtered.filter((r) => columnaEstados.includes(r.status));

          return (
            <div
              key={col.status}
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border)',
                borderRadius: '6px',
                display: 'flex',
                flexDirection: 'column',
                maxHeight: 'calc(100vh - 200px)',
              }}
            >
              {/* Column Header */}
              <div
                style={{
                  padding: '12px 14px',
                  borderBottom: '1px solid var(--border)',
                  background: 'var(--bg-surface-2)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderTop: `3px solid ${col.color}`,
                }}
              >
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {col.label}
                </div>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    background: 'var(--bg-input)',
                    padding: '2px 6px',
                    borderRadius: '3px',
                    color: col.color,
                    fontWeight: 700,
                  }}
                >
                  {columnItems.length}
                </span>
              </div>

              {/* Column Cards */}
              <div
                style={{
                  padding: '10px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  overflowY: 'auto',
                  flex: 1,
                }}
              >
                {columnItems.length === 0 ? (
                  <div
                    style={{
                      padding: '24px 10px',
                      textAlign: 'center',
                      color: 'var(--text-muted)',
                      fontSize: '11px',
                      fontStyle: 'italic',
                    }}
                  >
                    Sin solicitudes en esta fase
                  </div>
                ) : (
                  columnItems.map((item) => (
                    <div
                      key={item.id}
                      style={{
                        background: 'var(--bg-input)',
                        border: '1px solid var(--border)',
                        borderRadius: '4px',
                        padding: '12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        transition: 'border-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--primary)')}
                      onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
                    >
                      {/* Ticket header */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--primary)', fontWeight: 700 }}>
                          {item.id}
                        </span>
                        <span className={`chip chip-${item.priority}`} style={{ fontSize: '9px', padding: '1px 5px' }}>
                          {item.priority}
                        </span>
                      </div>

                      {/* Title & Device */}
                      <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                        {item.title}
                      </div>
                      {item.description?.trim() && (
                        <div
                          title={item.description}
                          style={{
                            fontSize: '11px',
                            color: 'var(--text-secondary)',
                            lineHeight: 1.35,
                            display: '-webkit-box',
                            WebkitLineClamp: 2,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                          }}
                        >
                          {item.description}
                        </div>
                      )}
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Laptop size={11} /> {item.deviceBrandModel}
                      </div>

                      {/* Location & Client */}
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={11} color="var(--primary)" /> {item.address}
                      </div>

                      {/* Assigned Tech Info */}
                      <div
                        style={{
                          background: 'var(--bg-surface-2)',
                          padding: '6px 8px',
                          borderRadius: '4px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          fontSize: '11px',
                        }}
                      >
                        {item.technicianName ? (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                            <img
                              src={item.technicianAvatar || ''}
                              alt=""
                              style={{ width: '18px', height: '18px', borderRadius: '50%' }}
                            />
                            <span style={{ fontWeight: 600 }}>{item.technicianName}</span>
                          </div>
                        ) : (
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ width: '100%', fontSize: '10px', padding: '3px 6px' }}
                            onClick={() => onAssignTech(item)}
                          >
                            <UserCheck size={12} /> Asignar Técnico
                          </button>
                        )}
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--primary)' }}>
                          S/. {item.estimatedPrice.toFixed(2)}
                        </span>
                      </div>

                      {/* Move to next stage button */}
                      <div style={{ display: 'flex', gap: '6px', marginTop: '2px' }}>
                        {item.status === 'pending' && (
                          <button
                            className="btn btn-primary btn-sm"
                            style={{ width: '100%', fontSize: '10px' }}
                            onClick={() => onAssignTech(item)}
                          >
                            Despachar <ArrowRight size={12} />
                          </button>
                        )}
                        {item.status === 'assigned' && (
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ width: '100%', fontSize: '10px' }}
                            onClick={() => onUpdateStatus(item.id, 'on_the_way')}
                          >
                            Iniciar Ruta <ArrowRight size={12} />
                          </button>
                        )}
                        {item.status === 'on_the_way' && (
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ width: '100%', fontSize: '10px' }}
                            onClick={() => onUpdateStatus(item.id, 'in_progress')}
                          >
                            Iniciar Diagnóstico <ArrowRight size={12} />
                          </button>
                        )}
                        {item.status === 'in_progress' && (
                          <button
                            className="btn btn-primary btn-sm"
                            style={{ width: '100%', fontSize: '10px', background: 'var(--success)' }}
                            onClick={() => onUpdateStatus(item.id, 'completed')}
                          >
                            <CheckCircle2 size={12} /> Finalizar
                          </button>
                        )}
                        {item.status === 'completed' && (
                          <span style={{ fontSize: '10px', color: 'var(--success)', width: '100%', textAlign: 'center', padding: '2px' }}>
                            ✓ Servicio Cerrado
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
