import React from 'react';
import {
  BarChart3,
  TrendingUp,
  Building,
  Users,
  DollarSign,
  Award,
  ShieldCheck,
} from 'lucide-react';
import { Branch, ServiceRequest } from '../../../domain/types';

export interface AdminMetricsSnapshot {
  totalUsuarios: number;
  totalTecnicos: number;
  pendientes: number;
  totalSucursales: number;
  completados: number;
  cancelados: number;
  tasa: number;
  ingreso: number;
  comision: number;
  categorias: Array<{
    categoria: string;
    total_solicitudes: number;
    completados: number;
    cancelados: number;
    precio_promedio: number;
  }>;
}

export interface AdminCancellationItem {
  solicitud_id: number;
  categoria: string;
  cliente_nombre: string;
  tecnico_nombre: string;
  motivo_cancelacion: string;
  cancelado_por_rol: string | null;
  fecha_cancelacion: string;
  penalizacion_estrellas: number;
}

interface AdminOverviewViewProps {
  branches: Branch[];
  requests: ServiceRequest[];
  metrics?: AdminMetricsSnapshot;
  cancellations?: AdminCancellationItem[];
}

const CATEGORY_BAR_COLORS = ['var(--primary)', 'var(--accent)', 'var(--warning)', 'var(--info)'];

