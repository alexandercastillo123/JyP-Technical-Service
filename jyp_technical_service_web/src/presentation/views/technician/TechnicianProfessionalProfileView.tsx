import React from 'react';
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  CheckCircle2,
  Clock,
  DollarSign,
  Mail,
  MapPin,
  Phone,
  Radio,
  Star,
  UserRound,
  Wrench,
} from 'lucide-react';
import { TechProfessionalProfile, TechWallet } from '../../../domain/types';

interface TechnicianProfessionalProfileViewProps {
  profile: TechProfessionalProfile | null;
  wallet?: TechWallet;
  onBack: () => void;
}

const EMPTY = 'Sin información registrada';

/** SPEC-QA-WEB-002 / RF-04: perfil profesional del técnico autenticado. */
export const TechnicianProfessionalProfileView: React.FC<TechnicianProfessionalProfileViewProps> = ({
  profile,
  wallet,
  onBack,
}) => {
  const verificationLabel =
    profile?.verificationStatus === 'approved' ? 'TÉCNICO VERIFICADO'
      : profile?.verificationStatus === 'rejected' ? 'VERIFICACIÓN RECHAZADA'
        : profile?.verificationStatus === 'pending' ? 'VERIFICACIÓN PENDIENTE' : null;

  const prestigeLabel = profile?.academicPrestige === 'high_prestige'
    ? 'Alto prestigio (SENATI / universidad)'
    : profile?.academicPrestige === 'other_institute'
      ? 'Otro instituto'
      : profile?.academicPrestige === 'empirical'
        ? 'Empírico sin certificado'
        : EMPTY;

  const approvedCertificates = profile?.certificados.filter((c) => c.estadoRevision === 'APROBADO') ?? [];
  const ratingLabel = profile?.rating != null ? `${profile.rating.toFixed(2)} ★` : 'Sin valoraciones';
  const onTimeLabel = profile?.onTimeRate != null ? `${profile.onTimeRate.toFixed(1)}%` : '—';
  const acceptanceLabel = profile?.tasaAceptacion != null ? `${profile.tasaAceptacion.toFixed(1)}%` : '—';

  return (
    <div>
      {/* Cabecera */}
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
          {profile?.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt=""
              style={{
                width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover',
                border: '3px solid var(--primary)',
              }}
            />
          ) : (
            <div
              style={{
                width: '64px', height: '64px', borderRadius: '50%',
                background: 'var(--bg-surface-2)', display: 'grid', placeItems: 'center',
                border: '1px solid var(--border)',
              }}
            >
              <UserRound size={28} color="var(--text-muted)" />
            </div>
          )}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '20px', fontWeight: 800 }}>
                {profile?.fullName || EMPTY}
              </h2>
              {verificationLabel && (
                <span className="chip chip-normal" style={{ fontSize: '11px', fontWeight: 700 }}>
                  {verificationLabel}
                </span>
              )}
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '4px' }}>
              Mi Perfil Profesional • DNI: {profile?.dniRuc || '—'}
            </p>
          </div>
        </div>
        <button className="btn btn-secondary" onClick={onBack}>
          <ArrowLeft size={15} /> Volver al Inicio
        </button>
      </div>

      {!profile ? (
        <div className="cyber-card" style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--text-muted)' }}>
          <BadgeCheck size={40} style={{ margin: '0 auto 12px' }} />
          <h4 style={{ fontSize: '16px', color: 'var(--text-primary)', fontWeight: 700 }}>
            No se pudo cargar tu perfil profesional
          </h4>
          <p style={{ fontSize: '13px', marginTop: '6px' }}>
            Intenta recargar la sesión. Mientras tanto, tus datos de cuenta siguen disponibles en "Mi Perfil de Usuario".
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          {/* Datos profesionales */}
          <div className="cyber-card">
            <div className="cyber-card-header">
              <div className="cyber-card-title">
                <UserRound size={19} color="var(--primary)" />
                <span>Datos Profesionales</span>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontSize: '13px' }}>
              <div><strong>Tipo de vínculo:</strong> {profile.tipoVinculo === 'EMPLEADO_SUCURSAL' ? 'Empleado de sucursal' : profile.tipoVinculo === 'INDEPENDIENTE' ? 'Independiente' : EMPTY}</div>
              <div><strong>Base:</strong> {profile.tipoVinculo === 'INDEPENDIENTE' ? 'Técnico independiente' : profile.branchName || 'Sin sucursal asignada'}</div>
              <div><strong>Nivel académico:</strong> {prestigeLabel}</div>
              <div><strong>Distrito:</strong> {profile.district || EMPTY}</div>
              <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', color: 'var(--text-secondary)' }}>
                {profile.phone && <span><Phone size={13} style={{ marginRight: '4px' }} />{profile.phone}</span>}
                {profile.email && <span><Mail size={13} style={{ marginRight: '4px' }} />{profile.email}</span>}
              </div>
              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
                <strong>Experiencia:</strong>
                <p style={{ marginTop: '4px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                  {profile.experienciaDescripcion || EMPTY}
                </p>
              </div>
            </div>
          </div>

          {/* Especialidades y tarifas */}
          <div className="cyber-card">
            <div className="cyber-card-header">
              <div className="cyber-card-title">
                <Wrench size={19} color="var(--primary)" />
                <span>Especialidades y Tarifas</span>
              </div>
            </div>
            {profile.especialidades.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Sin especialidades registradas</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {profile.especialidades.map((e) => (
                  <div
                    key={e.especialidadId}
                    style={{
                      padding: '12px 14px', background: 'var(--bg-surface-2)',
                      borderRadius: '12px', border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '14px' }}>{e.nombre}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                      <span>S/. {e.precioBase.toFixed(2)}</span>
                      <span><Clock size={12} style={{ marginRight: '4px' }} />{e.tiempoEstimadoMinutos} min</span>
                      <span>{e.aniosExperiencia} años de experiencia</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Certificados aprobados */}
          <div className="cyber-card">
            <div className="cyber-card-header">
              <div className="cyber-card-title">
                <Award size={19} color="var(--primary)" />
                <span>Certificaciones Aprobadas</span>
              </div>
            </div>
            {approvedCertificates.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Sin certificados aprobados</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {approvedCertificates.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      padding: '12px 14px', background: 'var(--bg-surface-2)',
                      borderRadius: '12px', border: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ fontWeight: 700, fontSize: '14px' }}>{c.titulo}</div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      {c.institucion}{c.fechaEmision ? ` • ${c.fechaEmision}` : ''}
                    </div>
                    {c.documentoUrl && (
                      <a
                        href={c.documentoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-secondary btn-sm"
                        style={{ marginTop: '8px', textDecoration: 'none' }}
                      >
                        Ver documento
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Métricas y billetera */}
          <div className="cyber-card">
            <div className="cyber-card-header">
              <div className="cyber-card-title">
                <Star size={19} color="var(--primary)" />
                <span>Desempeño y Billetera</span>
              </div>
            </div>
            <div className="kpi-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
              <div className="kpi-card">
                <span className="kpi-title">Calificación</span>
                <div className="kpi-value" style={{ fontSize: '20px' }}>{ratingLabel}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  {profile.reviewsCount} valoraciones
                </div>
              </div>
              <div className="kpi-card">
                <span className="kpi-title">Servicios completados</span>
                <div className="kpi-value" style={{ fontSize: '20px' }}>{profile.totalCompleted}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  Cumplimiento: {onTimeLabel}
                </div>
              </div>
              <div className="kpi-card">
                <span className="kpi-title">Tasa de aceptación</span>
                <div className="kpi-value" style={{ fontSize: '20px' }}>{acceptanceLabel}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Ofertas aceptadas</div>
              </div>
              <div className="kpi-card">
                <span className="kpi-title">Disponibilidad</span>
                <div className="kpi-value" style={{ fontSize: '20px' }}>
                  {profile.disponible ? 'Disponible' : 'Pausado'}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                  <Radio size={12} style={{ marginRight: '4px' }} />Radio: {profile.radioCoberturaKm} km
                </div>
              </div>
            </div>
            <div style={{ marginTop: '16px', borderTop: '1px solid var(--border)', paddingTop: '14px', fontSize: '13px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
                <DollarSign size={16} color="var(--primary)" /> Billetera Digital J&P
              </div>
              <div style={{ marginTop: '6px', color: 'var(--text-secondary)' }}>
                Saldo: {wallet ? `S/. ${wallet.balance.toFixed(2)}` : '—'} •
                Total acumulado: {wallet ? `S/. ${wallet.totalEarned.toFixed(2)}` : '—'}
              </div>
              <div style={{ marginTop: '6px', color: 'var(--success)' }}>
                <CheckCircle2 size={13} style={{ marginRight: '4px' }} />
                <MapPin size={13} style={{ marginRight: '4px' }} />
                {profile.district || 'Ubicación no registrada'}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
