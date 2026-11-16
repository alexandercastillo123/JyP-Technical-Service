import React from 'react';
import { Minus, Plus } from 'lucide-react';
import { Product, CartItem } from '../../domain/types';

interface ProductCardProps {
  product: Product;
  cartItem?: CartItem;
  onAdd: (product: Product) => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
}

/** Tarjeta de producto del catálogo por sucursal (precio, stock, cantidad). */
export const ProductCard: React.FC<ProductCardProps> = ({
  product: p,
  cartItem,
  onAdd,
  onUpdateQuantity,
}) => {
  return (
    <div
      className="cyber-card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '14px',
        margin: 0,
        position: 'relative',
        border: cartItem ? '1px solid var(--primary)' : '1px solid var(--border-color)',
      }}
    >
      <div>
        <div style={{ position: 'relative' }}>
          <img
            src={p.imageUrl}
            alt={p.name}
            style={{
              width: '100%',
              height: '140px',
              objectFit: 'cover',
              borderRadius: '6px',
              border: '1px solid var(--border-color)',
              marginBottom: '10px',
            }}
          />
          <span
            style={{
              position: 'absolute',
              top: '8px',
              right: '8px',
              backgroundColor: 'rgba(0,0,0,0.75)',
              color: '#fff',
              fontSize: '10px',
              padding: '2px 6px',
              borderRadius: '4px',
              fontFamily: 'var(--font-mono)',
            }}
          >
            Stock: {p.stock}
          </span>
        </div>

        <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--primary)', fontWeight: 700 }}>
          {p.categoryLabel}
        </div>

        <div style={{ fontWeight: 700, fontSize: '13px', marginTop: '2px', lineHeight: 1.3 }}>
          {p.name}
        </div>

        <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '6px', lineHeight: 1.4 }}>
          {p.description}
        </p>

        <div style={{ display: 'flex', gap: '6px', marginTop: '8px', fontSize: '10px', color: 'var(--text-muted)' }}>
          <span>Marca: <strong>{p.brand}</strong></span>
          <span>•</span>
          <span>Garantía: <strong>{p.warrantyMonths}m</strong></span>
        </div>
      </div>

      <div
        style={{
          marginTop: '14px',
          paddingTop: '10px',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            Precio Oficial
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: '16px', color: 'var(--primary)' }}>
            S/. {p.price.toFixed(2)}
          </div>
        </div>

        {cartItem ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <button
              className="btn btn-secondary btn-sm"
              style={{ padding: '3px 6px' }}
              onClick={() => onUpdateQuantity(p.id, -1)}
            >
              <Minus size={11} />
            </button>
            <span style={{ fontSize: '12px', fontWeight: 700, fontFamily: 'var(--font-mono)', padding: '0 4px' }}>
              {cartItem.quantity}
            </span>
            <button
              className="btn btn-secondary btn-sm"
              style={{ padding: '3px 6px' }}
              onClick={() => onUpdateQuantity(p.id, 1)}
            >
              <Plus size={11} />
            </button>
          </div>
        ) : (
          <button
            className="btn btn-primary btn-sm"
            onClick={() => onAdd(p)}
            style={{ fontSize: '11px', padding: '6px 10px' }}
          >
            <Plus size={13} />
            <span>Agregar</span>
          </button>
        )}
      </div>
    </div>
  );
};
