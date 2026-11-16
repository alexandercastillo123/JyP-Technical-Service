import React from 'react';
import { ShoppingBag, Package, Truck, CheckCircle2, CreditCard, Clock, MapPin } from 'lucide-react';
import { Order } from '../../../domain/types';

interface ClientOrdersViewProps {
  orders: Order[];
  currentUserId: string;
}

export const ClientOrdersView: React.FC<ClientOrdersViewProps> = ({ orders, currentUserId }) => {
  const userOrders = orders.filter((o) => o.clientId === currentUserId || !o.clientId);

  const getStatusBadge = (status: Order['status']) => {
    switch (status) {
      case 'delivered':
        return { label: 'Entregado Conforme', color: 'var(--success)', bg: 'rgba(0, 230, 118, 0.12)' };
      case 'in_delivery':
        return { label: 'En Camino con Repartidor', color: 'var(--info)', bg: 'rgba(0, 184, 217, 0.12)' };
      case 'ready_for_pickup':
        return { label: 'Listo para Recojo en Tienda', color: 'var(--accent-primary)', bg: 'rgba(44, 31, 243, 0.12)' };
      case 'preparing':
        return { label: 'Empacando en Sucursal', color: 'var(--warning)', bg: 'rgba(255, 179, 0, 0.12)' };
      case 'cancelled':
        return { label: 'Cancelado', color: 'var(--danger)', bg: 'rgba(255, 42, 66, 0.12)' };
      default:
        return { label: 'Pago Confirmado Culqi', color: 'var(--accent-primary)', bg: 'rgba(44, 31, 243, 0.12)' };
    }
  };

  return (
    <div className="view-container">
      {/* Header */}
      <div className="view-header" style={{ marginBottom: '24px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
          Mis Pedidos en Tienda & Repuestos
        </h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: '4px 0 0' }}>
          Trazabilidad de compras procesadas mediante pasarela Culqi con despacho físico por sucursal.
        </p>
      </div>

      {userOrders.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--bg-card)',
            borderRadius: '16px',
            border: '1px solid var(--border-color)',
            padding: '48px 24px',
            textAlign: 'center',
            color: 'var(--text-muted)',
          }}
        >
          <ShoppingBag size={48} style={{ margin: '0 auto 12px', opacity: 0.5 }} />
          <div style={{ fontWeight: 700, fontSize: '16px', color: 'var(--text-primary)' }}>
            No tienes órdenes de compra registradas
          </div>
          <p style={{ fontSize: '13px', marginTop: '6px' }}>
            Explora la sección Tienda de Componentes para adquirir partes y accesorios de nuestras tiendas físicas.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {userOrders.map((ord) => {
            const statusInfo = getStatusBadge(ord.status);

            return (
              <div
                key={ord.id}
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderRadius: '16px',
                  border: '1px solid var(--border-color)',
                  padding: '20px',
                }}
              >
                {/* Top order info */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderBottom: '1px solid var(--border-color)',
                    paddingBottom: '14px',
                    marginBottom: '14px',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontWeight: 800, color: 'var(--text-primary)', fontSize: '15px' }}>
                        Orden {ord.orderNumber}
                      </span>
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontWeight: 700,
                          backgroundColor: statusInfo.bg,
                          color: statusInfo.color,
                          border: `1px solid ${statusInfo.color}`,
                        }}
                      >
                        {statusInfo.label}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={12} /> {new Date(ord.createdAt).toLocaleDateString()}
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <CreditCard size={12} /> Pasarela Culqi (Pago Verificado)
                      </span>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Total Abonado</div>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--accent-primary)' }}>
                      S/. {ord.total.toFixed(2)}
                    </div>
                  </div>
                </div>

                {/* Products list */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
                  {ord.items.map((item, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '13px',
                        backgroundColor: 'rgba(255,255,255,0.02)',
                        padding: '10px 14px',
                        borderRadius: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Package size={16} color="var(--accent-primary)" />
                        <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{item.productName}</span>
                        <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>× {item.quantity}</span>
                      </div>
                      <span style={{ color: 'var(--text-primary)', fontWeight: 700 }}>
                        S/. {(item.price * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Delivery or Pickup Timeline */}
                <div
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.02)',
                    borderRadius: '12px',
                    padding: '16px',
                    marginBottom: '14px',
                    border: '1px solid var(--border-color)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700 }}>
                      {ord.deliveryType === 'delivery_express' ? (
                        <>
                          <Truck size={16} color="var(--info)" />
                          <span>Envío a Domicilio (Delivery Exprés)</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag size={16} color="var(--accent-primary)" />
                          <span>Retiro en Tienda Física (Mostrador)</span>
                        </>
                      )}
                    </div>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '6px',
                        backgroundColor: ord.deliveryType === 'delivery_express' ? 'rgba(0, 184, 217, 0.12)' : 'rgba(255, 179, 0, 0.12)',
                        color: ord.deliveryType === 'delivery_express' ? 'var(--info)' : 'var(--warning)',
                      }}
                    >
                      {ord.deliveryType === 'delivery_express' ? 'Despacho con Motorizado' : 'Recojo Personal'}
                    </span>
                  </div>

                  {/* Step indicators */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', textAlign: 'center' }}>
                    {[
                      {
                        title: '1. Pagado',
                        desc: 'Culqi OK',
                        isPassed: true,
                      },
                      {
                        title: '2. En Empaque',
                        desc: 'Alistando piezas',
                        isPassed: ord.status === 'preparing' || ord.status === 'ready_for_pickup' || ord.status === 'in_delivery' || ord.status === 'delivered',
                      },
                      {
                        title: ord.deliveryType === 'delivery_express' ? '3. En Camino' : '3. Listo en Tienda',
                        desc: ord.deliveryType === 'delivery_express' ? 'Motorizado en ruta' : 'Disponible en mostrador',
                        isPassed: ord.status === 'ready_for_pickup' || ord.status === 'in_delivery' || ord.status === 'delivered',
                      },
                      {
                        title: ord.deliveryType === 'delivery_express' ? '4. Entregado' : '4. Retirado',
                        desc: ord.deliveryType === 'delivery_express' ? 'En tu puerta' : 'Entregado a cliente',
                        isPassed: ord.status === 'delivered',
                      },
                    ].map((step, sIdx) => (
                      <div
                        key={sIdx}
                        style={{
                          padding: '8px',
                          borderRadius: '8px',
                          backgroundColor: step.isPassed ? 'rgba(44, 31, 243, 0.08)' : 'rgba(255,255,255,0.01)',
                          border: `1px solid ${step.isPassed ? 'var(--accent-primary)' : 'rgba(255,255,255,0.05)'}`,
                        }}
                      >
                        <div style={{ fontSize: '11px', fontWeight: 700, color: step.isPassed ? 'var(--accent-primary)' : 'var(--text-muted)' }}>
                          {step.title}
                        </div>
                        <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                          {step.desc}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Delivery location info */}
                {ord.deliveryAddress && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '12px',
                      color: 'var(--text-secondary)',
                      backgroundColor: 'rgba(255,255,255,0.02)',
                      padding: '8px 12px',
                      borderRadius: '8px',
                    }}
                  >
                    <MapPin size={14} color="var(--accent-primary)" />
                    <span>Dirección de Entrega: {ord.deliveryAddress}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
