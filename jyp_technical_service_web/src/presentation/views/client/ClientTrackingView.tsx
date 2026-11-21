import React, { useState } from 'react';
import {
  Clock,
  Laptop,
  CheckCircle2,
  Phone,
  MessageSquare,
  Wrench,
  Navigation,
  AlertTriangle,
  XCircle,
  Check,
  Star,
} from 'lucide-react';
import { ServiceRequest, TechOffer } from '../../../domain/types';
import { PLACEHOLDER_IMAGE } from '../../constants';
import { ClientRatingModal } from './ClientRatingModal';

interface ClientTrackingViewProps {
  requests: ServiceRequest[];
  currentUserId?: string;
  onOpenChat: (serviceId: string) => void;
  onAcceptOffer?: (serviceId: string, offer: TechOffer) => void;
  onCancelRequest?: (serviceId: string, reason: string) => void;
  onRateService?: (serviceId: string, stars: number, comment: string, tagIds: number[]) => Promise<void>;
  getRatingTags?: () => Promise<{ id: number; nombre: string }[]>;
  onCreateRequest?: () => void;
}

export const ClientTrackingView: React.FC<ClientTrackingViewProps> = ({
  requests,
  currentUserId = '',
  onOpenChat,
  onAcceptOffer,
  onCancelRequest,
  onRateService,
  getRatingTags,
  onCreateRequest,
}) => {
  const [cancelModalRequestId, setCancelModalRequestId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [penaltyAccepted, setPenaltyAccepted] = useState(false);
  const [ratingRequestId, setRatingRequestId] = useState<string | null>(null);
  const ratingRequest = requests.find((r) => r.id === ratingRequestId);

  // Filtrar solo las solicitudes del cliente autenticado
  const myRequests = currentUserId ? requests.filter((r) => r.clientId === currentUserId) : requests;

  const steps = [
    { key: 'pending', label: '1. Solicitud Emitida', icon: Clock },
    { key: 'assigned', label: '2. Técnico Asignado', icon: Wrench },
    { key: 'on_the_way', label: '3. En Camino', icon: Navigation },
    { key: 'in_progress', label: '4. En Diagnóstico', icon: Laptop },
    { key: 'completed', label: '5. Servicio Finalizado', icon: CheckCircle2 },
  ];

  const getStepIndex = (status: string) => {
    switch (status) {
      case 'pending':
      case 'offersReceived': return 0;
      case 'assigned': return 1;
      case 'on_the_way':
      case 'on_site': return 2;
      case 'in_progress':
      case 'in_diagnosis': return 3;
      case 'completed': return 4;
      default: return 0;
    }
  };

  const targetReqToCancel = requests.find((r) => r.id === cancelModalRequestId);
  const isAfterTechnicianAccepted = Boolean(
    targetReqToCancel &&
    (targetReqToCancel.technicianName ||
      targetReqToCancel.status === 'assigned' ||
      targetReqToCancel.status === 'on_the_way' ||
      targetReqToCancel.status === 'in_progress')
  );

  const handleConfirmCancel = () => {
    if (!cancelModalRequestId) return;
    if (isAfterTechnicianAccepted && (cancelReason.trim().length < 10 || !penaltyAccepted)) {
      return;
    }
    if (onCancelRequest) {
      onCancelRequest(cancelModalRequestId, cancelReason.trim() || 'Cancelado por el cliente durante la búsqueda');
    }
    setCancelModalRequestId(null);
    setCancelReason('');
    setPenaltyAccepted(false);
  };

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2>Mis Solicitudes y Propuestas de Técnicos</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
          Aquí aparecen tus solicitudes con los técnicos postulantes: compara sus precios,
          reputación y mensajes, y acepta la propuesta que prefieras para desbloquear el chat.
        </p>
      </div>

      {myRequests.length === 0 && (
        <div className="cyber-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <Clock size={40} color="var(--text-muted)" style={{ margin: '0 auto 14px' }} />
          <h3 style={{ fontSize: '16px', marginBottom: '8px' }}>Aún no tienes solicitudes activas</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', maxWidth: '480px', margin: '0 auto 20px', lineHeight: 1.6 }}>
            Publica tu primera solicitud de soporte técnico y comienza a recibir propuestas de
            técnicos certificados cercanos a tu ubicación en tiempo real.
          </p>
          {onCreateRequest && (
            <button className="btn btn-primary" onClick={onCreateRequest}>
              Crear mi primera solicitud
            </button>
          )}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {myRequests.map((req) => {
          const currentStep = getStepIndex(req.status);
          const offers = req.offers || [];

          return (
            <div key={req.id} className="cyber-card">
              {/* Card Header */}
              <div className="cyber-card-header">
                <div>
                  <span style={{ color: 'var(--primary)', fontWeight: 700, fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    Ticket #{req.id} • Oferta Inicial: S/. {req.estimatedPrice.toFixed(2)}
                  </span>
                  <h3 style={{ fontSize: '17px', marginTop: '3px', fontWeight: 700 }}>{req.title}</h3>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span className={`chip chip-${req.status.replace(/_/g, '-')}`}>
                    {req.status.replace(/_/g, ' ')}
                  </span>
                  {req.status === 'completed' && onRateService && (
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ color: 'var(--warning, #FFB300)', borderColor: 'rgba(255, 179, 0, 0.35)', fontSize: '12px' }}
                      onClick={() => setRatingRequestId(req.id)}
                    >
                      <Star size={14} /> Calificar
                    </button>
                  )}
                  {req.status !== 'completed' && req.status !== 'cancelled' && (
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ color: 'var(--danger)', borderColor: 'rgba(239, 68, 68, 0.3)', fontSize: '12px' }}
                      onClick={() => setCancelModalRequestId(req.id)}
                    >
                      <XCircle size={14} /> Cancelar Solicitud
                    </button>
                  )}
                </div>
              </div>

              {/* Progress Timeline */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  margin: '20px 0',
                  padding: '0 20px',
                  position: 'relative',
                }}
              >
                <div
                  style={{
                    position: 'absolute',
                    top: '16px',
                    left: '50px',
                    right: '50px',
                    height: '2px',
                    background: 'var(--border)',
                    zIndex: 0,
                  }}
                />

                {steps.map((st, idx) => {
                  const isDone = idx <= currentStep;
                  const isCurrent = idx === currentStep;
                  const Icon = st.icon;

                  return (
                    <div
                      key={st.key}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        zIndex: 1,
                        background: 'var(--bg-card)',
                        padding: '0 10px',
                      }}
                    >
                      <div
                        style={{
                          width: '32px',
                          height: '32px',
                          borderRadius: '50%',
                          background: isDone ? 'var(--primary)' : 'var(--bg-surface-2)',
                          color: isDone ? 'var(--bg-canvas)' : 'var(--text-muted)',
                          border: `2px solid ${isCurrent ? 'var(--text-primary)' : isDone ? 'var(--primary)' : 'var(--border)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: isCurrent ? '0 0 12px var(--primary)' : 'none',
                        }}
                      >
                        <Icon size={16} />
                      </div>
                      <span
                        style={{
                          fontSize: '11px',
                          marginTop: '6px',
                          fontWeight: isCurrent ? 700 : 500,
                          color: isDone ? 'var(--text-primary)' : 'var(--text-muted)',
                        }}
                      >
                        {st.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* OFFERS SECTION (Propuestas y Contrapropuestas en Tiempo Real) */}
              {!req.technicianName && (req.status === 'pending' || req.status === 'offersReceived') && offers.length > 0 && (
                <div
                  style={{
                    background: 'var(--bg-surface-2)',
                    borderRadius: '16px',
                    padding: '20px',
                    marginBottom: '20px',
                    border: '1.5px solid var(--primary)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <div style={{ fontWeight: 700, fontSize: '14.5px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Wrench size={18} color="var(--primary)" />
                      <span>Propuestas Recibidas de Técnicos Cercanos ({offers.length})</span>
                    </div>
                    <span className="chip chip-normal" style={{ fontSize: '11px', background: 'var(--primary)', color: '#fff' }}>
                      ● EN TIEMPO REAL
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {offers.map((off) => (
                      <div
                        key={off.id}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '12px',
                          padding: '16px 18px',
                          background: 'var(--bg-card)',
                          borderRadius: '14px',
                          border: off.isCounterOffer ? '1.5px solid var(--warning)' : '1px solid var(--border)',
                          boxShadow: 'var(--card-shadow)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <img
                              src={off.technicianAvatar || PLACEHOLDER_IMAGE}
                              alt=""
                              style={{ width: '44px', height: '44px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border)' }}
                            />
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: 700, fontSize: '14px' }}>{off.technicianName}</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '2px', color: 'var(--warning)', fontSize: '12px' }}>
                                  <Star size={13} fill="currentColor" /> {off.technicianRating} ({off.completedJobs} trabajos)
                                </div>
                                {off.isCounterOffer ? (
                                  <span className="chip chip-pending" style={{ fontSize: '10.5px', fontWeight: 700 }}>
                                    ⚡ CONTRAPROPUESTA DE PRECIO
                                  </span>
                                ) : (
                                  <span className="chip chip-completed" style={{ fontSize: '10.5px', fontWeight: 700 }}>
                                    ✓ PRECIO ACEPTADO
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '3px' }}>
                                ⏱️ Tiempo estimado de llegada: <strong>{off.estimatedArrival}</strong>
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                            <div style={{ textAlign: 'right' }}>
                              <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                                {off.isCounterOffer ? 'Precio Propuesto' : 'Monto Acordado'}
                              </div>
                              <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
                                S/. {off.proposedPrice.toFixed(2)}
                              </div>
                              {off.isCounterOffer && (
                                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                  Inicial: S/. {req.estimatedPrice.toFixed(2)}
                                </div>
                              )}
                            </div>

                            <button
                              className="btn btn-primary btn-sm"
                              style={{ padding: '9px 18px', fontSize: '12.5px' }}
                              onClick={() => onAcceptOffer && onAcceptOffer(req.id, off)}
                            >
                              <Check size={15} /> Aceptar y Desbloquear Chat
                            </button>
                          </div>
                        </div>

                        {/* Mensaje detallado del técnico */}
                        {off.message && (
                          <div
                            style={{
                              padding: '10px 14px',
                              background: 'var(--bg-surface-2)',
                              borderRadius: '10px',
                              fontSize: '12.5px',
                              color: 'var(--text-primary)',
                              borderLeft: off.isCounterOffer ? '3px solid var(--warning)' : '3px solid var(--primary)',
                            }}
                          >
                            💬 <strong>Mensaje del técnico:</strong> "{off.message}"
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Details & Technician Info */}
              <div
                style={{
                  background: 'var(--bg-surface-2)',
                  borderRadius: '14px',
                  padding: '18px',
                  display: 'grid',
                  gridTemplateColumns: '2fr 1fr',
                  gap: '18px',
                  border: '1px solid var(--border)',
                }}
              >
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Detalle del Requerimiento:
                  </div>
                  <div style={{ fontSize: '13px', color: 'var(--text-primary)', marginTop: '4px' }}>
                    {req.description}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '6px' }}>
                    Dispositivo: {req.deviceBrandModel} • Sucursal asignada: {req.branchName}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Técnico Responsable:
                  </div>
                  {req.technicianName ? (
                    <div style={{ marginTop: '4px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <img
                          src={req.technicianAvatar || ''}
                          alt=""
                          style={{ width: '28px', height: '28px', borderRadius: '50%' }}
                        />
                        <div>
                          <div style={{ fontSize: '12px', fontWeight: 700 }}>{req.technicianName}</div>
                          <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{req.technicianPhone}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', marginTop: '10px' }}>
                        <button
                          className="btn btn-primary btn-sm"
                          style={{ flex: 1, fontSize: '11px' }}
                          onClick={() => onOpenChat(req.id)}
                        >
                          <MessageSquare size={12} /> Chat en Vivo (Desbloqueado)
                        </button>
                        <a
                          href={`tel:${req.technicianPhone}`}
                          className="btn btn-secondary btn-sm"
                          style={{ textDecoration: 'none' }}
                        >
                          <Phone size={12} />
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div style={{ fontSize: '12px', color: 'var(--warning)', marginTop: '4px' }}>
                      ⏳ Recibiendo ofertas de técnicos cercanos en vivo...
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* MODAL DE CANCELACIÓN ESTILO INDRIVE */}
      {cancelModalRequestId && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
        >
          <div
            className="cyber-card"
            style={{
              maxWidth: '500px',
              width: '100%',
              border: isAfterTechnicianAccepted ? '1px solid var(--error)' : '1px solid var(--primary)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                color: isAfterTechnicianAccepted ? 'var(--error)' : 'var(--primary)',
                marginBottom: '12px',
              }}
            >
              <AlertTriangle size={24} />
              <h3 style={{ fontSize: '16px' }}>
                {isAfterTechnicianAccepted ? 'Advertencia de Cancelación con Penalización' : 'Cancelar Búsqueda de Técnicos'}
              </h3>
            </div>

            {isAfterTechnicianAccepted ? (
              <div
                style={{
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  padding: '12px',
                  borderRadius: '6px',
                  marginBottom: '16px',
                  fontSize: '12px',
                  lineHeight: 1.6,
                  color: 'var(--error)',
                }}
              >
                <strong>Penalización en Reputación:</strong> Ya has aceptado a un técnico y agendado la cita de servicio. Cancelar en este punto reduce tu calificación en <strong>-0.20 estrellas</strong> y queda registrado en tu perfil de cliente.
              </div>
            ) : (
              <div
                style={{
                  background: 'rgba(14, 165, 233, 0.1)',
                  border: '1px solid rgba(14, 165, 233, 0.3)',
                  padding: '12px',
                  borderRadius: '6px',
                  marginBottom: '16px',
                  fontSize: '12px',
                  lineHeight: 1.6,
                  color: 'var(--text-secondary)',
                }}
              >
                ℹ️ Esta solicitud aún se encuentra en etapa abierta de recepción de ofertas. Puedes cancelarla <strong>libremente sin penalización ni impacto en tu calificación</strong>.
              </div>
            )}

            <div className="form-group">
              <label className="form-label">
                {isAfterTechnicianAccepted ? 'Motivo de Cancelación (Mínimo 10 caracteres):' : 'Motivo opcional:'}
              </label>
              <textarea
                rows={3}
                className="form-textarea"
                placeholder={
                  isAfterTechnicianAccepted
                    ? 'Indica con detalle el motivo por el cual necesitas anular este servicio...'
                    : 'Ej. Conseguí solucionar el problema por mi cuenta...'
                }
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            </div>

            {isAfterTechnicianAccepted && (
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', cursor: 'pointer', marginBottom: '16px' }}>
                <input
                  type="checkbox"
                  checked={penaltyAccepted}
                  onChange={(e) => setPenaltyAccepted(e.target.checked)}
                />
                <span>Entiendo y acepto la penalización en mi reputación de cliente.</span>
              </label>
            )}

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '16px' }}>
              <button
                className="btn btn-secondary"
                onClick={() => setCancelModalRequestId(null)}
              >
                Volver
              </button>
              <button
                className="btn btn-primary"
                style={{
                  background: isAfterTechnicianAccepted ? 'var(--error)' : 'var(--primary)',
                  borderColor: isAfterTechnicianAccepted ? 'var(--error)' : 'var(--primary)',
                }}
                disabled={isAfterTechnicianAccepted && (cancelReason.trim().length < 10 || !penaltyAccepted)}
                onClick={handleConfirmCancel}
              >
                {isAfterTechnicianAccepted ? 'Confirmar y Cancelar' : 'Cancelar Solicitud'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Calificar servicio completado */}
      {ratingRequest && onRateService && (
        <ClientRatingModal
          serviceTitle={ratingRequest.title}
          technicianName={ratingRequest.technicianName || 'Técnico J&P'}
          onClose={() => setRatingRequestId(null)}
          onSubmit={(stars, comment, tagIds) =>
            onRateService(ratingRequest.id, stars, comment, tagIds)
          }
          getTags={getRatingTags ?? (async () => [])}
        />
      )}
    </div>
  );
};
