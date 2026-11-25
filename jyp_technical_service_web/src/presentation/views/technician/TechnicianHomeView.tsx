import React, { useState } from 'react';
import {
  Wrench,
  DollarSign,
  Star,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  MessageSquare,
  Radio,
  Send,
  AlertCircle,
  Laptop,
  UserRound,
} from 'lucide-react';
import {
  ServiceRequest,
  TechWallet,
  ServiceStatus,
  UserEntity,
  TechProfessionalProfile,
} from '../../../domain/types';

/** Fecha local de la jornada (se calcula una vez por carga de la vista). */
const TODAY = new Date().toISOString().slice(0, 10);

interface TechnicianHomeViewProps {
  currentUser: UserEntity;
  activeJobs: ServiceRequest[];
  completedJobs: ServiceRequest[];
  incomingRequests: ServiceRequest[];
  wallet?: TechWallet;
  profile?: TechProfessionalProfile | null;
  isOnline: boolean;
  onToggleAvailability: (val: boolean) => void;
  onNavigateToMarketplace: () => void;
  onNavigateToProfessionalProfile: () => void;
  onOpenChat: (jobId: string) => void;
  onUpdateJobStatus: (requestId: string, status: ServiceStatus) => void;
  onSendOffer: (requestId: string, price: number, message: string, isCounter: boolean) => void;
}

