import React, { useState } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { authApi } from '../../../data/api/authApi';

interface VerifyCodeViewProps {
  email: string;
  /** Código devuelto por el backend en desarrollo (NODE_ENV=development). */
  devCode?: string;
  onVerified: (token: string, usuario: unknown) => void;
  onBack: () => void;
}

/** Verificación OTP de 6 dígitos enviada al correo (paridad con verify_code_screen del móvil). */
export const VerifyCodeView: React.FC<VerifyCodeViewProps> = ({ email, devCode, onVerified, onBack }) => {
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const code = digits.join('');

  const handleChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    setDigits((prev) => {
      const next = [...prev];
      next[index] = clean;
      return next;
    });
    if (clean && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!text) return;
    setDigits(Array.from({ length: 6 }, (_, i) => text[i] ?? ''));
    document.getElementById(`otp-${Math.min(text.length, 5)}`)?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    if (code.length !== 6) {
      setError('Ingresa el código completo de 6 dígitos.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authApi.verifyCode(email, code, 'REGISTRO');
      onVerified(res.token, res.usuario);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código inválido o expirado.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-split">
      <div className="login-left">
        <div className="login-left-bg" />
        <div className="login-left-content">
          <img src="/assets/logo_blanco.png" alt="J&P PERIFÉRICOS S.A.C." className="login-left-logo" />
          <h1 className="login-left-title">Verifica tu correo</h1>
          <p className="login-left-subtitle">
            Por tu seguridad, enviamos un código de 6 dígitos a tu correo electrónico.
            Ingrésalo para activar tu cuenta.
          </p>
        </div>
      </div>

      <div className="login-right">
        <div className="login-form-card" style={{ maxWidth: 460, textAlign: 'center' }}>
          <button
            onClick={onBack}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12, marginBottom: 18, padding: 0 }}
          >
            <ArrowLeft size={14} /> Volver
          </button>

          <ShieldCheck size={40} color="var(--primary)" style={{ marginBottom: 12 }} />

          <h2 style={{ fontSize: 19, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6 }}>
            Código de verificación
          </h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 22 }}>
            Revisa tu bandeja de entrada (y spam). Código enviado a:{' '}
            <strong style={{ color: 'var(--text-primary)' }}>{email}</strong>
          </p>

          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{ padding: '10px 12px', background: 'var(--danger-surface)', border: '1px solid var(--danger)', borderRadius: 6, color: 'var(--danger)', fontSize: 12, marginBottom: 14, textAlign: 'left' }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 20 }} onPaste={handlePaste}>
              {digits.map((d, i) => (
                <input
                  key={i}
                  id={`otp-${i}`}
                  inputMode="numeric"
                  value={d}
                  onChange={(e) => handleChange(i, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(i, e)}
                  style={{
                    width: 44,
                    height: 52,
                    textAlign: 'center',
                    fontSize: 20,
                    fontWeight: 700,
                    fontFamily: 'var(--font-mono)',
                    color: 'var(--text-primary)',
                    background: 'var(--bg-input)',
                    border: `1.5px solid ${d ? 'var(--primary)' : 'var(--border)'}`,
                    borderRadius: 10,
                    outline: 'none',
                  }}
                />
              ))}
            </div>

            {devCode && (
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 14 }}>
                (Modo desarrollo — código: <code style={{ color: 'var(--primary)', fontWeight: 700 }}>{devCode}</code>)
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={submitting || code.length !== 6} style={{ width: '100%', padding: 12, fontSize: 14 }}>
              {submitting ? 'Verificando...' : 'Verificar y activar cuenta'}
            </button>
          </form>

          <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 18 }}>
            Si no recibes el código en unos minutos, revisa la carpeta de spam o vuelve a registrarte.
          </p>
        </div>
      </div>
    </div>
  );
};
