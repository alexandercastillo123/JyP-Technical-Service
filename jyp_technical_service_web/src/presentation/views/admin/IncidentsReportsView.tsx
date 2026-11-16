import React, { useState } from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle2, UserX, Clock, MessageSquare, ChevronRight } from 'lucide-react';

interface IncidentReport {
  id: string;
  reportadoPor: string;
  reportadoPorRol: 'CLIENTE' | 'TECNICO' | 'SUCURSAL';
  usuarioAcusado: string;
  usuarioAcusadoRol: 'CLIENTE' | 'TECNICO';
  motivo: string;
  descripcion: string;
  fecha: string;
  servicioId?: string;
  estado: 'PENDIENTE' | 'EN_REVISION' | 'RESUELTO' | 'SANCIONADO';
  evidenciaUrl?: string;
}

// Carga las incidencias reales desde el backend (bandeja del admin)
import { useEffect } from 'react';
import { api } from '../../../data/api/apiClient';

interface RawIncident {
  id: number;
  denunciante_nombre?: string;
  denunciado_nombre?: string;
  tipo_incidencia?: string;
  descripcion?: string;
  SolicitudServicio_id?: number | null;
  estado_resolucion?: string;
  evidencia_url?: string | null;
  creado_en?: string;
  resolucion_admin?: string | null;
}

const ESTADO_MAP: Record<string, IncidentReport['estado']> = {
  PENDIENTE: 'PENDIENTE',
  EN_REVISION: 'EN_REVISION',
  RESUELTO: 'RESUELTO',
  SANCIONADO: 'SANCIONADO',
  DESESTIMADO: 'RESUELTO',
};

function mapIncident(j: RawIncident): IncidentReport {
  const fecha = j.creado_en ? new Date(j.creado_en) : new Date();
  return {
    id: `INC-${String(j.id).padStart(4, '0')}`,
    reportadoPor: j.denunciante_nombre ?? 'Usuario',
    reportadoPorRol: 'CLIENTE',
    usuarioAcusado: j.denunciado_nombre ?? 'Usuario',
    usuarioAcusadoRol: 'TECNICO',
    motivo: j.tipo_incidencia?.replace(/_/g, ' ') ?? 'Incidencia',
    descripcion: j.descripcion ?? '',
    fecha: fecha.toLocaleDateString('es-PE', { day: '2-digit', month: 'short' }) +
      ', ' +
      fecha.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' }),
    servicioId: j.SolicitudServicio_id ? String(j.SolicitudServicio_id) : undefined,
    estado: ESTADO_MAP[j.estado_resolucion ?? 'PENDIENTE'] ?? 'PENDIENTE',
    evidenciaUrl: j.evidencia_url ?? undefined,
  };
}