export const TechnicianHomeView: React.FC<TechnicianHomeViewProps> = ({
  currentUser,
  activeJobs,
  completedJobs,
  incomingRequests,
  wallet,
  profile,
  isOnline,
  onToggleAvailability,
  onNavigateToMarketplace,
  onNavigateToProfessionalProfile,
  onOpenChat,
  onUpdateJobStatus,
  onSendOffer,
}) => {
  const currentJob = activeJobs[0];

  // RF-03: la cabecera y los KPIs se derivan del perfil profesional autenticado.
  const verificationLabel =
    profile?.verificationStatus === 'approved' ? 'TÉCNICO VERIFICADO'
      : profile?.verificationStatus === 'rejected' ? 'VERIFICACIÓN RECHAZADA'
        : profile?.verificationStatus === 'pending' ? 'VERIFICACIÓN PENDIENTE' : null;
  const baseLabel = profile
    ? profile.tipoVinculo === 'INDEPENDIENTE'
      ? 'Técnico independiente'
      : profile.branchName || 'Sin sucursal asignada'
    : 'Sin información';
  const specialtyLabel = profile?.especialidades.length
    ? profile.especialidades.map((e) => e.nombre).join(', ')
    : 'Sin especialidades registradas';
  const todayEarnings = wallet
    ? wallet.transactions
        .filter((t) => t.type === 'earning' && t.date.slice(0, 10) === TODAY)
        .reduce((sum, t) => sum + t.amount, 0)
    : 0;
  const balanceLabel = wallet ? `S/. ${wallet.balance.toFixed(2)}` : '—';
  const totalEarnedLabel = wallet ? `S/. ${wallet.totalEarned.toFixed(2)}` : '—';
  const ratingLabel = profile?.rating != null ? `${profile.rating.toFixed(2)} ★` : 'Sin valoraciones';
  const reviewsLabel = profile && profile.reviewsCount > 0
    ? `Basado en ${profile.reviewsCount} valoraciones verificadas`
    : 'Sin valoraciones registradas';
  const completedLabel = profile ? profile.totalCompleted : '—';
  const onTimeLabel = profile?.onTimeRate != null
    ? `✓ ${profile.onTimeRate.toFixed(1)}% Tasa de cumplimiento`
    : '—';

  // Quick offer modal state
  const [offerModal, setOfferModal] = useState<{ req: ServiceRequest; isCounter: boolean } | null>(null);
  const [offerPrice, setOfferPrice] = useState('');
  const [offerMessage, setOfferMessage] = useState('');
  const [priceError, setPriceError] = useState('');

  const handleOpenOfferModal = (req: ServiceRequest, isCounter: boolean) => {
    setOfferModal({ req, isCounter });
    setOfferPrice(req.estimatedPrice.toFixed(2));
    setOfferMessage(
      isCounter
        ? 'Contrapropuesta: Incluye diagnóstico especializado, instrumental de prueba y garantía escrita de 90 días.'
        : 'Cuento con el equipo y repuestos disponibles. Me encuentro a 15-20 minutos.'
    );
    setPriceError('');
  };

  const handleSubmitOffer = () => {
    if (!offerModal) return;
    const price = parseFloat(offerPrice);
    const { req, isCounter } = offerModal;

    if (isNaN(price) || price <= 0) {
      setPriceError('Por favor ingresa un precio válido');
      return;
    }
    if (req.priceMin !== undefined && price < req.priceMin) {
      setPriceError(`El precio mínimo permitido es S/. ${req.priceMin.toFixed(2)} (-25%)`);
      return;
    }
    if (req.priceMax !== undefined && price > req.priceMax) {
      setPriceError(`El precio máximo permitido es S/. ${req.priceMax.toFixed(2)} (+40%)`);
      return;
    }

    onSendOffer(req.id, price, offerMessage, isCounter);
    setOfferModal(null);
  };

  const getNextStatus = (current: ServiceStatus): { next: ServiceStatus; label: string } | null => {
    switch (current) {
      case 'assigned':
        return { next: 'on_the_way', label: 'Marcar: En Camino al Domicilio 🛵' };
      case 'on_the_way':
        // El facade encadena EN_PUNTO automáticamente (RF-03.2).
        return { next: 'in_diagnosis', label: 'Marcar: Llegada e Iniciar Diagnóstico 🔍' };
      case 'in_diagnosis':
        return { next: 'in_progress', label: 'Iniciar Reparación Técnica 🛠️' };
      case 'in_progress':
        return { next: 'completed', label: 'Finalizar Servicio y Cobrar ✅' };
      default:
        return null;
    }
  };

  return (
    <div>
      {/* ─── 1. Header con Saludo y Disponibilidad en Vivo ───────────────────── */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          marginBottom: '24px',
          background: 'var(--bg-card)',
          padding: '24px 28px',
          borderRadius: '20px',
          border: '1px solid var(--border)',
          boxShadow: 'var(--card-shadow)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <img
            src={currentUser.avatarUrl}
            alt=""
            style={{ width: '56px', height: '56px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--primary)' }}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 800 }}>¡Hola, {profile?.fullName || currentUser.fullName}! 👋</h2>
              {verificationLabel && (
                <span className="chip chip-normal" style={{ fontSize: '11px', fontWeight: 700 }}>
                  {verificationLabel}
                </span>
              )}
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
              Base: <strong>{baseLabel}</strong> • Especialidad: {specialtyLabel} • DNI: {profile?.dniRuc || currentUser.dniRuc || '—'}
            </p>
          </div>
        </div>

        {/* Switch de disponibilidad y acceso al perfil profesional */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={onNavigateToProfessionalProfile}
            title="Ver mi perfil profesional"
          >
            <UserRound size={14} /> Mi Perfil Profesional
          </button>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>
              ESTADO OPERATIVO
            </div>
            <div style={{ fontSize: '13px', fontWeight: 700, color: isOnline ? 'var(--success)' : 'var(--text-muted)' }}>
              {isOnline ? '● DISPONIBLE EN VIVO' : '○ FUERA DE SERVICIO'}
            </div>
          </div>
          <button
            className={`btn ${isOnline ? 'btn-primary' : 'btn-secondary'}`}
            style={{ padding: '10px 20px', borderRadius: '12px' }}
            onClick={() => onToggleAvailability(!isOnline)}
          >
            {isOnline ? 'Pausar Recepción' : 'Conectarme Ahora'}
          </button>
        </div>
      </div>

      {/* ─── 2. KPIs del Técnico (datos reales, SPEC-QA-WEB-002) ─────────────── */}
      <div className="kpi-grid">
        <div className="kpi-card kpi-accent">
          <div className="kpi-header">
            <span className="kpi-title">Ganancias de Hoy</span>
            <div className="kpi-icon">
              <DollarSign size={18} color="var(--primary)" />
            </div>
          </div>
          <div className="kpi-value">S/. {todayEarnings.toFixed(2)}</div>
          <div className="kpi-trend">
            {todayEarnings > 0 ? 'Ingresos registrados hoy' : 'Sin ingresos registrados hoy'}
          </div>
        </div>

        <div className="kpi-card kpi-info">
          <div className="kpi-header">
            <span className="kpi-title">Saldo en Billetera</span>
            <div className="kpi-icon">
              <DollarSign size={18} color="var(--info)" />
            </div>
          </div>
          <div className="kpi-value">{balanceLabel}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>
            Listo para transferencia bancaria
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Calificación de Clientes</span>
            <div className="kpi-icon">
              <Star size={18} color="var(--warning)" fill="var(--warning)" />
            </div>
          </div>
          <div className="kpi-value">{ratingLabel}</div>
          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>
            {reviewsLabel}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Servicios Completados</span>
            <div className="kpi-icon">
              <CheckCircle2 size={18} color="var(--success)" />
            </div>
          </div>
          <div className="kpi-value">{completedLabel}</div>
          <div style={{ fontSize: '12px', color: 'var(--success)', fontWeight: 600 }}>
            {onTimeLabel}
          </div>
        </div>
      </div>

      {/* ─── 3. Contenido Principal: Trabajo Activo + Radar de Solicitudes ──── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '24px' }}>
        {/* Columna Izquierda: Trabajo Activo */}
        <div>
          <div className="cyber-card">
            <div className="cyber-card-header">
              <div className="cyber-card-title">
                <Wrench size={20} color="var(--primary)" />
                <span>Servicio Activo en Curso</span>
              </div>
              {currentJob && (
                <span className={`chip chip-${currentJob.status.replace(/_/g, '-')}`}>
                  {currentJob.status.replace(/_/g, ' ')}
                </span>
              )}
            </div>

            {currentJob ? (
              <div>
                <div style={{ marginBottom: '16px' }}>
                  <span style={{ fontSize: '12.5px', color: 'var(--primary)', fontWeight: 700 }}>
                    TICKET #{currentJob.id} • {currentJob.categoryLabel}
                  </span>
                  <h3 style={{ fontSize: '18px', fontWeight: 800, marginTop: '3px' }}>{currentJob.title}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '13.5px', marginTop: '6px' }}>
                    {currentJob.description}
                  </p>
                </div>

                {/* Info del Cliente */}
                <div
                  style={{
                    background: 'var(--bg-surface-2)',
                    borderRadius: '14px',
                    padding: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '18px',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <img
                      src={currentJob.clientAvatar}
                      alt=""
                      style={{ width: '42px', height: '42px', borderRadius: '50%', objectFit: 'cover' }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '14px' }}>{currentJob.clientName}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        <MapPin size={12} style={{ display: 'inline', marginRight: '4px' }} />
                        {currentJob.address} ({currentJob.district})
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => onOpenChat(currentJob.id)}
                      title="Chat desbloqueado para comunicación directa"
                    >
                      <MessageSquare size={14} /> Chat en Vivo
                    </button>
                    <a
                      href={`tel:${currentJob.clientPhone}`}
                      className="btn btn-secondary btn-sm"
                      style={{ textDecoration: 'none' }}
                    >
                      <Phone size={14} />
                    </a>
                  </div>
                </div>

                {/* Acciones de cambio de estado */}
                {(() => {
                  const nextStep = getNextStatus(currentJob.status);
                  return (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px' }}>
                      <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                        Monto Acordado:{' '}
                        <strong style={{ fontSize: '16px', color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
                          S/. {(currentJob.finalPrice || currentJob.estimatedPrice).toFixed(2)}
                        </strong>
                      </div>

                      {nextStep && (
                        <button
                          className="btn btn-primary"
                          style={{ padding: '10px 20px', borderRadius: '12px', fontWeight: 700 }}
                          onClick={() => onUpdateJobStatus(currentJob.id, nextStep.next)}
                        >
                          {nextStep.label}
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '36px 20px', color: 'var(--text-muted)' }}>
                <CheckCircle2 size={44} color="var(--success)" style={{ margin: '0 auto 12px' }} />
                <h4 style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: 700 }}>
                  No tienes trabajos activos en este momento
                </h4>
                <p style={{ fontSize: '13px', maxWidth: '380px', margin: '6px auto 18px', color: 'var(--text-secondary)' }}>
                  Estás disponible para revisar el marketplace de servicios y postular a solicitudes cercanas.
                </p>
                <button className="btn btn-primary btn-sm" onClick={onNavigateToMarketplace}>
                  Explorar Solicitudes Cercanas ({incomingRequests.length})
                </button>
              </div>
            )}
          </div>

          {/* Historial Reciente de Servicios Completados */}
          <div className="cyber-card">
            <div className="cyber-card-header">
              <div className="cyber-card-title">
                <Clock size={18} color="var(--primary)" />
                <span>Últimos Trabajos Finalizados</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {completedJobs.slice(0, 3).map((job) => (
                <div
                  key={job.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 14px',
                    background: 'var(--bg-surface-2)',
                    borderRadius: '12px',
                    fontSize: '13px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <Laptop size={18} color="var(--primary)" />
                    <div>
                      <div style={{ fontWeight: 700 }}>{job.title}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                        Cliente: {job.clientName} • {job.district}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: 800, color: 'var(--success)', fontFamily: 'var(--font-mono)' }}>
                      +S/. {(job.finalPrice || job.estimatedPrice).toFixed(2)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Columna Derecha: Radar de Oportunidades / Marketplace */}
        <div>
          <div className="cyber-card">
            <div className="cyber-card-header">
              <div className="cyber-card-title">
                <Radio size={18} color="var(--primary)" />
                <span>Solicitudes en Tu Zona ({incomingRequests.length})</span>
              </div>
              <button
                className="btn btn-secondary btn-sm"
                style={{ fontSize: '11px' }}
                onClick={onNavigateToMarketplace}
              >
                Ver Todas
              </button>
            </div>

            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '14px' }}>
              Clientes esperando propuesta de técnico certificado en Lima Metropolitana.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {incomingRequests.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                  No hay solicitudes pendientes en este momento.
                </div>
              ) : (
                incomingRequests.slice(0, 3).map((req) => (
                  <div
                    key={req.id}
                    style={{
                      padding: '14px',
                      background: 'var(--bg-surface-2)',
                      borderRadius: '14px',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--primary)' }}>
                          {req.categoryLabel}
                        </span>
                        <span style={{ fontSize: '13px', fontWeight: 800, color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
                          Presupuesto: S/. {req.estimatedPrice.toFixed(2)}
                        </span>
                      </div>
                      <h4 style={{ fontSize: '14px', fontWeight: 700, marginTop: '2px' }}>{req.title}</h4>
                      <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', lineClamp: 2 }}>
                        {req.description}
                      </p>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
                        📍 {req.district} • {req.deviceBrandModel}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ flex: 1, fontSize: '11.5px' }}
                        onClick={() => handleOpenOfferModal(req, true)}
                      >
                        <Send size={12} /> Contraoferta
                      </button>
                      <button
                        className="btn btn-primary btn-sm"
                        style={{ flex: 1, fontSize: '11.5px' }}
                        onClick={() => handleOpenOfferModal(req, false)}
                      >
                        <CheckCircle2 size={12} /> Aceptar Precio
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Tarjeta de Billetera */}
          <div className="cyber-card">
            <div className="cyber-card-header">
              <div className="cyber-card-title">
                <DollarSign size={18} color="var(--primary)" />
                <span>Billetera Digital J&P</span>
              </div>
            </div>

            <div style={{ textAlign: 'center', padding: '12px 0' }}>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Saldo Disponible para Retiro
              </div>
              <div style={{ fontSize: '30px', fontWeight: 900, color: 'var(--primary)', fontFamily: 'var(--font-mono)', margin: '4px 0' }}>
                {balanceLabel}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                Total Ganado Acumulado: {totalEarnedLabel}
              </div>
            </div>

            <button
              className="btn btn-secondary"
              style={{ width: '100%', marginTop: '12px', fontSize: '12.5px' }}
              onClick={() => alert('Solicitud de retiro enviada a Tesorería J&P. Se acreditará a tu cuenta BCP en 2 horas.')}
            >
              Transferir Saldo a Mi Cuenta Bancaria
            </button>
          </div>
        </div>
      </div>

      {/* ─── Modal de Oferta / Contraoferta ───────────────────────────────────── */}
      {offerModal && (
        <div className="modal-overlay">
          <div className="modal-container" style={{ maxWidth: '480px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '17px', fontWeight: 800 }}>
                {offerModal.isCounter ? 'Enviar Contraoferta' : 'Postular al Servicio'}
              </h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setOfferModal(null)}>
                ✕
              </button>
            </div>

            <div style={{ marginBottom: '14px', background: 'var(--bg-surface-2)', padding: '14px', borderRadius: '12px' }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Ticket #{offerModal.req.id}</div>
              <div style={{ fontWeight: 700, fontSize: '14px', marginTop: '2px' }}>{offerModal.req.title}</div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Presupuesto sugerido por cliente: <strong>S/. {offerModal.req.estimatedPrice.toFixed(2)}</strong>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                {offerModal.isCounter ? 'Tu Precio Propuesto (S/.):' : 'Precio del Servicio (S/.):'}
              </label>
              <input
                type="number"
                step="5"
                value={offerPrice}
                onChange={(e) => {
                  setOfferPrice(e.target.value);
                  setPriceError('');
                }}
                className="form-input"
                style={{ fontSize: '18px', fontWeight: 700, fontFamily: 'var(--font-mono)' }}
              />
              {offerModal.req.priceMin && offerModal.req.priceMax && (
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
                  Rango permitido Anti-1 Sol: S/. {offerModal.req.priceMin.toFixed(2)} - S/. {offerModal.req.priceMax.toFixed(2)}
                </div>
              )}
            </div>

            {priceError && (
              <div
                style={{
                  padding: '8px 12px',
                  background: 'var(--danger-surface)',
                  color: 'var(--danger)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  marginBottom: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <AlertCircle size={14} /> {priceError}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Mensaje para el Cliente:</label>
              <textarea
                rows={3}
                value={offerMessage}
                onChange={(e) => setOfferMessage(e.target.value)}
                className="form-textarea"
                placeholder="Explica qué incluye tu servicio, repuestos, garantía o tiempo de llegada..."
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setOfferModal(null)}>
                Cancelar
              </button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSubmitOffer}>
                <Send size={14} /> Enviar Propuesta
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