export const AdminOverviewView: React.FC<AdminOverviewViewProps> = ({
  branches,
  metrics,
  cancellations = [],
}) => {
  const totalSolicitudes = metrics?.categorias.reduce((acc, c) => acc + c.total_solicitudes, 0) ?? 0;

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2>Dirección Central J&P — Métricas de Red Lima Metropolitana</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
          Consolidado multi-sucursal de operaciones de soporte técnico, comisiones y volumen de mercado.
        </p>
      </div>

      {/* KPI Cards — datos reales del BI (GET /admin/dashboard-metrics) */}
      <div className="kpi-grid">
        <div className="kpi-card kpi-accent">
          <div className="kpi-header">
            <span className="kpi-title">Volumen Total Bruto</span>
            <DollarSign size={18} className="kpi-icon" />
          </div>
          <div className="kpi-value">
            S/. {(metrics?.ingreso ?? 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}
          </div>
          <div className="kpi-trend" style={{ color: 'var(--success)' }}>
            <TrendingUp size={14} /> {metrics?.completados ?? 0} servicios completados
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Tasa de Completado</span>
            <Award size={18} className="kpi-icon" />
          </div>
          <div className="kpi-value" style={{ color: 'var(--primary)' }}>
            {metrics?.tasa ?? 0}%
          </div>
          <div className="kpi-trend">
            <span>{metrics?.cancelados ?? 0} cancelaciones registradas</span>
          </div>
        </div>

        <div className="kpi-card kpi-info">
          <div className="kpi-header">
            <span className="kpi-title">Sucursales Físicas</span>
            <Building size={18} className="kpi-icon" />
          </div>
          <div className="kpi-value">{metrics?.totalSucursales ?? branches.length}</div>
          <div className="kpi-trend" style={{ color: 'var(--info)' }}>
            <span>{branches.length} visibles en la red</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Técnicos en la Plataforma</span>
            <Users size={18} className="kpi-icon" />
          </div>
          <div className="kpi-value">{metrics?.totalTecnicos ?? 0}</div>
          <div className="kpi-trend" style={{ color: 'var(--success)' }}>
            <ShieldCheck size={14} />
            {metrics && metrics.pendientes > 0
              ? ` ${metrics.pendientes} pendiente(s) de verificación`
              : ' Verificación al día'}
          </div>
        </div>
      </div>

      {/* Branches Performance Grid */}
      <div className="cyber-card">
        <div className="cyber-card-header">
          <div className="cyber-card-title">
            <Building size={18} color="var(--primary)" />
            <span>Rendimiento por Sucursal en Lima</span>
          </div>
          <span className="chip chip-in-progress">{branches.length} SEDES EN LA RED</span>
        </div>

        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>SUCURSAL</th>
                <th>DISTRITO & DIRECCIÓN</th>
                <th>HORARIO DE ATENCIÓN</th>
                <th>TÉCNICOS ACTIVOS</th>
                <th>CALIFICACIÓN CLIENTES</th>
                <th>ESTADO</th>
              </tr>
            </thead>
            <tbody>
              {branches.map((b) => (
                <tr key={b.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <img
                        src={b.imageUrl}
                        alt=""
                        style={{ width: '40px', height: '40px', borderRadius: '4px', objectFit: 'cover' }}
                      />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '13px' }}>{b.name}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{b.phone}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{b.district}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{b.address}</div>
                  </td>
                  <td>
                    <span style={{ fontSize: '12px', fontFamily: 'var(--font-mono)' }}>{b.schedule}</span>
                  </td>
                  <td>
                    <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--primary)' }}>
                      {b.activeTechniciansCount} técnicos en ruta
                    </div>
                  </td>
                  <td>
                    <span style={{ color: 'var(--warning)', fontWeight: 700, fontFamily: 'var(--font-mono)' }}>
                      ★ {b.rating} ({b.reviewsCount} reseñas)
                    </span>
                  </td>
                  <td>
                    <span className="chip chip-completed">OPERATIVA</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Métricas de Cancelaciones y Demanda Real ── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '20px' }}>
        <div className="cyber-card">
          <div className="cyber-card-header">
            <div className="cyber-card-title">
              <BarChart3 size={18} color="var(--error)" />
              <span>Auditoría de Cancelaciones y Penalizaciones (-0.2★)</span>
            </div>
            <span className="chip chip-cancelled">CONTROL ANTI-ABUSO</span>
          </div>
          <div style={{ padding: '16px' }}>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: 0 }}>
              Registro de cancelaciones tardías que redujeron la calificación del usuario:
            </p>
            {cancellations.length === 0 ? (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', padding: '12px 0' }}>
                Aún no hay cancelaciones registradas en la plataforma.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {cancellations.slice(0, 4).map((c) => (
                  <div
                    key={c.solicitud_id}
                    style={{
                      background: 'var(--surface-1)',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      borderLeft: `3px solid ${c.cancelado_por_rol === 'CLIENTE' ? 'var(--error)' : 'var(--warning)'}`,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 700 }}>
                      <span>
                        {c.cliente_nombre} (Cliente)
                        {c.tecnico_nombre && c.tecnico_nombre !== 'Sin técnico asignado' && (
                          <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                            {' '}· Téc: {c.tecnico_nombre}
                          </span>
                        )}
                      </span>
                      <span style={{ color: 'var(--error)' }}>
                        -{c.penalizacion_estrellas.toFixed(2)} Estrellas
                      </span>
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      Motivo: "{c.motivo_cancelacion}"
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="cyber-card">
          <div className="cyber-card-header">
            <div className="cyber-card-title">
              <TrendingUp size={18} color="var(--primary)" />
              <span>Demanda de Servicios Técnicos por Categoría</span>
            </div>
            <span className="chip chip-in-progress">MÉTRICA EN VIVO</span>
          </div>
          <div style={{ padding: '16px' }}>
            {!metrics || metrics.categorias.length === 0 || totalSolicitudes === 0 ? (
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                Aún no hay solicitudes registradas para calcular la demanda por categoría.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {metrics.categorias.slice(0, 4).map((c, idx) => {
                  const pct = Math.round((c.total_solicitudes / totalSolicitudes) * 100);
                  return (
                    <div key={c.categoria}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                        <span>{c.categoria}</span>
                        <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{pct}%</span>
                      </div>
                      <div style={{ height: '6px', background: 'var(--surface-1)', borderRadius: '3px', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            background: CATEGORY_BAR_COLORS[idx % CATEGORY_BAR_COLORS.length],
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