export const IncidentsReportsView: React.FC = () => {
  const [incidents, setIncidents] = useState<IncidentReport[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<IncidentReport | null>(null);

  useEffect(() => {
    void api
      .get<{ incidencias: RawIncident[] }>('/admin/incidents')
      .then((res) => setIncidents((res.incidencias ?? []).map(mapIncident)))
      .catch(() => setIncidents([]));
  }, []);

  const handleResolve = (id: string, action: 'RESUELTO' | 'SANCIONADO') => {
    const numericId = Number(id.replace('INC-', ''));
    void api
      .put(`/admin/incidents/${numericId}/resolve`, {
        estado: action,
        resolucion:
          action === 'SANCIONADO'
            ? 'Sanción aplicada por el administrador (-0.20 puntos de reputación).'
            : 'Expediente revisado y cerrado conforme.',
        sancion_puntos: action === 'SANCIONADO' ? 0.2 : undefined,
      })
      .then(() => {
        setIncidents((prev) =>
          prev.map((inc) => (inc.id === id ? { ...inc, estado: action } : inc)),
        );
        if (selectedIncident && selectedIncident.id === id) {
          setSelectedIncident({ ...selectedIncident, estado: action });
        }
      })
      .catch(() => undefined);
  };

  return (
    <div className="view-container">
      {/* Header */}
      <div className="view-header" style={{ marginBottom: '24px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
          Auditoría de Incidencias & Seguridad Comunitaria
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: '4px 0 0' }}>
          Gestión de reportes entre clientes y especialistas técnicos para salvaguardar la confianza de la plataforma.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
        {/* List of Reports */}
        <div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {incidents.map((inc) => {
              const isSelected = selectedIncident?.id === inc.id;

              let statusColor = 'var(--warning)';
              let statusBg = 'rgba(255, 179, 0, 0.12)';
              if (inc.estado === 'RESUELTO') {
                statusColor = 'var(--success)';
                statusBg = 'rgba(0, 230, 118, 0.12)';
              } else if (inc.estado === 'SANCIONADO') {
                statusColor = 'var(--danger)';
                statusBg = 'rgba(255, 42, 66, 0.12)';
              }

              return (
                <div
                  key={inc.id}
                  onClick={() => setSelectedIncident(inc)}
                  style={{
                    backgroundColor: 'var(--bg-card)',
                    borderRadius: '16px',
                    border: `1px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-color)'}`,
                    padding: '18px',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <AlertTriangle size={16} color="var(--warning)" />
                      <span style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '13px' }}>
                        {inc.id}
                      </span>
                      {inc.servicioId && (
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                          • Orden #{inc.servicioId}
                        </span>
                      )}
                    </div>
                    <span
                      style={{
                        padding: '3px 8px',
                        borderRadius: '12px',
                        fontSize: '11px',
                        fontWeight: 700,
                        backgroundColor: statusBg,
                        color: statusColor,
                      }}
                    >
                      {inc.estado}
                    </span>
                  </div>

                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '14px', marginBottom: '6px' }}>
                    {inc.motivo}
                  </div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '12px', lineHeight: 1.4 }}>
                    {inc.descripcion}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
                    <div>
                      Reporta: <strong>{inc.reportadoPor}</strong> ({inc.reportadoPorRol}) → Acusa a: <strong>{inc.usuarioAcusado}</strong>
                    </div>
                    <div>{inc.fecha}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Details & Actions Panel */}
        <div>
          {selectedIncident ? (
            <div
              style={{
                backgroundColor: 'var(--bg-card)',
                borderRadius: '18px',
                border: '1px solid var(--border-color)',
                padding: '24px',
              }}
            >
              <h3 style={{ margin: '0 0 16px', color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800 }}>
                Expediente de Caso {selectedIncident.id}
              </h3>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '24px' }}>
                <div style={{ backgroundColor: 'rgba(255,255,255,0.03)', padding: '14px', borderRadius: '12px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Parte Denunciante</div>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '14px', marginTop: '2px' }}>
                    {selectedIncident.reportadoPor}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--accent-primary)' }}>Rol: {selectedIncident.reportadoPorRol}</div>
                </div>

                <div style={{ backgroundColor: 'rgba(255,255,255,0.03)', padding: '14px', borderRadius: '12px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Parte Acusada</div>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '14px', marginTop: '2px' }}>
                    {selectedIncident.usuarioAcusado}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--danger)' }}>Rol: {selectedIncident.usuarioAcusadoRol}</div>
                </div>

                <div style={{ backgroundColor: 'rgba(255,255,255,0.03)', padding: '14px', borderRadius: '12px' }}>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Detalle de la Declaración</div>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.5 }}>
                    "{selectedIncident.descripcion}"
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <button
                  onClick={() => handleResolve(selectedIncident.id, 'SANCIONADO')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    padding: '12px',
                    backgroundColor: 'rgba(255, 42, 66, 0.15)',
                    color: 'var(--danger)',
                    border: '1px solid var(--danger)',
                    borderRadius: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <UserX size={16} />
                  Aplicar Penalización (-0.2★ / Bloqueo Temporal)
                </button>
                <button
                  onClick={() => handleResolve(selectedIncident.id, 'RESUELTO')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    padding: '12px',
                    backgroundColor: 'rgba(0, 230, 118, 0.15)',
                    color: 'var(--success)',
                    border: '1px solid var(--success)',
                    borderRadius: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <CheckCircle2 size={16} />
                  Cerrar Expediente Conforme
                </button>
              </div>
            </div>
          ) : (
            <div
              style={{
                backgroundColor: 'var(--bg-card)',
                borderRadius: '18px',
                border: '1px dashed var(--border-color)',
                padding: '40px 20px',
                textAlign: 'center',
                color: 'var(--text-muted)',
              }}
            >
              <ShieldAlert size={40} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
              <div style={{ fontWeight: 700 }}>Selecciona un caso de la lista</div>
              <div style={{ fontSize: '12px', marginTop: '4px' }}>
                Para inspeccionar el expediente completo y aplicar sanciones disciplinarias.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
