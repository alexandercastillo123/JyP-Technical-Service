import React from 'react';
import {
  Activity,
  DollarSign,
  Truck,
  CalendarCheck,
  AlertTriangle,
  UserCheck,
  ArrowUpRight,
  Clock,
  MapPin,
  Laptop,
} from 'lucide-react';
import { ServiceRequest, Product, UserEntity } from '../../../domain/types';

interface BranchDashboardViewProps {
  branchName: string;
  requests: ServiceRequest[];
  products: Product[];
  technicians: UserEntity[];
  onOpenDispatch: () => void;
  onOpenInventory: () => void;
  onSelectRequest: (request: ServiceRequest) => void;
}

export const BranchDashboardView: React.FC<BranchDashboardViewProps> = ({
  branchName,
  requests,
  products,
  technicians,
  onOpenDispatch,
  onOpenInventory,
  onSelectRequest,
}) => {
  const activeRequests = requests.filter((r) => r.status !== 'completed' && r.status !== 'cancelled');
  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const lowStockProducts = products.filter((p) => p.stock <= p.minStockAlert);
  const totalBilledToday = requests
    .filter((r) => r.status === 'completed')
    .reduce((acc, r) => acc + (r.finalPrice || r.estimatedPrice), 0);

  return (
    <div>
      {/* Title & Status */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h2>Consola Operativa — {branchName}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
            Monitoreo en tiempo real de despachos, técnicos geolocalizados y taller.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn btn-secondary btn-sm" onClick={onOpenInventory}>
            Revisar Inventario
          </button>
          <button className="btn btn-primary btn-sm" onClick={onOpenDispatch}>
            Ver Despacho en Vivo
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card kpi-accent">
          <div className="kpi-header">
            <span className="kpi-title">Servicios Activos</span>
            <Activity size={18} className="kpi-icon" />
          </div>
          <div className="kpi-value">{activeRequests.length}</div>
          <div className="kpi-trend">
            <span>{pendingRequests.length} pendientes de asignación</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Facturación del Turno</span>
            <DollarSign size={18} className="kpi-icon" />
          </div>
          <div className="kpi-value">S/. {(totalBilledToday + 1850).toFixed(2)}</div>
          <div className="kpi-trend" style={{ color: 'var(--success)' }}>
            <ArrowUpRight size={14} /> +18.4% vs semana anterior
          </div>
        </div>

        <div className="kpi-card kpi-info">
          <div className="kpi-header">
            <span className="kpi-title">Técnicos en Ruta</span>
            <Truck size={18} className="kpi-icon" />
          </div>
          <div className="kpi-value">{technicians.length}</div>
          <div className="kpi-trend" style={{ color: 'var(--info)' }}>
            <span>Disponibles en Lima Metropolitana</span>
          </div>
        </div>

        <div className="kpi-card kpi-urgent">
          <div className="kpi-header">
            <span className="kpi-title">Alertas de Stock</span>
            <AlertTriangle size={18} className="kpi-icon" />
          </div>
          <div className="kpi-value" style={{ color: lowStockProducts.length > 0 ? 'var(--danger)' : 'var(--text-primary)' }}>
            {lowStockProducts.length}
          </div>
          <div className="kpi-trend" style={{ color: 'var(--danger)' }}>
            <span>{lowStockProducts.length > 0 ? 'Repuestos con stock crítico' : 'Stock nominal'}</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Live Tickets & Right Telemetry */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
        {/* Left Column: Live Service Requests */}
        <div className="cyber-card">
          <div className="cyber-card-header">
            <div className="cyber-card-title">
              <Activity size={18} color="var(--primary)" />
              <span>Solicitudes de Soporte IT en Curso</span>
            </div>
            <span className="chip chip-in-progress">{activeRequests.length} EN PROCESO</span>
          </div>

          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>TICKET / CLIENTE</th>
                  <th>CATEGORÍA & FALLA</th>
                  <th>PRIORIDAD</th>
                  <th>TÉCNICO</th>
                  <th>ESTADO</th>
                  <th>ACCIÓN</th>
                </tr>
              </thead>
              <tbody>
                {requests.slice(0, 5).map((req) => (
                  <tr key={req.id}>
                    <td>
                      <div style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}>
                        {req.id}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                        {req.clientName}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        <MapPin size={10} style={{ display: 'inline', marginRight: '3px' }} />
                        {req.district}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600, fontSize: '13px' }}>{req.title}</div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Laptop size={11} /> {req.deviceBrandModel}
                      </div>
                    </td>
                    <td>
                      <span className={`chip chip-${req.priority}`}>
                        {req.priority.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      {req.technicianName ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <img
                            src={req.technicianAvatar || ''}
                            alt=""
                            style={{ width: '20px', height: '20px', borderRadius: '50%', objectFit: 'cover' }}
                          />
                          <span style={{ fontSize: '12px' }}>{req.technicianName}</span>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--warning)', fontSize: '12px', fontStyle: 'italic' }}>
                          Sin asignar
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`chip chip-${req.status.replace(/_/g, '-')}`}>
                        {req.status.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => onSelectRequest(req)}
                      >
                        Gestionar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column: Technicians Status & Low Stock Alerts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Technicians On Duty */}
          <div className="cyber-card" style={{ marginBottom: 0 }}>
            <div className="cyber-card-header">
              <div className="cyber-card-title">
                <UserCheck size={18} color="var(--primary)" />
                <span>Técnicos en Turno</span>
              </div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {technicians.map((tech) => (
                <div
                  key={tech.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '8px 10px',
                    background: 'var(--bg-surface-2)',
                    borderRadius: '4px',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <img
                      src={tech.avatarUrl}
                      alt={tech.fullName}
                      style={{ width: '28px', height: '28px', borderRadius: '50%', border: '1px solid var(--primary)' }}
                    />
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 700 }}>{tech.fullName}</div>
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                        ★ {tech.rating || 4.9} • {tech.completedJobs || 100} Trabajos
                      </div>
                    </div>
                  </div>
                  <span className="chip chip-in-progress" style={{ fontSize: '10px' }}>ONLINE</span>
                </div>
              ))}
            </div>
          </div>

          {/* Low Stock Alerts */}
          <div className="cyber-card" style={{ marginBottom: 0 }}>
            <div className="cyber-card-header">
              <div className="cyber-card-title">
                <AlertTriangle size={18} color="var(--danger)" />
                <span>Repuestos en Nivel Crítico</span>
              </div>
            </div>
            {lowStockProducts.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', fontSize: '12px', textAlign: 'center', padding: '12px' }}>
                Todos los repuestos con stock suficiente.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {lowStockProducts.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      padding: '8px 10px',
                      background: 'rgba(255, 42, 66, 0.08)',
                      border: '1px solid rgba(255, 42, 66, 0.3)',
                      borderRadius: '4px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 600 }}>{p.name}</div>
                      <div style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                        SKU: {p.sku}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '13px', fontWeight: 800, color: 'var(--danger)', fontFamily: 'var(--font-mono)' }}>
                        {p.stock} unid.
                      </div>
                      <div style={{ fontSize: '9px', color: 'var(--text-muted)' }}>Mín: {p.minStockAlert}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
