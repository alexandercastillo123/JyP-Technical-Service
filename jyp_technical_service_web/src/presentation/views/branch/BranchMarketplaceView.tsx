import React, { useState } from 'react';
import {
  Radio,
  MapPin,
  Laptop,
  Clock,
  Wrench,
  Check,
  Send,
  AlertCircle,
  Users,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { ServiceRequest, UserEntity } from '../../../domain/types';

interface BranchMarketplaceViewProps {
  branchName: string;
  openRequests: ServiceRequest[];
  technicians: UserEntity[];
  onSendOffer: (
    requestId: string,
    price: number,
    message: string,
    technicianId: string,
    isCounter: boolean
  ) => void;
}

export const BranchMarketplaceView: React.FC<BranchMarketplaceViewProps> = ({
  branchName,
  openRequests,
  technicians,
  onSendOffer,
}) => {
  const [selectedReq, setSelectedReq] = useState<ServiceRequest | null>(null);
  const [selectedTechId, setSelectedTechId] = useState<string>(technicians[0]?.id || '');
  const [proposedPrice, setProposedPrice] = useState<string>('');
  const [proposalMsg, setProposalMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isCounterOffer, setIsCounterOffer] = useState<boolean>(false);

  const handleOpenModal = (req: ServiceRequest, counter: boolean) => {
    setSelectedReq(req);
    setIsCounterOffer(counter);
    setProposedPrice(req.estimatedPrice.toString());
    setSelectedTechId(technicians[0]?.id || '');
    setProposalMsg(
      `Servicio oficial de ${branchName}. Asignaremos a un especialista con repuestos garantizados y boleta.`
    );
    setErrorMsg('');
  };

  const handleSend = () => {
    if (!selectedReq) return;
    const price = parseFloat(proposedPrice);
    if (isNaN(price) || price <= 0) {
      setErrorMsg('Ingresa un monto válido para la propuesta.');
      return;
    }
    if (!selectedTechId) {
      setErrorMsg('Debes seleccionar un técnico de tu sucursal para ejecutar este trabajo.');
      return;
    }

    onSendOffer(selectedReq.id, price, proposalMsg, selectedTechId, isCounterOffer);
    setSelectedReq(null);
  };

  return (
    <div>
      {/* View Header */}
      <div style={{ marginBottom: '22px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--primary)' }}>
          <Radio size={20} className="pulse-slow" />
          <h2 style={{ margin: 0 }}>Mercado de Solicitudes Abiertas (inDrive Marketplace)</h2>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
          Clientes cercanos solicitando soporte IT. Postula con tu sucursal ({branchName}) y designa a tus técnicos disponibles.
        </p>
      </div>

      {openRequests.length === 0 ? (
        <div
          className="cyber-card"
          style={{ padding: '60px 20px', textAlign: 'center', color: 'var(--text-muted)' }}
        >
          <Radio size={48} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
          <h3 style={{ fontSize: '16px', color: 'var(--text-primary)' }}>
            No hay solicitudes abiertas en este momento
          </h3>
          <p style={{ fontSize: '13px', marginTop: '6px' }}>
            Las nuevas solicitudes de clientes en tu radio de cobertura aparecerán aquí en tiempo real.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '16px' }}>
          {openRequests.map((req) => (
            <div
              key={req.id}
              className="cyber-card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '14px',
                border: '1px solid var(--border)',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--primary)', fontWeight: 700 }}>
                    TICKET #{req.id}
                  </span>
                  <span className={`chip chip-${req.priority}`} style={{ fontSize: '10px' }}>
                    {req.priority.toUpperCase()}
                  </span>
                </div>

                <h3 style={{ fontSize: '15px', fontWeight: 700, margin: '0 0 6px 0', color: 'var(--text-primary)' }}>
                  {req.title}
                </h3>

                <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', margin: '0 0 10px 0', lineHeight: 1.4 }}>
                  {req.description}
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '12px', color: 'var(--text-muted)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Laptop size={13} color="var(--primary)" />
                    <span>Dispositivo: <strong>{req.deviceBrandModel}</strong></span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MapPin size={13} color="var(--primary)" />
                    <span>Ubicación: {req.address}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Clock size={13} />
                    <span>Cliente: {req.clientName}</span>
                  </div>
                </div>
              </div>

              {/* Price & Action row */}
              <div
                style={{
                  paddingTop: '12px',
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: '10px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                    Presupuesto Sugerido
                  </div>
                  <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--primary)', fontFamily: 'var(--font-mono)' }}>
                    S/. {req.estimatedPrice.toFixed(2)}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '11px' }}
                    onClick={() => handleOpenModal(req, true)}
                  >
                    Contrapropuesta
                  </button>
                  <button
                    className="btn btn-primary btn-sm"
                    style={{ fontSize: '11px' }}
                    onClick={() => handleOpenModal(req, false)}
                  >
                    <Send size={12} /> Postular
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL PARA ENVIAR PROPUESTA DE SUCURSAL */}
      {selectedReq && (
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
          <div className="cyber-card" style={{ maxWidth: '520px', width: '100%', border: '1px solid var(--primary)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <Wrench size={22} color="var(--primary)" />
              <h3 style={{ fontSize: '16px', margin: 0 }}>
                {isCounterOffer ? 'Enviar Contrapropuesta de Sucursal' : 'Postular Propuesta a Solicitud'}
              </h3>
            </div>

            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '14px' }}>
              Ticket #{selectedReq.id}: <strong>{selectedReq.title}</strong> ({selectedReq.clientName})
            </div>

            {errorMsg && (
              <div
                style={{
                  background: 'rgba(239, 68, 68, 0.1)',
                  color: 'var(--error)',
                  padding: '8px 12px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  marginBottom: '14px',
                }}
              >
                {errorMsg}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">
                <Users size={14} style={{ display: 'inline', marginRight: '6px' }} />
                Designar Técnico de la Sucursal para este servicio:
              </label>
              <select
                className="form-select"
                value={selectedTechId}
                onChange={(e) => setSelectedTechId(e.target.value)}
              >
                {technicians.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} (Especialista Sucursal)
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Monto del Servicio (S/.):</label>
              <input
                type="number"
                step="0.5"
                className="form-input"
                value={proposedPrice}
                onChange={(e) => setProposedPrice(e.target.value)}
              />
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Presupuesto sugerido por cliente: S/. {selectedReq.estimatedPrice.toFixed(2)}
              </span>
            </div>

            <div className="form-group">
              <label className="form-label">Explicación técnica / Mensaje para el cliente:</label>
              <textarea
                rows={3}
                className="form-textarea"
                value={proposalMsg}
                onChange={(e) => setProposalMsg(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '18px' }}>
              <button className="btn btn-secondary" onClick={() => setSelectedReq(null)}>
                Cancelar
              </button>
              <button className="btn btn-primary" onClick={handleSend}>
                <Check size={14} /> Enviar Propuesta Oficial
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
