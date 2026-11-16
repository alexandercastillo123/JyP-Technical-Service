import React from 'react';
import {
  ShoppingBag,
  Clock,
  Truck,
  CheckCircle,
  CreditCard,
  MapPin,
} from 'lucide-react';
import { Order, OrderStatus } from '../../../domain/types';

interface BranchOrdersViewProps {
  orders: Order[];
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
}

export const BranchOrdersView: React.FC<BranchOrdersViewProps> = ({
  orders,
  onUpdateOrderStatus,
}) => {
  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2>Órdenes de Tienda y Hardware (E-Commerce)</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
          Gestión de compras de repuestos realizadas por clientes para recojo en tienda o despacho exprés.
        </p>
      </div>

      <div className="cyber-card">
        <div className="cyber-card-header">
          <div className="cyber-card-title">
            <ShoppingBag size={18} color="var(--primary)" />
            <span>Pedidos Recientes</span>
          </div>
          <span className="chip chip-completed">{orders.length} TOTAL</span>
        </div>

        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>N° ORDEN / CLIENTE</th>
                <th>PRODUCTOS COMPRADOS</th>
                <th>TOTAL</th>
                <th>TIPO ENTREGA</th>
                <th>PAGO</th>
                <th>ESTADO</th>
                <th>GESTIÓN</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((ord) => (
                <tr key={ord.id}>
                  <td>
                    <div style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}>
                      {ord.orderNumber}
                    </div>
                    <div style={{ fontSize: '12px', fontWeight: 600 }}>{ord.clientName}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{ord.clientPhone}</div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      {ord.items.map((it, idx) => (
                        <div key={idx} style={{ fontSize: '12px', color: 'var(--text-primary)' }}>
                          • {it.quantity}x {it.productName} (S/. {it.price.toFixed(2)})
                        </div>
                      ))}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: 'var(--primary)', fontSize: '14px' }}>
                      S/. {ord.total.toFixed(2)}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                      IGV incluido
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}>
                      {ord.deliveryType === 'delivery_express' ? (
                        <>
                          <Truck size={13} color="var(--info)" /> Delivery Exprés
                        </>
                      ) : (
                        <>
                          <ShoppingBag size={13} color="var(--primary)" /> Recojo en Tienda
                        </>
                      )}
                    </div>
                    {ord.deliveryAddress && (
                      <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                        {ord.deliveryAddress}
                      </div>
                    )}
                  </td>
                  <td>
                    <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', textTransform: 'uppercase' }}>
                      {ord.paymentMethod}
                    </span>
                  </td>
                  <td>
                    <span className={`chip chip-${ord.status.replace(/_/g, '-')}`}>
                      {ord.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {ord.status === 'pending' && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => onUpdateOrderStatus(ord.id, 'preparing')}
                        >
                          Preparar
                        </button>
                      )}
                      {ord.status === 'preparing' && (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => onUpdateOrderStatus(ord.id, ord.deliveryType === 'pickup_store' ? 'ready_for_pickup' : 'in_delivery')}
                        >
                          {ord.deliveryType === 'pickup_store' ? 'Listo en Tienda' : 'Despachar'}
                        </button>
                      )}
                      {(ord.status === 'ready_for_pickup' || ord.status === 'in_delivery') && (
                        <button
                          className="btn btn-primary btn-sm"
                          style={{ background: 'var(--success)' }}
                          onClick={() => onUpdateOrderStatus(ord.id, 'delivered')}
                        >
                          Entregado
                        </button>
                      )}
                      {ord.status === 'delivered' && (
                        <span style={{ fontSize: '10px', color: 'var(--success)' }}>✓ Completado</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
