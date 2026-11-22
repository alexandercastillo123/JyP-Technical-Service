import React from 'react';
import {
  Wrench,
  Navigation,
  CheckCircle2,
  Phone,
  MapPin,
  Laptop,
  Wallet,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Store,
} from 'lucide-react';
import { ServiceRequest, TechWallet, ServiceStatus } from '../../../domain/types';
import { formatLongDate } from '../../constants';

interface TechnicianPortalViewProps {
  activeJobs: ServiceRequest[];
  wallet?: TechWallet;
  isOnline?: boolean;
  /** Técnico interno (EMPLEADO_SUCURSAL): solo trabajos asignados, sin marketplace ni billetera. */
  isBranchEmployee?: boolean;
  onUpdateStatus: (requestId: string, status: ServiceStatus) => void;
  onOpenChat: (jobId: string) => void;
  onToggleAvailability?: (val: boolean) => void;
}

/** RF-04: "Trabajo Activo & Billetera". El mercado de solicitudes vive en su propia vista. */
export const TechnicianPortalView: React.FC<TechnicianPortalViewProps> = ({
  activeJobs,
  wallet,
  isOnline = true,
  isBranchEmployee = false,
  onUpdateStatus,
  onOpenChat,
  onToggleAvailability,
}) => {
  return (
    <div>
      {/* ─── Header con toggle de disponibilidad ─────────────────── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h2>{isBranchEmployee ? 'Trabajos de Técnico de Tienda' : 'Trabajo Activo & Billetera'}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
            {isBranchEmployee
              ? 'Solo recibes trabajos asignados por tu sucursal. El marketplace y las ofertas no aplican a tu cuenta.'
              : 'Gestiona tus órdenes asignadas, atiende solicitudes en vivo y controla tus ingresos.'}
          </p>
        </div>
        {onToggleAvailability && !isBranchEmployee && (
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

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
        {/* ─── Columna principal: trabajos asignados ─────────────── */}
        <div>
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
                    ? 'Estás disponible. Las nuevas solicitudes aparecerán en "Mercado de Solicitudes".'
                    : 'Estás OFFLINE. Activa tu disponibilidad para recibir solicitudes.'}
              </p>
            </div>
          )}
        </div>

        {/* ─── Columna derecha: Billetera / Info tienda ───────────── */}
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
    </div>
  );
};

/** RF-03.4: cada etapa se habilita sólo desde el estado previo correspondiente. */
function etapaHabilitada(actual: ServiceStatus, destino: ServiceStatus): boolean {
  switch (destino) {
    case 'on_the_way':
      return actual === 'assigned';
    case 'in_diagnosis':
      // El facade encadena EN_PUNTO cuando venimos de EN_CAMINO.
      return actual === 'on_the_way' || actual === 'on_site';
    case 'in_progress':
      return actual === 'in_diagnosis';
    case 'completed':
      return actual === 'in_progress';
    default:
      return false;
  }
}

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
          ] as { status: ServiceStatus; label: string; icon: React.ReactNode }[]).map((step) => {
            const habilitado = etapaHabilitada(job.status, step.status);
            return (
              <button
                key={step.status}
                className={`btn ${job.status === step.status ? 'btn-primary' : 'btn-secondary'} btn-sm`}
                style={{
                  ...(step.status === 'completed'
                    ? { background: 'var(--success)', color: '#000', borderColor: 'var(--success)' }
                    : {}),
                  ...(habilitado ? {} : { opacity: 0.45, cursor: 'not-allowed' }),
                }}
                disabled={!habilitado}
                title={habilitado ? step.label : 'Etapa no disponible para el estado actual'}
                onClick={() => onUpdateStatus(job.id, step.status)}
              >
                {step.icon} {step.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  </div>
);
