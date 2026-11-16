import React, { useState } from 'react';
import {
  Users,
  ShieldCheck,
  Star,
  CheckCircle,
  Phone,
  Mail,
  AlertTriangle,
  FileText,
  Clock,
  XCircle,
  Eye,
  Award,
  BookOpen,
  UserCheck,
} from 'lucide-react';
import { UserEntity, TechWallet, AcademicPrestige } from '../../../domain/types';
import { mockDb } from '../../../data/mock/mockDatabase';
import { PLACEHOLDER_IMAGE } from '../../constants';

interface TechnicianManagementViewProps {
  technicians: UserEntity[];
  wallets: Record<string, TechWallet>;
}

export const TechnicianManagementView: React.FC<TechnicianManagementViewProps> = ({
  technicians,
  wallets,
}) => {
  const [activeTab, setActiveTab] = useState<'active' | 'pending'>('pending');
  const [prestigeFilter, setPrestigeFilter] = useState<'all' | AcademicPrestige>('all');
  const [selectedTechToInspect, setSelectedTechToInspect] = useState<UserEntity | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);

  // All technicians from DB (including pending verifications)
  const allTechs = mockDb.users.filter((u) => u.role === 'technician');
  const activeTechs = allTechs.filter((u) => (u.verificationStatus ?? 'approved') === 'approved');
  const pendingTechs = allTechs.filter((u) => u.verificationStatus === 'pending');

  const filteredPendingTechs = pendingTechs.filter((t) => {
    if (prestigeFilter === 'all') return true;
    return t.academicPrestige === prestigeFilter;
  });

  const handleApprove = (techId: string) => {
    mockDb.approveTechnician(techId);
    setSelectedTechToInspect(null);
  };

  const handleReject = (techId: string) => {
    mockDb.rejectTechnician(techId, rejectionReason || 'Documentación insuficiente');
    setIsRejectModalOpen(false);
    setSelectedTechToInspect(null);
    setRejectionReason('');
  };

  return (
    <div>
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2>Gestión y Acreditación de Técnicos IT</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
            Panel de control centralizado para auditar expedientes, verificar certificados (SENATI, UNMSM, etc.) y aprobar especialistas de campo.
          </p>
        </div>

        {/* Tab Switcher */}
        <div style={{ display: 'flex', gap: '8px', background: 'var(--surface-2)', padding: '4px', borderRadius: '10px' }}>
          <button
            className={`btn ${activeTab === 'pending' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: '13px', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={() => setActiveTab('pending')}
          >
            <Clock size={15} />
            <span>Acreditaciones Pendientes</span>
            {pendingTechs.length > 0 && (
              <span
                style={{
                  background: 'var(--warning)',
                  color: '#000',
                  padding: '1px 6px',
                  borderRadius: '10px',
                  fontSize: '11px',
                  fontWeight: 800,
                }}
              >
                {pendingTechs.length}
              </span>
            )}
          </button>
          <button
            className={`btn ${activeTab === 'active' ? 'btn-primary' : 'btn-ghost'}`}
            style={{ fontSize: '13px', padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={() => setActiveTab('active')}
          >
            <Users size={15} />
            <span>Padrón Activo ({activeTechs.length})</span>
          </button>
        </div>
      </div>

      {/* ── TAB 1: BANDEJA DE ACREDITACIONES PENDIENTES ───────────────────────── */}
      {activeTab === 'pending' && (
        <div>
          {/* Filters by Academic Prestige */}
          <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>FILTRAR POR PRESTIGIO:</span>
            <button
              className={`chip ${prestigeFilter === 'all' ? 'chip-completed' : ''}`}
              style={{ cursor: 'pointer', border: '1px solid var(--border)' }}
              onClick={() => setPrestigeFilter('all')}
            >
              Todos ({pendingTechs.length})
            </button>
            <button
              className={`chip ${prestigeFilter === 'high_prestige' ? 'chip-completed' : ''}`}
              style={{ cursor: 'pointer', border: '1px solid var(--border)' }}
              onClick={() => setPrestigeFilter('high_prestige')}
            >
              <Award size={12} style={{ marginRight: '4px' }} />
              Alto Prestigio (SENATI / UNMSM)
            </button>
            <button
              className={`chip ${prestigeFilter === 'other_institute' ? 'chip-completed' : ''}`}
              style={{ cursor: 'pointer', border: '1px solid var(--border)' }}
              onClick={() => setPrestigeFilter('other_institute')}
            >
              <BookOpen size={12} style={{ marginRight: '4px' }} />
              Otros Institutos
            </button>
            <button
              className={`chip ${prestigeFilter === 'empirical' ? 'chip-completed' : ''}`}
              style={{ cursor: 'pointer', border: '1px solid var(--border)' }}
              onClick={() => setPrestigeFilter('empirical')}
            >
              <AlertTriangle size={12} style={{ marginRight: '4px' }} />
              Empíricos / Sin Certificado
            </button>
          </div>

          <div className="cyber-card">
            <div className="cyber-card-header">
              <div className="cyber-card-title">
                <Clock size={18} color="var(--warning)" />
                <span>Solicitudes en Espera de Dictamen Técnico</span>
              </div>
              <span className="chip chip-in-progress">{filteredPendingTechs.length} EXPEDIENTES</span>
            </div>

            {filteredPendingTechs.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
                <CheckCircle size={36} color="var(--success)" style={{ margin: '0 auto 12px' }} />
                <div style={{ fontWeight: 700 }}>No hay expedientes pendientes en esta categoría</div>
                <div style={{ fontSize: '13px' }}>Todas las solicitudes han sido dictaminadas por el administrador.</div>
              </div>
            ) : (
              <div className="data-table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>POSTULANTE</th>
                      <th>CONTACTO Y DNI</th>
                      <th>NIVEL DE ACREDITACIÓN</th>
                      <th>CERTIFICACIÓN / SUSTENTO</th>
                      <th>ACCIONES DE AUDITORÍA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPendingTechs.map((tech) => {
                      const isHigh = tech.academicPrestige === 'high_prestige';
                      const isEmpirical = tech.academicPrestige === 'empirical';

                      return (
                        <tr key={tech.id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              {tech.avatarUrl && (
                                <img
                                  src={tech.avatarUrl}
                                  alt={tech.fullName}
                                  style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: '50%',
                                    objectFit: 'cover',
                                    border: '2px solid var(--warning)',
                                  }}
                                />
                              )}
                              <div>
                                <div style={{ fontWeight: 700, fontSize: '13px' }}>{tech.fullName}</div>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Registrado: Hoy</div>
                              </div>
                            </div>
                          </td>
                          <td>
                            <div style={{ fontSize: '12px' }}>{tech.phone}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{tech.email}</div>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--primary)' }}>
                              DNI: {tech.dniRuc || '47891203'}
                            </span>
                          </td>
                          <td>
                            {isHigh ? (
                              <span className="chip chip-completed" style={{ fontSize: '11px' }}>
                                <Award size={11} style={{ marginRight: '3px' }} /> ALTO PRESTIGIO (PRIORIDAD)
                              </span>
                            ) : isEmpirical ? (
                              <span className="chip chip-cancelled" style={{ fontSize: '11px', background: 'rgba(239, 68, 68, 0.15)', color: '#f87171' }}>
                                EMPÍRICO (JUSTIFICACIÓN)
                              </span>
                            ) : (
                              <span className="chip chip-in-progress" style={{ fontSize: '11px' }}>
                                OTRO INSTITUTO (EXTENDIDO)
                              </span>
                            )}
                          </td>
                          <td>
                            {isEmpirical ? (
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', maxWidth: '280px' }}>
                                <em>"{tech.empiricalBio?.substring(0, 70)}..."</em>
                              </div>
                            ) : (
                              <div>
                                <div style={{ fontWeight: 600, fontSize: '12px' }}>
                                  {tech.certificates?.[0]?.institution || 'SENATI'}
                                </div>
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                  {tech.certificates?.[0]?.title || 'Certificación Técnica'}
                                </div>
                              </div>
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <button
                                className="btn btn-secondary"
                                style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                                onClick={() => setSelectedTechToInspect(tech)}
                              >
                                <Eye size={13} /> Inspeccionar
                              </button>
                              <button
                                className="btn btn-primary"
                                style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}
                                onClick={() => handleApprove(tech.id)}
                              >
                                <CheckCircle size={13} /> Aprobar
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 2: PADRÓN DE TÉCNICOS ACTIVOS ─────────────────────────────────── */}
      {activeTab === 'active' && (
        <div className="cyber-card">
          <div className="cyber-card-header">
            <div className="cyber-card-title">
              <Users size={18} color="var(--primary)" />
              <span>Especialistas Validados en Operación</span>
            </div>
            <span className="chip chip-completed">{activeTechs.length} ACTIVOS</span>
          </div>

          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>TÉCNICO</th>
                  <th>CONTACTO</th>
                  <th>DOCUMENTO DNI/RUC</th>
                  <th>ACREDITACIÓN</th>
                  <th>DESEMPEÑO</th>
                  <th>SALDO BILLETERA</th>
                  <th>ESTADO</th>
                </tr>
              </thead>
              <tbody>
                {activeTechs.map((tech) => {
                  const wallet = wallets[tech.id];

                  return (
                    <tr key={tech.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <img
                            src={tech.avatarUrl}
                            alt={tech.fullName}
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '50%',
                              objectFit: 'cover',
                              border: '2px solid var(--primary)',
                            }}
                          />
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '13px' }}>{tech.fullName}</div>
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>ID: {tech.id}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Phone size={12} color="var(--text-muted)" /> {tech.phone}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Mail size={12} color="var(--text-muted)" /> {tech.email}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 600 }}>
                          {tech.dniRuc || '45892014'}
                        </span>
                        <div style={{ fontSize: '10px', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '3px' }}>
                          <ShieldCheck size={11} /> Antecedentes Validados
                        </div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, fontSize: '12px', color: 'var(--primary)' }}>
                          {tech.certificates?.[0]?.institution || 'SENATI / Acreditado'}
                        </div>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                          {tech.academicPrestige === 'empirical' ? 'Empírico con Aval Admin' : 'Título Validado'}
                        </div>
                      </td>
                      <td>
                        <div style={{ color: 'var(--warning)', fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <Star size={13} fill="currentColor" /> {tech.rating || 4.9}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                          {tech.completedJobs ?? 0} servicios completados
                        </div>
                      </td>
                      <td>
                        <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: 'var(--primary)', fontSize: '14px' }}>
                          S/. {(wallet?.balance ?? 0).toFixed(2)}
                        </div>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                          Ganancias totales: S/. {(wallet?.totalEarned ?? 0).toFixed(2)}
                        </div>
                      </td>
                      <td>
                        <span className="chip chip-completed">ACTIVO (OPERATIVO)</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── MODAL DE INSPECCIÓN DE EXPEDIENTE ─────────────────────────────────── */}
      {selectedTechToInspect && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: '650px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <UserCheck size={22} color="var(--primary)" />
                <h3 style={{ margin: 0 }}>Inspección de Expediente Técnico</h3>
              </div>
              <button
                className="btn btn-ghost"
                style={{ padding: '4px' }}
                onClick={() => setSelectedTechToInspect(null)}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '20px' }}>
              {/* Header profile */}
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center', marginBottom: '20px' }}>
                <img
                  src={selectedTechToInspect.avatarUrl}
                  alt={selectedTechToInspect.fullName}
                  style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--primary)' }}
                />
                <div>
                  <h4 style={{ margin: 0, fontSize: '17px' }}>{selectedTechToInspect.fullName}</h4>
                  <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                    {selectedTechToInspect.phone} • {selectedTechToInspect.email}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 600, marginTop: '2px' }}>
                    DNI: {selectedTechToInspect.dniRuc || '47891203'}
                  </div>
                </div>
              </div>

              {/* DNI Photos Validation */}
              <div style={{ marginBottom: '20px', background: 'var(--surface-1)', padding: '14px', borderRadius: '12px' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '8px' }}>
                  FOTOGRAFÍAS DE DNI (VERIFICACIÓN DE MAYORÍA DE EDAD)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div style={{ border: '1px dashed var(--border)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px' }}>DNI Frontal</div>
                    <img
                      src={selectedTechToInspect.dniFrontUrl || PLACEHOLDER_IMAGE}
                      alt="DNI Frontal"
                      style={{ width: '100%', height: '90px', objectFit: 'cover', borderRadius: '6px' }}
                    />
                  </div>
                  <div style={{ border: '1px dashed var(--border)', padding: '10px', borderRadius: '8px', textAlign: 'center' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '6px' }}>DNI Reverso</div>
                    <img
                      src={selectedTechToInspect.dniBackUrl || PLACEHOLDER_IMAGE}
                      alt="DNI Reverso"
                      style={{ width: '100%', height: '90px', objectFit: 'cover', borderRadius: '6px' }}
                    />
                  </div>
                </div>
              </div>

              {/* Acreditación / Certificado */}
              <div style={{ marginBottom: '20px', background: 'var(--surface-1)', padding: '14px', borderRadius: '12px' }}>
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '8px' }}>
                  DOCUMENTACIÓN ACADÉMICA / OFICIO
                </div>

                {selectedTechToInspect.academicPrestige === 'empirical' ? (
                  <div>
                    <div className="chip chip-cancelled" style={{ marginBottom: '10px', display: 'inline-block' }}>
                      POSTULANTE EMPÍRICO SIN CERTIFICADO
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px' }}>
                      Justificación de Experiencia Práctica declarada:
                    </div>
                    <div style={{ background: 'var(--surface-2)', padding: '12px', borderRadius: '8px', fontSize: '13px', lineHeight: 1.5 }}>
                      "{selectedTechToInspect.empiricalBio || 'Sin justificación detallada.'}"
                    </div>
                  </div>
                ) : (
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '14px' }}>
                          {selectedTechToInspect.certificates?.[0]?.institution || 'SENATI'}
                        </div>
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                          {selectedTechToInspect.certificates?.[0]?.title || 'Certificado Técnico'}
                        </div>
                      </div>
                      <span className="chip chip-completed">
                        {selectedTechToInspect.academicPrestige === 'high_prestige' ? 'ALTO PRESTIGIO' : 'OTRO INSTITUTO'}
                      </span>
                    </div>

                    <div style={{ border: '1px solid var(--border)', padding: '10px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <FileText size={20} color="var(--primary)" />
                        <span style={{ fontSize: '12px' }}>documento_certificado_acreditacion.pdf</span>
                      </div>
                      <a
                        href={selectedTechToInspect.certificates?.[0]?.documentUrl || '#'}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary"
                        style={{ padding: '4px 10px', fontSize: '11px' }}
                      >
                        Visualizar Documento
                      </a>
                    </div>
                  </div>
                )}
              </div>

              {/* Botones de Dictamen */}
              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '24px' }}>
                <button
                  className="btn btn-ghost"
                  onClick={() => setIsRejectModalOpen(true)}
                  style={{ color: 'var(--error)' }}
                >
                  <XCircle size={15} style={{ marginRight: '6px' }} />
                  Rechazar Solicitud
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => handleApprove(selectedTechToInspect.id)}
                >
                  <CheckCircle size={15} style={{ marginRight: '6px' }} />
                  Aprobar y Dar de Alta
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Rechazar */}
      {isRejectModalOpen && selectedTechToInspect && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: '450px' }}>
            <div className="modal-header">
              <h4 style={{ margin: 0, color: 'var(--error)' }}>Motivo de Rechazo</h4>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setIsRejectModalOpen(false)}>
                ✕
              </button>
            </div>
            <div style={{ padding: '16px' }}>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Ingresa la observación para notificar al postulante <strong>{selectedTechToInspect.fullName}</strong>:
              </p>
              <textarea
                className="cyber-input"
                rows={3}
                placeholder="Ej: El certificado adjunto no cuenta con sello visible o la foto del DNI es ilegible..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                style={{ width: '100%', marginBottom: '16px' }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <button className="btn btn-ghost" onClick={() => setIsRejectModalOpen(false)}>
                  Cancelar
                </button>
                <button
                  className="btn btn-primary"
                  style={{ background: 'var(--error)' }}
                  onClick={() => handleReject(selectedTechToInspect.id)}
                >
                  Confirmar Rechazo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
