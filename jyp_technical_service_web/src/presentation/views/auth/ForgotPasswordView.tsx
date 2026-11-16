import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Mail } from 'lucide-react';
import { authApi } from '../../../data/api/authApi';

interface ForgotPasswordViewProps {
  onBackToLogin: () => void;
}

/** Recuperación de contraseña en dos pasos: solicitar código por correo y
 *  restablecer con el código (paridad con forgot_password/reset_password del móvil). */
export const ForgotPasswordView: React.FC<ForgotPasswordViewProps> = ({ onBackToLogin }) => {
  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [correo, setCorreo] = useState('');
  const [codigo, setCodigo] = useState('');
  const [nuevaClave, setNuevaClave] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [devCode, setDevCode] = useState<string | undefined>();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword(correo.trim());
      setDevCode(res.codigo);
      setNotice('Si el correo está registrado, recibirás un código de recuperación.');
      setStep('reset');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo solicitar el código.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    if (codigo.trim().length !== 6) {
      setError('El código tiene 6 dígitos.');
      return;
    }
    if (nuevaClave.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    if (nuevaClave !== confirmar) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    setSubmitting(true);
    try {
      await authApi.resetPassword(correo.trim(), codigo.trim(), nuevaClave);
      onBackToLogin();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo restablecer la contraseña.');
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
          <h1 className="login-left-title">Recupera tu acceso</h1>
          <p className="login-left-subtitle">
            Te enviaremos un código de verificación a tu correo para restablecer
            tu contraseña de forma segura.
          </p>
        </div>
      </div>

      <div className="login-right">
        <div className="login-form-card" style={{ maxWidth: 460 }}>
          <button
            onClick={onBackToLogin}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 12, marginBottom: 18, padding: 0 }}
          >
            <ArrowLeft size={14} /> Volver a iniciar sesión
          </button>

          {step === 'request' ? (
            <>
              <Mail size={36} color="var(--primary)" style={{ marginBottom: 12 }} />
              <h2 style={{ fontSize: 19, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6 }}>
                ¿Olvidaste tu clave?
              </h2>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
                Ingresa tu correo registrado y te enviaremos un código de recuperación.
              </p>

              <form onSubmit={handleRequest}>
                {error && (
                  <div style={{ padding: '10px 12px', background: 'var(--danger-surface)', border: '1px solid var(--danger)', borderRadius: 6, color: 'var(--danger)', fontSize: 12, marginBottom: 14 }}>
                    {error}
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Correo electrónico:</label>
                  <input className="form-input" type="email" required value={correo} onChange={(e) => setCorreo(e.target.value)} />
                </div>
                <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: '100%', padding: 12, fontSize: 14 }}>
                  {submitting ? 'Enviando...' : 'Enviar código de recuperación'}
                </button>
              </form>
            </>
          ) : (
            <>
              <KeyRound size={36} color="var(--primary)" style={{ marginBottom: 12 }} />
              <h2 style={{ fontSize: 19, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 6 }}>
                Restablecer contraseña
              </h2>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
                {notice || 'Ingresa el código recibido y tu nueva contraseña.'}
              </p>

              <form onSubmit={handleReset}>
                {error && (
                  <div style={{ padding: '10px 12px', background: 'var(--danger-surface)', border: '1px solid var(--danger)', borderRadius: 6, color: 'var(--danger)', fontSize: 12, marginBottom: 14 }}>
                    {error}
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Código de 6 dígitos:</label>
                  <input
                    className="form-input"
                    required
                    inputMode="numeric"
                    maxLength={6}
                    value={codigo}
                    onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
                    style={{ fontFamily: 'var(--font-mono)', letterSpacing: 4 }}
                  />
                </div>
                {devCode && (
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 12 }}>
                    (Modo desarrollo — código: <code style={{ color: 'var(--primary)', fontWeight: 700 }}>{devCode}</code>)
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">Nueva contraseña (mín. 6):</label>
                  <input className="form-input" type="password" required minLength={6} value={nuevaClave} onChange={(e) => setNuevaClave(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirmar nueva contraseña:</label>
                  <input className="form-input" type="password" required minLength={6} value={confirmar} onChange={(e) => setConfirmar(e.target.value)} />
                </div>
                <button type="submit" className="btn btn-primary" disabled={submitting} style={{ width: '100%', padding: 12, fontSize: 14 }}>
                  {submitting ? 'Restableciendo...' : 'Restablecer contraseña'}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
