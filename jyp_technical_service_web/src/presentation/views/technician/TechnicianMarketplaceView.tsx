import React, { useState } from 'react';
import {
  Bell,
  CheckCircle2,
  MapPin,
  Send,
  AlertTriangle,
  Store,
} from 'lucide-react';
import { ServiceRequest } from '../../../domain/types';

interface TechnicianMarketplaceViewProps {
  incomingRequests: ServiceRequest[];
  isOnline?: boolean;
  /** Técnico interno: no participa del marketplace ni de ofertas. */
  isBranchEmployee?: boolean;
  onSendOffer: (requestId: string, price: number, message: string, isCounter: boolean) => Promise<boolean>;
  hasOffered?: (requestId: string) => boolean;
  onToggleAvailability?: (val: boolean) => void;
}

/** RF-04: pantalla independiente del mercado de solicitudes (sin billetera ni trabajos activos). */
export const TechnicianMarketplaceView: React.FC<TechnicianMarketplaceViewProps> = ({
  incomingRequests,
  isOnline = true,
  isBranchEmployee = false,
  onSendOffer,
  hasOffered,
  onToggleAvailability,
}) => {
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

    if (!Number.isFinite(price) || price <= 0) {
      setPriceError('Ingresa un precio válido.');
      return;
    }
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
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h2>Mercado de Solicitudes</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
            Solicitudes abiertas en tu zona. Envía una propuesta o contraoferta al cliente.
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

      {isBranchEmployee && (
        <div
          className="cyber-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '14px 16px',
            marginBottom: '18px',
            border: '1px solid var(--border)',
          }}
        >
          <Store size={18} color="var(--primary)" />
          <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
            Tu cuenta está vinculada a una sucursal: recibes trabajos asignados directamente y no participas del marketplace.
          </span>
        </div>
      )}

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
