import React, { useState } from 'react';
import { X, CreditCard, ShieldCheck, AlertTriangle, Loader2 } from 'lucide-react';

interface CulqiPaymentModalProps {
  open: boolean;
  amount: number;
  email: string;
  publicKey: string | null;
  /** 'real' usa la API de Culqi; 'simulado' genera un token local para desarrollo. */
  modo: 'real' | 'simulado';
  onClose: () => void;
  /** Entrega el token de tarjeta para que el backend realice el cargo. */
  onSuccess: (token: string) => void;
}

const TARJETAS_PRUEBA = [
  { label: 'Visa aprobada', number: '4111 1111 1111 1111' },
  { label: 'Mastercard aprobada', number: '5111 1111 1111 1118' },
  { label: 'Visa rechazada', number: '4000 0000 0000 0002' },
];

function formatearTarjeta(value: string): string {
  return value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
}

function formatearVencimiento(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  if (digits.length < 3) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/**
 * Tokenización directa contra Culqi (misma estrategia que el proyecto de
 * referencia): no se carga SDK ni se agrega dependencia; se hace POST a
 * https://secure.culqi.com/v2/tokens con la llave PÚBLICA.
 * El backend nunca recibe los datos de la tarjeta, solo el token.
 */
export const CulqiPaymentModal: React.FC<CulqiPaymentModalProps> = ({
  open,
  amount,
  email,
  publicKey,
  modo,
  onClose,
  onSuccess,
}) => {
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState(email);
  const [numero, setNumero] = useState('');
  const [vencimiento, setVencimiento] = useState('');
  const [cvv, setCvv] = useState('');
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const esPrueba = modo === 'simulado' || (publicKey ?? '').startsWith('pk_test_');

  const tokenizar = async (): Promise<string> => {
    if (modo === 'simulado' || !publicKey) {
      return `tkn_sim_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }

    const [mm, yy] = vencimiento.split('/');
    const response = await fetch('https://secure.culqi.com/v2/tokens', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${publicKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        card_number: numero.replace(/\s/g, ''),
        cvv,
        expiration_month: Number(mm),
        expiration_year: Number(`20${yy}`),
        email: correo,
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data?.object !== 'token' || !data?.id) {
      throw new Error(data?.user_message || data?.merchant_message || 'No se pudo tokenizar la tarjeta.');
    }
    return data.id as string;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (nombre.trim().length < 3) return setError('Ingresa el nombre del titular.');
    if (!/^\S+@\S+\.\S+$/.test(correo)) return setError('Ingresa un correo válido.');
    if (numero.replace(/\s/g, '').length !== 16) return setError('El número de tarjeta debe tener 16 dígitos.');
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(vencimiento)) return setError('Usa el formato MM/AA.');
    if (!/^\d{3,4}$/.test(cvv)) return setError('El CVV debe tener 3 o 4 dígitos.');

    setProcesando(true);
    try {
      const token = await tokenizar();
      onSuccess(token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al procesar la tarjeta.');
    } finally {
      setProcesando(false);
    }
  };

  const usarTarjetaPrueba = (numeroTarjeta: string) => {
    setNumero(formatearTarjeta(numeroTarjeta));
    setVencimiento('12/30');
    setCvv('123');
    setCorreo(correo || 'test@culqi.com');
    setNombre(nombre || 'Prueba Culqi');
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Pago con Culqi">
      <div className="modal-container" style={{ maxWidth: '480px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <h3 style={{ margin: 0, fontSize: '17px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CreditCard size={18} /> Pago con tarjeta
          </h3>
          <button
            onClick={onClose}
            aria-label="Cerrar"
            type="button"
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        <div style={{ fontSize: '26px', fontWeight: 800, color: 'var(--primary)', marginBottom: '4px' }}>
          S/. {amount.toFixed(2)}
        </div>
        <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginBottom: '16px' }}>
          Procesado por Culqi · No almacenamos datos de tu tarjeta
        </div>

        {esPrueba && (
          <div
            style={{
              padding: '10px 12px',
              marginBottom: '14px',
              background: 'rgba(255, 170, 0, 0.1)',
              border: '1px solid rgba(255, 170, 0, 0.35)',
              borderRadius: '6px',
              fontSize: '11px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, marginBottom: '6px' }}>
              <AlertTriangle size={13} /> MODO PRUEBA — tarjetas de prueba
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {TARJETAS_PRUEBA.map((t) => (
                <button
                  key={t.number}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '10px', padding: '4px 7px' }}
                  onClick={() => usarTarjetaPrueba(t.number)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <label className="form-label">
            Titular de la tarjeta
            <input
              className="form-input"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Nombre como aparece en la tarjeta"
              disabled={procesando}
            />
          </label>
          <label className="form-label">
            Correo electrónico
            <input
              className="form-input"
              type="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="cliente@correo.com"
              disabled={procesando}
            />
          </label>
          <label className="form-label">
            Número de tarjeta
            <input
              className="form-input mono"
              inputMode="numeric"
              value={numero}
              onChange={(e) => setNumero(formatearTarjeta(e.target.value))}
              placeholder="0000 0000 0000 0000"
              disabled={procesando}
            />
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <label className="form-label">
              Vencimiento
              <input
                className="form-input mono"
                inputMode="numeric"
                value={vencimiento}
                onChange={(e) => setVencimiento(formatearVencimiento(e.target.value))}
                placeholder="MM/AA"
                disabled={procesando}
              />
            </label>
            <label className="form-label">
              CVV
              <input
                className="form-input mono"
                inputMode="numeric"
                type="password"
                maxLength={4}
                value={cvv}
                onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
                placeholder="123"
                disabled={procesando}
              />
            </label>
          </div>

          {error && (
            <div style={{ color: 'var(--danger)', fontSize: '12px' }} role="alert">
              {error}
            </div>
          )}

          <button className="btn btn-primary" type="submit" disabled={procesando} style={{ padding: '11px' }}>
            {procesando ? (
              <><Loader2 size={15} className="spin" /> Procesando...</>
            ) : (
              <><ShieldCheck size={15} /> Pagar S/. {amount.toFixed(2)}</>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
