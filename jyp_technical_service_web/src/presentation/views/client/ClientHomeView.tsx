import React from 'react';
import {
  Wrench,
  Store,
  Clock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  ArrowRight,
  Sparkles,
  Laptop,
  CheckCircle2,
  AlertCircle,
  Cpu,
  Wifi,
  HardDrive,
  Camera,
  Layers,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { Branch, ServiceRequest, Order, UserEntity } from '../../../domain/types';

interface ClientHomeViewProps {
  currentUser: UserEntity;
  activeRequests: ServiceRequest[];
  branches: Branch[];
  recentOrders: Order[];
  onNavigate: (view: string) => void;
  onSelectBranch?: (branchId: string) => void;
}

export const ClientHomeView: React.FC<ClientHomeViewProps> = ({
  currentUser,
  activeRequests,
  branches,
  recentOrders,
  onNavigate,
  onSelectBranch,
}) => {
  const myActiveRequest = activeRequests.find(
    (r) =>
      r.clientId === currentUser.id &&
      r.status !== 'completed' &&
      r.status !== 'cancelled'
  );

  const myActiveOrder = recentOrders.find(
    (o) =>
      (o.clientId === currentUser.id || !o.clientId) &&
      o.status !== 'delivered' &&
      o.status !== 'cancelled'
  );

  const categories = [
    { id: 'cat_hw', name: 'Hardware & Ensamblaje', icon: Cpu, desc: 'Reparación de placas, GPUs, fuentes y cambio de pasta térmica', price: 'Desde S/. 45' },
    { id: 'cat_net', name: 'Redes & Conectividad', icon: Wifi, desc: 'Cableado estructurado, fibra, routers Mikrotik y switches', price: 'Desde S/. 60' },
    { id: 'cat_sw', name: 'Software & SO', icon: Laptop, desc: 'Instalación Windows/Linux, optimización, antivirus y licencias', price: 'Desde S/. 35' },
    { id: 'cat_cctv', name: 'Cámaras & Seguridad', icon: Camera, desc: 'Instalación CCTV IP, DVRs Hikvision y control de acceso', price: 'Desde S/. 80' },
    { id: 'cat_data', name: 'Recuperación de Datos', icon: HardDrive, desc: 'Extracción de discos HDD/SSD dañados y backup en la nube', price: 'Desde S/. 90' },
    { id: 'cat_maint', name: 'Mantenimiento Preventivo', icon: Layers, desc: 'Limpieza ultrasónica, soplado y lubricación de ventiladores', price: 'Desde S/. 40' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* HERO BANNER & GREETING */}
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(44, 31, 243, 0.25) 0%, rgba(14, 165, 233, 0.15) 100%)',
          border: '1px solid rgba(44, 31, 243, 0.35)',
          borderRadius: '20px',
          padding: '28px 32px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ maxWidth: '650px', zIndex: 1, position: 'relative' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 12px',
              borderRadius: '20px',
              backgroundColor: 'rgba(44, 31, 243, 0.2)',
              border: '1px solid var(--accent-primary)',
              fontSize: '11px',
              fontWeight: 700,
              color: 'var(--accent-primary)',
              marginBottom: '12px',
            }}
          >
            <Sparkles size={13} />
            <span>PLATAFORMA INTELIGENTE DE SOPORTE IT</span>
          </div>

          <h1 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-primary)', margin: 0, lineHeight: 1.25 }}>
            Hola, {currentUser.fullName.split(' ')[0]} 👋 ¿Qué soporte tecnológico necesitas hoy?
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '10px', lineHeight: 1.6 }}>
            Cotiza servicios informáticos con el algoritmo inDrive, negocia propuestas justas con técnicos certificados o compra repuestos originales en nuestras tiendas oficiales.
          </p>

          <div style={{ display: 'flex', gap: '12px', marginTop: '20px', flexWrap: 'wrap' }}>
            <button
              className="btn btn-primary"
              style={{ padding: '10px 20px', fontSize: '13px' }}
              onClick={() => onNavigate('client-request')}
            >
              <Wrench size={16} />
              <span>Solicitar Servicio</span>
            </button>
            <button
              className="btn btn-secondary"
              style={{ padding: '10px 20px', fontSize: '13px' }}
              onClick={() => onNavigate('client-branches')}
            >
              <Store size={16} />
              <span>Comprar en Tienda & Repuestos</span>
            </button>
          </div>
        </div>
      </div>

      {/* ACTIVE STATUS ALERTS (Si tiene un servicio o compra en curso) */}
      {(myActiveRequest || myActiveOrder) && (
        <div style={{ display: 'grid', gridTemplateColumns: myActiveRequest && myActiveOrder ? '1fr 1fr' : '1fr', gap: '16px' }}>
          {myActiveRequest && (
            <div
              className="cyber-card"
              style={{
                border: '1.5px solid var(--accent-primary)',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
              onClick={() => onNavigate('client-tracking')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '10px',
                    background: 'rgba(44, 31, 243, 0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--accent-primary)',
                  }}
                >
                  <Wrench size={22} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent-primary)', textTransform: 'uppercase' }}>
                      Servicio en Curso • #{myActiveRequest.id}
                    </span>
                    <span className="chip chip-normal" style={{ fontSize: '10px' }}>
                      {myActiveRequest.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                    {myActiveRequest.title}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    {myActiveRequest.technicianName
                      ? `Técnico: ${myActiveRequest.technicianName}`
                      : 'Recibiendo propuestas de técnicos...'}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--accent-primary)', fontSize: '12px', fontWeight: 700 }}>
                <span>Ver Seguimiento</span>
                <ChevronRight size={16} />
              </div>
            </div>
          )}

          {myActiveOrder && (
            <div
              className="cyber-card"
              style={{
                border: '1.5px solid var(--info)',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
              onClick={() => onNavigate('client-orders')}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div
                  style={{
                    width: '42px',
                    height: '42px',
                    borderRadius: '10px',
                    background: 'rgba(0, 184, 217, 0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--info)',
                  }}
                >
                  <ShoppingBag size={22} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--info)', textTransform: 'uppercase' }}>
                      Pedido • {myActiveOrder.orderNumber}
                    </span>
                    <span className="chip chip-normal" style={{ fontSize: '10px', background: 'rgba(0,184,217,0.2)', color: 'var(--info)' }}>
                      {myActiveOrder.deliveryType === 'delivery_express' ? 'Delivery Exprés' : 'Recojo en Mostrador'}
                    </span>
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '2px' }}>
                    Total: S/. {myActiveOrder.total.toFixed(2)} ({myActiveOrder.items.length} productos)
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    Estado actual: {myActiveOrder.status.replace(/_/g, ' ')}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--info)', fontSize: '12px', fontWeight: 700 }}>
                <span>Ver Pedido</span>
                <ChevronRight size={16} />
              </div>
            </div>
          )}
        </div>
      )}

      {/* QUICK ACCESS ACTIONS */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <h3 style={{ fontSize: '17px', fontWeight: 800 }}>Accesos Rápidos</h3>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '14px' }}>
          {[
            {
              title: 'Nueva Solicitud IT',
              desc: 'Publica tu falla y recibe contraofertas',
              icon: Wrench,
              color: 'var(--accent-primary)',
              action: () => onNavigate('client-request'),
            },
            {
              title: 'Tienda de Repuestos',
              desc: 'Compra hardware oficial',
              icon: Store,
              color: 'var(--warning)',
              action: () => onNavigate('client-branches'),
            },
            {
              title: 'Mis Solicitudes',
              desc: 'Ve las propuestas de técnicos postulantes y acepta la mejor oferta',
              icon: ShieldCheck,
              color: 'var(--success)',
              action: () => onNavigate('client-tracking'),
            },
            {
              title: 'Mis Pedidos',
              desc: 'Historial y boletas electrónicas de compras',
              icon: ShoppingBag,
              color: 'var(--info)',
              action: () => onNavigate('client-orders'),
            },
          ].map((card, idx) => {
            const Icon = card.icon;
            return (
              <div
                key={idx}
                className="cyber-card"
                style={{
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  transition: 'all 0.2s ease',
                }}
                onClick={card.action}
              >
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: card.color,
                  }}
                >
                  <Icon size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {card.title}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', lineHeight: 1.4 }}>
                    {card.desc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* IT SERVICES CATEGORIES */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div>
            <h3 style={{ fontSize: '17px', fontWeight: 800 }}>Especialidades de Soporte Técnico IT</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '2px' }}>
              Tarifas base calculadas mediante algoritmo de mercado y reputación técnica.
            </p>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => onNavigate('client-request')}
          >
            <span>Cotizar Especialidad</span>
            <ArrowRight size={13} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <div
                key={cat.id}
                className="cyber-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                  <div
                    style={{
                      padding: '10px',
                      borderRadius: '10px',
                      background: 'rgba(44, 31, 243, 0.1)',
                      color: 'var(--accent-primary)',
                      border: '1px solid rgba(44, 31, 243, 0.25)',
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--text-primary)' }}>
                      {cat.name}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', lineHeight: 1.4 }}>
                      {cat.desc}
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: '10px',
                    borderTop: '1px solid var(--border-color)',
                  }}
                >
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>
                    {cat.price}
                  </span>
                  <button
                    className="btn btn-secondary btn-sm"
                    style={{ fontSize: '11px', padding: '4px 10px' }}
                    onClick={() => onNavigate('client-request')}
                  >
                    Solicitar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* SUCURSALES J&P OFICIALES */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div>
            <h3 style={{ fontSize: '17px', fontWeight: 800 }}>Sucursales y Tiendas Físicas J&P</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '12px', marginTop: '2px' }}>
              Puntos oficiales de despacho, recojo de compras y base de técnicos motorizados.
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px' }}>
          {branches.map((b) => (
            <div key={b.id} className="cyber-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Store size={18} color="var(--accent-primary)" />
                  <span style={{ fontWeight: 700, fontSize: '14px' }}>{b.name}</span>
                </div>
                <span className="chip chip-normal" style={{ fontSize: '10px' }}>
                  {b.isOpen ? 'Abierto' : 'Cerrado'}
                </span>
              </div>

              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MapPin size={13} color="var(--accent-primary)" />
                <span>{b.address}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: 'var(--text-muted)' }}>
                <span>Horario: {b.schedule}</span>
                <span>{b.activeTechniciansCount} técnicos activos</span>
              </div>

              <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                <button
                  className="btn btn-secondary btn-sm"
                  style={{ flex: 1, fontSize: '11px' }}
                  onClick={() => {
                    if (onSelectBranch) {
                      onSelectBranch(b.id);
                    } else {
                      onNavigate('client-branches');
                    }
                  }}
                >
                  <ShoppingBag size={12} /> Ver Catálogo
                </button>
                <button
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1, fontSize: '11px' }}
                  onClick={() => onNavigate('client-request')}
                >
                  <Wrench size={12} /> Solicitar Aquí
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
