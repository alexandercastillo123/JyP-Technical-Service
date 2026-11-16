import React, { useState } from 'react';
import {
  CreditCard,
  QrCode,
  Store,
  Check,
  ShieldCheck,
  Smartphone,
  Banknote,
  Truck,
  Clock,
  Phone,
  Key,
} from 'lucide-react';
import { Branch, BranchPaymentConfig } from '../../../domain/types';

interface BranchSettingsViewProps {
  branch: Branch;
  onSaveConfig: (config: Partial<BranchPaymentConfig>) => void;
}

export const BranchSettingsView: React.FC<BranchSettingsViewProps> = ({
  branch,
  onSaveConfig,
}) => {
  const currentConfig: BranchPaymentConfig = branch.paymentConfig || {
    culqiPublicKey: '',
    culqiMerchantCode: '',
    culqiEnabled: false,
    acceptCard: true,
    acceptYapePlin: true,
    acceptCash: true,
    deliveryBaseFee: 0,
  };

  const [culqiPublicKey, setCulqiPublicKey] = useState(currentConfig.culqiPublicKey || '');
  const [culqiMerchantCode, setCulqiMerchantCode] = useState(currentConfig.culqiMerchantCode || '');
  const [culqiEnabled, setCulqiEnabled] = useState(currentConfig.culqiEnabled);
  const [acceptCard, setAcceptCard] = useState(currentConfig.acceptCard);
  const [acceptYapePlin, setAcceptYapePlin] = useState(currentConfig.acceptYapePlin);
  const [acceptCash, setAcceptCash] = useState(currentConfig.acceptCash);
  const [deliveryBaseFee, setDeliveryBaseFee] = useState<number>(currentConfig.deliveryBaseFee ?? 0);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig({
      culqiPublicKey,
      culqiMerchantCode,
      culqiEnabled,
      acceptCard,
      acceptYapePlin,
      acceptCash,
      deliveryBaseFee,
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Store size={22} color="var(--primary)" />
          <h2 style={{ margin: 0 }}>Configuración de Sucursal y Pagos</h2>
        </div>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
          Personaliza los métodos de cobro para el carrito independiente de <strong>{branch.name}</strong> y genera tu QR oficial.
        </p>
      </div>

      {savedSuccess && (
        <div
          style={{
            background: 'rgba(16, 185, 129, 0.12)',
            border: '1px solid var(--success)',
            color: 'var(--success)',
            padding: '12px 16px',
            borderRadius: '10px',
            marginBottom: '20px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '13px',
          }}
        >
          <Check size={18} />
          <span>¡Configuración de pagos y credenciales guardada correctamente en el sistema!</span>
        </div>
      )}

      <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {/* CULQI INTEGRATION CARD */}
        <div className="cyber-card" style={{ border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <CreditCard size={20} color="var(--primary)" />
              <h3 style={{ fontSize: '16px', margin: 0 }}>Pagos en Línea de la Tienda</h3>
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={culqiEnabled}
                onChange={(e) => setCulqiEnabled(e.target.checked)}
              />
              <span>Habilitar pago con tarjeta / QR</span>
            </label>
          </div>

          <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '16px', lineHeight: 1.5 }}>
            Los pagos en línea se depositarán directamente en la cuenta de comercio vinculada a esta sucursal. Los servicios de soporte técnico utilizan negociación directa inDrive sin cobro por la app.
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div className="form-group">
              <label className="form-label">
                <Key size={13} style={{ display: 'inline', marginRight: '6px' }} />
                Llave pública de la pasarela (Public Key):
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="pk_test_..."
                value={culqiPublicKey}
                onChange={(e) => setCulqiPublicKey(e.target.value)}
                disabled={!culqiEnabled}
              />
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Proporcionada en el panel de tu pasarela de pagos.</span>
            </div>

            <div className="form-group">
              <label className="form-label">
                <ShieldCheck size={13} style={{ display: 'inline', marginRight: '6px' }} />
                Código de Comercio (Merchant ID):
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="COMM_JYP_..."
                value={culqiMerchantCode}
                onChange={(e) => setCulqiMerchantCode(e.target.value)}
                disabled={!culqiEnabled}
              />
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Identificador único de sucursal.</span>
            </div>
          </div>

          {/* MÉTODOS DE PAGO PERMITIDOS */}
          <div style={{ background: 'var(--bg-surface-2)', padding: '16px', borderRadius: '10px' }}>
            <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '12px', color: 'var(--text-primary)' }}>
              Métodos de Pago Activos para el Carrito de esta Tienda:
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px',
                  background: 'var(--bg-card)',
                  borderRadius: '8px',
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={acceptCard}
                  onChange={(e) => setAcceptCard(e.target.checked)}
                  disabled={!culqiEnabled}
                />
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <CreditCard size={14} color="var(--primary)" /> Tarjetas Débito / Crédito
                  </div>
                  <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>Visa, Mastercard, Diners</div>
                </div>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px',
                  background: 'var(--bg-card)',
                  borderRadius: '8px',
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={acceptYapePlin}
                  onChange={(e) => setAcceptYapePlin(e.target.checked)}
                  disabled={!culqiEnabled}
                />
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Smartphone size={14} color="var(--info)" /> Yape / Plin (pago con QR)
                  </div>
                  <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>Escaneo directo desde app</div>
                </div>
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px',
                  background: 'var(--bg-card)',
                  borderRadius: '8px',
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                }}
              >
                <input
                  type="checkbox"
                  checked={acceptCash}
                  onChange={(e) => setAcceptCash(e.target.checked)}
                />
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Banknote size={14} color="var(--success)" /> Efectivo Contraentrega
                  </div>
                  <div style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>Pago físico en mostrador o entrega</div>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* CULQI QR PREVIEW CARD */}
        <div className="cyber-card" style={{ border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <QrCode size={20} color="var(--primary)" />
            <h3 style={{ fontSize: '16px', margin: 0 }}>Generador de Código QR de Cobro Dinámico</h3>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 220px', gap: '20px', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Este código QR se generará automáticamente en la pantalla del cliente cuando seleccione <strong>Yape / Plin (QR)</strong> durante su checkout de repuestos para esta sucursal.
              </p>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px' }}>
                • Nombre comercial: <strong>{branch.name}</strong><br />
                • Código de comercio activo: <code>{culqiMerchantCode || '(sin configurar)'}</code><br />
                • Depósito automático a cuenta bancaria registrada
              </div>
            </div>

            {branch.paymentConfig?.qrCodeUrl ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  padding: '16px',
                  background: '#fff',
                  borderRadius: '12px',
                  color: '#000',
                  textAlign: 'center',
                }}
              >
                <img
                  src={branch.paymentConfig.qrCodeUrl}
                  alt="QR de cobro de la sucursal"
                  style={{ width: '130px', height: '130px' }}
                />
                <div style={{ fontSize: '11px', fontWeight: 800, marginTop: '8px', color: '#111' }}>
                  PAGAR CON QR / YAPE
                </div>
                <div style={{ fontSize: '9px', color: '#666' }}>{branch.name}</div>
              </div>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  padding: '16px',
                  background: 'var(--bg-surface-2)',
                  border: '1px dashed var(--border)',
                  borderRadius: '12px',
                  textAlign: 'center',
                  fontSize: '12px',
                  color: 'var(--text-muted)',
                }}
              >
                <QrCode size={28} color="var(--text-muted)" style={{ margin: '0 auto 8px' }} />
                QR aún no configurado. Guarda tus credenciales para habilitar el cobro con QR.
              </div>
            )}
          </div>
        </div>

        {/* LOGISTICS & BRANCH DATA CARD */}
        <div className="cyber-card" style={{ border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
            <Truck size={20} color="var(--primary)" />
            <h3 style={{ fontSize: '16px', margin: 0 }}>Tarifa de Despacho y Logística</h3>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label className="form-label">Costo Base de Delivery Exprés (S/.):</label>
              <input
                type="number"
                step="0.5"
                className="form-input"
                value={deliveryBaseFee}
                onChange={(e) => setDeliveryBaseFee(parseFloat(e.target.value) || 0)}
              />
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Monto sumado al carrito para envíos con motorizado.</span>
            </div>

            <div className="form-group">
              <label className="form-label">
                <Clock size={13} style={{ display: 'inline', marginRight: '6px' }} />
                Horario de Atención:
              </label>
              <input
                type="text"
                className="form-input"
                value={branch.schedule}
                disabled
              />
              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Configurado en registro de tienda.</span>
            </div>
          </div>
        </div>

        {/* Submit */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
          <button type="submit" className="btn btn-primary" style={{ padding: '12px 28px', fontSize: '14px' }}>
            <Check size={16} /> Guardar Configuración de Tienda
          </button>
        </div>
      </form>
    </div>
  );
};
