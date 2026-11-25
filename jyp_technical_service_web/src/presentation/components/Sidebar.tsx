import React from 'react';
import {
  LayoutDashboard,
  Radio,
  Calendar,
  Package,
  ShoppingBag,
  Users,
  BarChart3,
  Wrench,
  HelpCircle,
  MessageSquare,
  ShieldCheck,
  ShoppingBag as StoreIcon,
  User,
  LogOut,
  Building,
  Layers,
  ShieldAlert,
  Home,
  BadgeCheck,
} from 'lucide-react';
import { UserRole } from '../../domain/types';

interface SidebarProps {
  currentRole: UserRole;
  currentView: string;
  onSelectView: (view: string) => void;
  onLogout: () => void;
  counts: {
    pendingRequests: number;
    activeAppointments: number;
    lowStock: number;
    pendingOrders: number;
    unreadMessages: number;
  };
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentRole,
  currentView,
  onSelectView,
  onLogout,
  counts,
}) => {
  return (
    <aside className="sidebar">
      {/* Brand Header with real logo */}
      <div className="sidebar-header">
        <img
          src="/assets/jp_logo.png"
          alt="J&P Periféricos"
          style={{ height: '36px', objectFit: 'contain' }}
        />
        <div className="brand-info">
          <h1>J&P Periféricos</h1>
          <span>Operations Console</span>
        </div>
      </div>

      {/* Nav sections based on role */}
      <div className="sidebar-nav">
        {/* SUCURSAL / BRANCH NAVIGATION */}
        {currentRole === 'branch' && (
          <>
            <div className="nav-section-title">Operaciones de Sucursal</div>
            <div
              className={`nav-item ${currentView === 'branch-dashboard' ? 'active' : ''}`}
              onClick={() => onSelectView('branch-dashboard')}
            >
              <LayoutDashboard size={18} />
              <span>Dashboard Sucursal</span>
            </div>
            <div
              className={`nav-item ${currentView === 'live-dispatch' ? 'active' : ''}`}
              onClick={() => onSelectView('live-dispatch')}
            >
              <Radio size={18} />
              <span>Despacho en Vivo</span>
              {counts.pendingRequests > 0 && (
                <span className="count-badge">{counts.pendingRequests}</span>
              )}
            </div>
            <div
              className={`nav-item ${currentView === 'branch-marketplace' ? 'active' : ''}`}
              onClick={() => onSelectView('branch-marketplace')}
            >
              <Wrench size={18} />
              <span>Mercado de Solicitudes</span>
            </div>
            <div
              className={`nav-item ${currentView === 'branch-schedule' ? 'active' : ''}`}
              onClick={() => onSelectView('branch-schedule')}
            >
              <Calendar size={18} />
              <span>Agenda y Citas</span>
              {counts.activeAppointments > 0 && (
                <span className="count-badge">{counts.activeAppointments}</span>
              )}
            </div>
            <div
              className={`nav-item ${currentView === 'branch-team' ? 'active' : ''}`}
              onClick={() => onSelectView('branch-team')}
            >
              <Users size={18} />
              <span>Mi Equipo</span>
            </div>
            <div
              className={`nav-item ${currentView === 'inventory' ? 'active' : ''}`}
              onClick={() => onSelectView('inventory')}
            >
              <Package size={18} />
              <span>Catálogo & Stock</span>
              {counts.lowStock > 0 && (
                <span className="count-badge" style={{ color: 'var(--danger)', borderColor: 'var(--danger)' }}>
                  {counts.lowStock}
                </span>
              )}
            </div>
            <div
              className={`nav-item ${currentView === 'branch-orders' ? 'active' : ''}`}
              onClick={() => onSelectView('branch-orders')}
            >
              <ShoppingBag size={18} />
              <span>Órdenes de Tienda</span>
              {counts.pendingOrders > 0 && (
                <span className="count-badge">{counts.pendingOrders}</span>
              )}
            </div>
          </>
        )}

        {/* ADMIN CENTRAL NAVIGATION */}
        {currentRole === 'admin' && (
          <>
            <div className="nav-section-title">Dirección Central</div>
            <div
              className={`nav-item ${currentView === 'admin-overview' ? 'active' : ''}`}
              onClick={() => onSelectView('admin-overview')}
            >
              <BarChart3 size={18} />
              <span>Métricas de Red Lima</span>
            </div>
            <div
              className={`nav-item ${currentView === 'admin-technicians' ? 'active' : ''}`}
              onClick={() => onSelectView('admin-technicians')}
            >
              <Users size={18} />
              <span>Acreditación Técnicos</span>
            </div>
            <div
              className={`nav-item ${currentView === 'admin-branches' ? 'active' : ''}`}
              onClick={() => onSelectView('admin-branches')}
            >
              <Building size={18} />
              <span>Sucursales & Tiendas</span>
            </div>
            <div
              className={`nav-item ${currentView === 'admin-categories' ? 'active' : ''}`}
              onClick={() => onSelectView('admin-categories')}
            >
              <Layers size={18} />
              <span>Catálogo & Tarifas</span>
            </div>
            <div
              className={`nav-item ${currentView === 'admin-incidents' ? 'active' : ''}`}
              onClick={() => onSelectView('admin-incidents')}
            >
              <ShieldAlert size={18} />
              <span>Seguridad & Incidencias</span>
            </div>
          </>
        )}

        {/* TECHNICIAN NAVIGATION */}
        {currentRole === 'technician' && (
          <>
            <div className="nav-section-title">Terminal del Técnico</div>
            <div
              className={`nav-item ${currentView === 'tech-home' ? 'active' : ''}`}
              onClick={() => onSelectView('tech-home')}
            >
              <LayoutDashboard size={18} />
              <span>Inicio & Métricas</span>
            </div>
            <div
              className={`nav-item ${currentView === 'tech-profile' ? 'active' : ''}`}
              onClick={() => onSelectView('tech-profile')}
            >
              <BadgeCheck size={18} />
              <span>Mi Perfil Profesional</span>
            </div>
            <div
              className={`nav-item ${currentView === 'tech-marketplace' ? 'active' : ''}`}
              onClick={() => onSelectView('tech-marketplace')}
            >
              <Radio size={18} />
              <span>Mercado de Solicitudes</span>
              {counts.pendingRequests > 0 && (
                <span className="count-badge">{counts.pendingRequests}</span>
              )}
            </div>
            <div
              className={`nav-item ${currentView === 'tech-portal' ? 'active' : ''}`}
              onClick={() => onSelectView('tech-portal')}
            >
              <Wrench size={18} />
              <span>Trabajo Activo & Billetera</span>
            </div>
          </>
        )}

        {/* CLIENT NAVIGATION */}
        {currentRole === 'client' && (
          <>
            <div className="nav-section-title">Portal de Cliente</div>
            <div
              className={`nav-item ${currentView === 'client-home' ? 'active' : ''}`}
              onClick={() => onSelectView('client-home')}
            >
              <Home size={18} />
              <span>Inicio / Resumen</span>
            </div>
            <div
              className={`nav-item ${currentView === 'client-request' ? 'active' : ''}`}
              onClick={() => onSelectView('client-request')}
            >
              <HelpCircle size={18} />
              <span>Solicitar Soporte IT</span>
            </div>
            <div
              className={`nav-item ${currentView === 'client-branches' || currentView === 'client-store' ? 'active' : ''}`}
              onClick={() => onSelectView('client-branches')}
            >
              <StoreIcon size={18} />
              <span>Tiendas y Productos</span>
            </div>
            <div
              className={`nav-item ${currentView === 'client-tracking' ? 'active' : ''}`}
              onClick={() => onSelectView('client-tracking')}
            >
              <ShieldCheck size={18} />
              <span>Mis Solicitudes y Propuestas</span>
            </div>
            <div
              className={`nav-item ${currentView === 'client-orders' ? 'active' : ''}`}
              onClick={() => onSelectView('client-orders')}
            >
              <ShoppingBag size={18} />
              <span>Mis Pedidos</span>
              {counts.pendingOrders > 0 && (
                <span className="count-badge">{counts.pendingOrders}</span>
              )}
            </div>
          </>
        )}

        {/* COMMUNICATIONS & ACCOUNT */}
        <div className="nav-section-title">Comunicación y Cuenta</div>
        <div
          className={`nav-item ${currentView === 'chat-center' ? 'active' : ''}`}
          onClick={() => onSelectView('chat-center')}
        >
          <MessageSquare size={18} />
          <span>Centro de Chat</span>
          {counts.unreadMessages > 0 && (
            <span className="count-badge">{counts.unreadMessages}</span>
          )}
        </div>

        <div
          className={`nav-item ${currentView === 'profile' ? 'active' : ''}`}
          onClick={() => onSelectView('profile')}
        >
          <User size={18} />
          <span>Mi Perfil de Usuario</span>
        </div>
      </div>

      {/* Logout button at bottom */}
      <div style={{ padding: '14px', borderTop: '1px solid var(--border)' }}>
        <button
          className="btn btn-secondary"
          style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--text-muted)' }}
          onClick={onLogout}
        >
          <LogOut size={16} />
          <span>Cerrar Sesión</span>
        </button>
      </div>
    </aside>
  );
};
