import React, { useState } from 'react';
import {
  Wrench,
  Navigation,
  CheckCircle2,
  Clock,
  Phone,
  MapPin,
  Laptop,
  Wallet,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Send,
  AlertTriangle,
  Star,
  Calendar,
  Store,
} from 'lucide-react';
import { ServiceRequest, TechWallet, ServiceStatus, TechOffer } from '../../../domain/types';
import { formatLongDate } from '../../constants';

interface TechnicianPortalViewProps {
  activeJobs: ServiceRequest[];
  incomingRequests?: ServiceRequest[];   // Solicitudes abiertas del marketplace
  wallet?: TechWallet;
  isOnline?: boolean;
  /** Técnico interno (EMPLEADO_SUCURSAL): solo trabajos asignados, sin marketplace ni billetera. */
  isBranchEmployee?: boolean;
  onUpdateStatus: (requestId: string, status: ServiceStatus) => void;
  onOpenChat: (jobId: string) => void;
  onSendOffer: (requestId: string, price: number, message: string, isCounter: boolean) => Promise<boolean>;
  hasOffered?: (requestId: string) => boolean;
  onToggleAvailability?: (val: boolean) => void;
}

export const TechnicianPortalView: React.FC<TechnicianPortalViewProps> = ({
  activeJobs,
  incomingRequests = [],
  wallet,
  isOnline = true,
  isBranchEmployee = false,
  onUpdateStatus,
  onOpenChat,
  onSendOffer,
  onToggleAvailability,
  hasOffered,
}) => {
  const [activeTab, setActiveTab] = useState<'active' | 'marketplace'>('active');
  const [offerModal, setOfferModal] = useState<{
    req: ServiceRequest;
    isCounter: boolean;
  } | null>(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [priceError, setPriceError] = useState('');

  const handleOpenOfferModal = (req: ServiceRequest, isCounter: boolean) => {
    setOfferModal({ req, isCounter });
    setOfferPrice(req.estimatedPrice.toFixed(2));
    setOfferMessage('Incluye diagnóstico exhaustivo y garantía escrita de 90 días.');
    setPriceError('');
  };

  const handleSubmitOffer = async () => {
    if (!offerModal) return;
    const price = parseFloat(offerPrice);
    const { req, isCounter } = offerModal;

    // Validación de márgenes (Anti-1 sol)
    if (req.priceMin !== undefined && price < req.priceMin) {
      setPriceError(`El precio mínimo permitido es S/. ${req.priceMin.toFixed(2)}`);
      return;
    }
    if (req.priceMax !== undefined && price > req.priceMax) {
      setPriceError(`El precio máximo permitido es S/. ${req.priceMax.toFixed(2)}`);
      return;
    }

    try {
      const ok = await onSendOffer(req.id, price, offerMessage, isCounter);
      if (ok) setOfferModal(null);
    } catch {
      setPriceError('No se pudo enviar la propuesta. Inténtalo de nuevo.');
    }
  };

  return (
    <div>
      {/* ─── Header con toggle de disponibilidad ─────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h2>{isBranchEmployee ? 'Trabajos de Técnico de Tienda' : 'Terminal Operativa del Técnico'}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
            {isBranchEmployee
              ? 'Solo recibes trabajos asignados por tu sucursal. El marketplace y las ofertas no aplican a tu cuenta.'
              : 'Gestiona órdenes asignadas, atiende solicitudes en vivo y controla tus ingresos.'}
          </p>
        </div>
        {onToggleAvailability && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '12px', color: isOnline ? 'var(--primary)' : 'var(--text-muted)', fontWeight: 700 }}>
              {isOnline ? '● ONLINE' : '○ OFFLINE'}
            </span>
            <button
              className={`btn ${isOnline ? 'btn-primary' : 'btn-secondary'} btn-sm`}
              onClick={() => onToggleAvailability(!isOnline)}
            >
              {isOnline ? 'Disponible' : 'Inactivo'}
            </button>
          </div>
        )}
      </div>

      {/* ─── Tabs de navegación ───────────────────────────────────── */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '1px' }}>
        {(
          isBranchEmployee
            ? ([{ key: 'active', label: 'Mis Trabajos Asignados', badge: activeJobs.length }] as const)
            : ([
                { key: 'active', label: 'Trabajo Activo', badge: activeJobs.length },
                { key: 'marketplace', label: 'Solicitudes en Tu Zona', badge: incomingRequests.length },
              ] as const)
        ).map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              background: 'none',
              border: 'none',
              padding: '8px 16px',
              cursor: 'pointer',
              fontSize: '13px',
              fontWeight: activeTab === tab.key ? 700 : 500,
              color: activeTab === tab.key ? 'var(--primary)' : 'var(--text-secondary)',
              borderBottom: activeTab === tab.key ? '2px solid var(--primary)' : '2px solid transparent',
              marginBottom: '-1px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            {tab.label}
            {tab.badge > 0 && (
              <span
                style={{
                  background: tab.key === 'marketplace' ? 'var(--primary)' : 'var(--bg-surface-2)',
                  color: tab.key === 'marketplace' ? 'var(--bg-canvas)' : 'var(--text-muted)',
                  borderRadius: '10px',
                  padding: '1px 7px',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
        {/* ─── Columna principal ────────────────────────────────────── */}
        <div>
          {/* TAB: Trabajo Activo */}
          {activeTab === 'active' && (
            <>
              {activeJobs.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {(isBranchEmployee ? activeJobs : activeJobs.slice(0, 1)).map((job) => (
                    <AssignedJobCard
                      key={job.id}
                      job={job}
                      onUpdateStatus={onUpdateStatus}
                      onOpenChat={onOpenChat}
                    />
                  ))}
                </div>
              ) : (
                <div className="cyber-card" style={{ textAlign: 'center', padding: '40px 20px' }}>
                  <CheckCircle2 size={36} color="var(--primary)" style={{ margin: '0 auto 12px' }} />
                  <h3>No tienes servicios asignados en este momento</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '6px' }}>
                    {isBranchEmployee
                      ? 'Tu sucursal te asignará trabajos directamente. Recibirás una notificación con la fecha y franja de la cita.'
                      : isOnline
                        ? 'Estás disponible. Las nuevas solicitudes aparecerán en la pestaña "Solicitudes en Tu Zona".'
                        : 'Estás OFFLINE. Activa tu disponibilidad para recibir solicitudes.'}
                  </p>
                  {!isBranchEmployee && (
                    <button
                      className="btn btn-secondary btn-sm"
                      style={{ marginTop: '14px' }}
                      onClick={() => setActiveTab('marketplace')}
                    >
                      Ver Solicitudes del Marketplace →
                    </button>
                  )}
                </div>
              )}
            </>
          )}

          {/* TAB: Marketplace de solicitudes */}
          {activeTab === 'marketplace' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {incomingRequests.length === 0 ? (
                <div className="cyber-card" style={{ textAlign: 'center', padding: '40px 20px' }}>
                  <Bell size={36} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
                  <h3 style={{ color: 'var(--text-secondary)' }}>Sin solicitudes en tu zona ahora mismo</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '6px' }}>
                    Cuando un cliente publique una solicitud en tu radio de cobertura, aparecerá aquí en tiempo real.
                  </p>
                </div>
              ) : (
                incomingRequests.map((req) => (
                  <div key={req.id} className="cyber-card" style={{ border: '1px solid var(--border)' }}>
                    <div className="cyber-card-header">
                      <div>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                          {req.categoryLabel} • {req.district}
                        </span>
                        <h3 style={{ fontSize: '15px', marginTop: '2px' }}>{req.title}</h3>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>OFERTA CLIENTE</div>
                        <div style={{ fontSize: '20px', fontWeight: 900, color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
                          S/. {req.estimatedPrice.toFixed(2)}
                        </div>
                        {req.priceMin !== undefined && (
                          <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                            Rango: S/. {req.priceMin.toFixed(0)} – S/. {req.priceMax?.toFixed(0)}
                          </div>
                        )}
                      </div>
                    </div>

                    <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '10px' }}>
                      {req.description}
                    </p>

                    <div style={{
                      display: 'flex', alignItems: 'center', gap: '6px',
                      fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px',
                    }}>
                      <MapPin size={13} color="var(--primary)" />
                      {req.address}
                      <span className={`chip chip-${req.priority}`} style={{ fontSize: '10px', marginLeft: 'auto' }}>
                        {req.priority.toUpperCase()}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      {hasOffered?.(req.id) ? (
                        <div
                          className="chip chip-completed"
                          style={{
                            flex: 1,
                            justifyContent: 'center',
                            padding: '10px',
                            fontSize: '12px',
                            fontWeight: 700,
                          }}
                        >
                          <CheckCircle2 size={13} /> Propuesta enviada · En espera de respuesta
                        </div>
                      ) : (
                        <>
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ flex: 1 }}
                            onClick={() => handleOpenOfferModal(req, true)}
                          >
                            <Send size={13} /> Enviar Contraoferta
                          </button>
                          <button
                            className="btn btn-primary btn-sm"
                            style={{ flex: 1 }}
                            onClick={() => handleOpenOfferModal(req, false)}
                          >
                            <CheckCircle2 size={13} /> Aceptar Precio
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* ─── Columna derecha: Billetera (independientes) / Info tienda (internos) ─── */}
        <div>
          {isBranchEmployee ? (
            <div className="cyber-card">
              <div className="cyber-card-header">
                <div className="cyber-card-title">
                  <Store size={18} color="var(--primary)" />
                  <span>Técnico de Tienda</span>
                </div>
              </div>
              <p style={{ color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.6 }}>
                Tu cuenta está vinculada a una sucursal: solo recibes trabajos asignados por ella y no
                participas del marketplace ni de ofertas. Los pagos de tus servicios los coordina tu tienda.
              </p>
              <div
                style={{
                  marginTop: '12px',
                  padding: '10px 12px',
                  background: 'var(--bg-surface-2)',
                  borderRadius: '4px',
                  border: '1px solid var(--border)',
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                }}
              >
                Recibirás recordatorios 24 h y 45 min antes de cada cita agendada.
              </div>
            </div>
          ) : (
          <div className="cyber-card">
            <div className="cyber-card-header">
              <div className="cyber-card-title">
                <Wallet size={18} color="var(--primary)" />
                <span>Mi Billetera Digital</span>
              </div>
            </div>

            <div style={{ textAlign: 'center', padding: '16px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Saldo Disponible
              </div>
              <div style={{ fontSize: '32px', fontWeight: 900, color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
                S/. {wallet?.balance.toFixed(2) || '485.50'}
              </div>
              <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Ganancias Acumuladas: S/. {wallet?.totalEarned.toFixed(2) || '4,210.00'}
              </div>
            </div>

            <div style={{ padding: '16px 0' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: '10px' }}>
                Últimas Transacciones:
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {wallet?.transactions.map((tx) => (
                  <div
                    key={tx.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      background: 'var(--bg-surface-2)',
                      borderRadius: '4px',
                      fontSize: '12px',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600 }}>{tx.description}</div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{tx.date}</div>
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        color: tx.amount > 0 ? 'var(--success)' : 'var(--danger)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '3px',
                      }}
                    >
                      {tx.amount > 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                      {tx.amount > 0 ? `+S/. ${tx.amount.toFixed(2)}` : `-S/. ${Math.abs(tx.amount).toFixed(2)}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
          )}
        </div>
      </div>

      {/* ─── Modal de oferta/contraoferta ────────────────────────────── */}
      {offerModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
        >
          <div className="cyber-card" style={{ maxWidth: '480px', width: '100%', border: '1px solid var(--primary)' }}>
            <div className="cyber-card-header">
              <div className="cyber-card-title">
                <Send size={18} color="var(--primary)" />
                <span>{offerModal.isCounter ? 'Enviar Contraoferta' : 'Confirmar Propuesta'}</span>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => setOfferModal(null)}>
                ✕
              </button>
            </div>

            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '16px' }}>
              Para: <strong>{offerModal.req.title}</strong> — Cliente: {offerModal.req.clientName}
            </p>

            {offerModal.req.priceMin !== undefined && (
              <div
                style={{
                  background: 'rgba(74,222,128,0.08)',
                  border: '1px solid rgba(74,222,128,0.25)',
                  padding: '10px 12px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  marginBottom: '14px',
                  color: 'var(--text-secondary)',
                }}
              >
                💡 Rango de precio permitido:{' '}
                <strong style={{ color: 'var(--primary)' }}>
                  S/. {offerModal.req.priceMin.toFixed(2)} – S/. {offerModal.req.priceMax?.toFixed(2)}
                </strong>
              </div>
            )}

            <div className="form-group" style={{ marginBottom: '12px' }}>
              <label className="form-label">Tu Precio Propuesto (S/.)</label>
              <input
                type="number"
                className="form-input"
                value={offerPrice}
                step="0.5"
                min="0"
                onChange={(e) => {
                  setOfferPrice(e.target.value);
                  setPriceError('');
                }}
              />
              {priceError && (
                <div style={{ color: 'var(--error)', fontSize: '12px', marginTop: '4px', display: 'flex', gap: '4px' }}>
                  <AlertTriangle size={13} /> {priceError}
                </div>
              )}
            </div>

            <div className="form-group" style={{ marginBottom: '20px' }}>
              <label className="form-label">Mensaje para el Cliente</label>
              <textarea
                rows={3}
                className="form-textarea"
                value={offerMessage}
                onChange={(e) => setOfferMessage(e.target.value)}
                placeholder="Describe qué incluye tu propuesta, tiempos de respuesta, garantía..."
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setOfferModal(null)}>
                Cancelar
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSubmitOffer}
                disabled={!offerPrice || parseFloat(offerPrice) <= 0}
              >
                <Send size={14} /> Enviar Propuesta
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/** Tarjeta de un trabajo asignado: detalle del servicio, cita agendada, contacto del cliente y avance de estado. */
const AssignedJobCard: React.FC<{
  job: ServiceRequest;
  onUpdateStatus: (requestId: string, status: ServiceStatus) => void;
  onOpenChat: (jobId: string) => void;
}> = ({ job, onUpdateStatus, onOpenChat }) => (
  <div className="cyber-card" style={{ border: '1px solid var(--primary)' }}>
    <div className="cyber-card-header">
      <div className="cyber-card-title">
        <Wrench size={18} color="var(--primary)" />
        <span>Trabajo Asignado en Curso</span>
      </div>
      <span className={`chip chip-${job.priority}`}>
        {job.priority.toUpperCase()}
      </span>
    </div>

    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <h3 style={{ fontSize: '18px', color: 'var(--text-primary)', marginBottom: '4px' }}>
          {job.title}
        </h3>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
          {job.description}
        </p>
      </div>

      {/* Cita agendada (fecha + franja) */}
      {job.scheduledDate && job.timeSlot && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 12px',
            background: 'var(--primary-surface)',
            borderRadius: '4px',
            border: '1px solid var(--primary)',
            fontSize: '13px',
          }}
        >
          <Calendar size={15} color="var(--primary)" />
          <span>
            Cita: <strong>{formatLongDate(job.scheduledDate)}</strong> entre <strong>{job.timeSlot}</strong>
          </span>
        </div>
      )}

      {/* Dispositivo & dirección */}
      <div
        style={{
          background: 'var(--bg-surface-2)',
          padding: '14px',
          borderRadius: '4px',
          border: '1px solid var(--border)',
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Dispositivo:
          </div>
          <div style={{ fontSize: '13px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
            <Laptop size={14} color="var(--primary)" /> {job.deviceBrandModel}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
            {job.categoryLabel}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Ubicación:
          </div>
          <div style={{ fontSize: '13px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
            <MapPin size={14} color="var(--primary)" /> {job.address}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
            {job.district}
          </div>
        </div>
      </div>

      {/* Contacto cliente */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 14px',
          background: 'var(--bg-input)',
          borderRadius: '4px',
          border: '1px solid var(--border)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <img
            src={job.clientAvatar}
            alt=""
            style={{ width: '36px', height: '36px', borderRadius: '50%' }}
          />
          <div>
            <div style={{ fontWeight: 700, fontSize: '13px' }}>{job.clientName}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{job.clientPhone}</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          {job.chatEnabled && (
            <button className="btn btn-secondary btn-sm" onClick={() => onOpenChat(job.id)}>
              Chat Activo
            </button>
          )}
          <a href={`tel:${job.clientPhone}`} className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>
            <Phone size={12} /> Llamar
          </a>
        </div>
      </div>

      {/* Progresión de estados */}
      <div style={{ marginTop: '8px' }}>
        <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase' }}>
          Actualizar Fase de Ejecución:
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
          {([
            { status: 'on_the_way', label: '1. En Camino', icon: <Navigation size={13} /> },
            { status: 'in_diagnosis', label: '2. Diagnóstico', icon: <Laptop size={13} /> },
            { status: 'in_progress', label: '3. Reparando', icon: <Wrench size={13} /> },
            { status: 'completed', label: '4. Finalizar', icon: <CheckCircle2 size={13} /> },
          ] as { status: ServiceStatus; label: string; icon: React.ReactNode }[]).map((step) => (
            <button
              key={step.status}
              className={`btn ${job.status === step.status ? 'btn-primary' : 'btn-secondary'} btn-sm`}
              style={step.status === 'completed' ? { background: 'var(--success)', color: '#000', borderColor: 'var(--success)' } : undefined}
              onClick={() => onUpdateStatus(job.id, step.status)}
            >
              {step.icon} {step.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  </div>
);
