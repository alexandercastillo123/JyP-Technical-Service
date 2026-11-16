import React, { useState, useMemo } from 'react';
import {
  Store,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CheckCircle,
  Truck,
  Building,
  ArrowLeft,
  MapPin,
  Phone,
  Clock,
  Star,
  Search,
  Filter,
  ShieldCheck,
  AlertCircle,
  Info,
  ChevronRight,
} from 'lucide-react';
import { Product, CartItem, Order, Branch, ProductCategory, UserEntity } from '../../../domain/types';
import { ProductCard } from '../../components/ProductCard';
import { PLACEHOLDER_IMAGE } from '../../constants';

interface ClientStoreViewProps {
  products: Product[];
  branch: Branch;
  currentUser: UserEntity;
  cart: CartItem[];
  onUpdateCart: (cart: CartItem[]) => void;
  /** Devuelve el número de orden generado por el backend, o null si falla. */
  onCheckoutOrder: (order: Omit<Order, 'id' | 'orderNumber' | 'createdAt'>) => Promise<string | null>;
  onBackToBranches: () => void;
  allBranchCarts?: Record<string, CartItem[]>;
  branches?: Branch[];
  onSelectOtherBranch?: (branchId: string) => void;
  onGoToOrders?: () => void;
}

export const ClientStoreView: React.FC<ClientStoreViewProps> = ({
  products,
  currentUser,
  branch,
  cart,
  onUpdateCart,
  onCheckoutOrder,
  onBackToBranches,
  allBranchCarts = {},
  branches = [],
  onSelectOtherBranch,
  onGoToOrders,
}) => {
  const [deliveryType, setDeliveryType] = useState<'pickup_store' | 'delivery_express'>('delivery_express');
  const [orderCompleted, setOrderCompleted] = useState(false);
  const [lastPlacedOrderNumber, setLastPlacedOrderNumber] = useState('');
  const [checkoutError, setCheckoutError] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Filter products by search and category
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) {
        return false;
      }
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        const matchName = p.name.toLowerCase().includes(query);
        const matchBrand = p.brand?.toLowerCase().includes(query);
        const matchDesc = p.description?.toLowerCase().includes(query);
        const matchSku = p.sku?.toLowerCase().includes(query);
        return matchName || matchBrand || matchDesc || matchSku;
      }
      return true;
    });
  }, [products, selectedCategory, searchQuery]);

  const addToCart = (product: Product) => {
    const existing = cart.find((item) => item.product.id === product.id);
    if (existing) {
      onUpdateCart(
        cart.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        )
      );
    } else {
      onUpdateCart([...cart, { product, quantity: 1 }]);
    }
  };

  const updateQuantity = (productId: string, delta: number) => {
    const updated = cart
      .map((item) => {
        if (item.product.id === productId) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }
        return item;
      })
      .filter(Boolean) as CartItem[];
    onUpdateCart(updated);
  };

  const removeFromCart = (productId: string) => {
    onUpdateCart(cart.filter((item) => item.product.id !== productId));
  };

  const clearCart = () => {
    onUpdateCart([]);
  };

  const subtotal = cart.reduce((acc, it) => acc + it.product.price * it.quantity, 0);
  const deliveryFee =
    deliveryType === 'delivery_express' && cart.length > 0
      ? (branch.paymentConfig?.deliveryBaseFee ?? 0)
      : 0.0;
  const tax = subtotal * 0.18;
  const total = subtotal + tax + deliveryFee;

  const handleCheckout = async () => {
    if (cart.length === 0 || placingOrder) return;
    setCheckoutError('');
    setPlacingOrder(true);
    try {
      const orderNumber = await onCheckoutOrder({
        clientId: currentUser.id,
        clientName: currentUser.fullName,
        clientPhone: currentUser.phone,
        branchId: branch.id,
        branchName: branch.name,
        items: cart.map((it) => ({
          productId: it.product.id,
          productName: it.product.name,
          sku: it.product.sku,
          price: it.product.price,
          quantity: it.quantity,
          imageUrl: it.product.imageUrl,
        })),
        subtotal,
        tax,
        deliveryFee,
        total,
        deliveryType,
        deliveryAddress: currentUser.address || 'Dirección por confirmar con la sucursal',
        status: 'pending',
        paymentMethod: 'yape',
      });
      if (!orderNumber) {
        setCheckoutError('No se pudo registrar la orden. Inténtalo de nuevo o contacta a la sucursal.');
        return;
      }
      onUpdateCart([]);
      setLastPlacedOrderNumber(orderNumber);
      setOrderCompleted(true);
    } finally {
      setPlacingOrder(false);
    }
  };

  // Find other branches that have items in cart
  const otherBranchesWithCarts = useMemo(() => {
    return Object.keys(allBranchCarts)
      .filter((bId) => bId !== branch.id && (allBranchCarts[bId] || []).length > 0)
      .map((bId) => {
        const b = branches.find((item) => item.id === bId);
        const count = (allBranchCarts[bId] || []).reduce((acc, it) => acc + it.quantity, 0);
        return { branchId: bId, name: b?.name || bId, count };
      });
  }, [allBranchCarts, branch.id, branches]);

  const categories = [
    { id: 'all', label: 'Todos los Componentes' },
    { id: 'storage', label: 'Discos SSD & HDD' },
    { id: 'ram', label: 'Memorias RAM' },
    { id: 'thermal_paste', label: 'Refrigeración' },
    { id: 'gpu', label: 'Tarjetas Gráficas' },
    { id: 'power_supply', label: 'Fuentes de Poder' },
    { id: 'networking', label: 'Redes & Conectividad' },
    { id: 'tools', label: 'Herramientas IT' },
  ];

  if (orderCompleted) {
    return (
      <div
        className="cyber-card"
        style={{
          maxWidth: '640px',
          margin: '40px auto',
          textAlign: 'center',
          padding: '40px 32px',
          border: '1.5px solid #00d084',
          boxShadow: '0 8px 32px rgba(0, 208, 132, 0.15)',
        }}
      >
        <div
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            backgroundColor: 'rgba(0, 208, 132, 0.15)',
            border: '2px solid #00d084',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 18px',
          }}
        >
          <CheckCircle size={36} color="#00d084" />
        </div>

        <h2 style={{ fontSize: '22px', fontWeight: 800 }}>¡Pedido Confirmado con Culqi!</h2>
        <div
          style={{
            display: 'inline-block',
            padding: '4px 12px',
            borderRadius: '16px',
            backgroundColor: 'var(--bg-surface-2)',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            color: 'var(--primary)',
            marginTop: '8px',
          }}
        >
          Orden #{lastPlacedOrderNumber}
        </div>

        <p style={{ color: 'var(--text-secondary)', marginTop: '14px', lineHeight: 1.6, fontSize: '13px' }}>
          Tu orden ha sido registrada exitosamente en <strong>{branch.name}</strong> ({branch.district}).
          El personal técnico de esta sucursal está empaquetando tus componentes con precinto de seguridad.
        </p>

        <div
          style={{
            backgroundColor: 'var(--bg-surface-2)',
            border: '1px solid var(--border-color)',
            borderRadius: '8px',
            padding: '14px',
            margin: '20px 0',
            textAlign: 'left',
            fontSize: '12px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Tienda emisora:</span>
            <strong>{branch.name}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Modalidad de entrega:</span>
            <strong>{deliveryType === 'delivery_express' ? 'Delivery Exprés Motorizado' : 'Recojo en Tienda Física'}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Método de pago:</span>
            <span style={{ color: '#00d084', fontWeight: 700 }}>Culqi (Yape / Tarjeta Aprobada)</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '6px', borderTop: '1px solid var(--border-color)' }}>
            <span style={{ fontWeight: 700 }}>Monto total pagado:</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: 'var(--primary)', fontSize: '14px' }}>
              S/. {total.toFixed(2)}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            className="btn btn-primary"
            onClick={() => setOrderCompleted(false)}
          >
            Seguir Comprando en esta Tienda
          </button>
          <button
            className="btn btn-secondary"
            onClick={onBackToBranches}
          >
            Ver Otras Tiendas
          </button>
          {onGoToOrders && (
            <button
              className="btn btn-secondary"
              onClick={onGoToOrders}
            >
              Mis Pedidos Culqi
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* NAVIGATION BAR & BACK BUTTON */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
        <button
          className="btn btn-secondary btn-sm"
          onClick={onBackToBranches}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', padding: '8px 14px' }}
        >
          <ArrowLeft size={16} />
          <span>Volver al Listado de Tiendas Cercanas</span>
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            className="chip"
            style={{
              backgroundColor: branch.isOpen ? 'rgba(0, 208, 132, 0.2)' : 'rgba(235, 87, 87, 0.2)',
              color: branch.isOpen ? '#00d084' : '#eb5757',
              border: `1px solid ${branch.isOpen ? '#00d084' : '#eb5757'}`,
              fontSize: '11px',
              fontWeight: 700,
            }}
          >
            {branch.isOpen ? '● Abierto Ahora' : '● Cerrado'}
          </span>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            Horario: {branch.schedule}
          </span>
        </div>
      </div>

      {/* STORE PROFILE HERO BANNER */}
      <div
        className="cyber-card"
        style={{
          padding: '24px',
          background: 'linear-gradient(135deg, rgba(44, 31, 243, 0.15) 0%, rgba(10, 15, 29, 0.95) 100%)',
          border: '1px solid rgba(44, 31, 243, 0.4)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', gap: '22px', alignItems: 'center', flexWrap: 'wrap' }}>
          <img
            src={branch.imageUrl || PLACEHOLDER_IMAGE}
            alt={branch.name}
            style={{
              width: '120px',
              height: '100px',
              objectFit: 'cover',
              borderRadius: '8px',
              border: '2px solid rgba(44, 31, 243, 0.5)',
            }}
          />

          <div style={{ flex: 1, minWidth: '260px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: '22px', fontWeight: 800, margin: 0 }}>
                {branch.name}
              </h1>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  backgroundColor: 'rgba(0,0,0,0.4)',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  border: '1px solid rgba(255, 215, 0, 0.3)',
                }}
              >
                <Star size={13} color="#f5a623" fill="#f5a623" />
                <span style={{ fontSize: '12px', fontWeight: 800, color: '#fff' }}>
                  {branch.rating.toFixed(1)}
                </span>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  ({branch.reviewsCount} reseñas)
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginTop: '8px', fontSize: '12px', color: 'var(--text-secondary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <MapPin size={13} color="var(--primary)" />
                <span>{branch.address}, {branch.district}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Phone size={13} />
                <span>{branch.phone}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                <Clock size={13} />
                <span>{branch.schedule}</span>
              </div>
            </div>

            <div
              style={{
                marginTop: '12px',
                padding: '8px 12px',
                borderRadius: '6px',
                backgroundColor: 'rgba(44, 31, 243, 0.1)',
                border: '1px solid rgba(44, 31, 243, 0.25)',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                fontSize: '11px',
                color: 'var(--text-primary)',
              }}
            >
              <Info size={14} color="var(--primary)" style={{ flexShrink: 0 }} />
              <span>
                <strong>Carrito personal exclusivo de esta tienda:</strong> Los productos agregados aquí se despacharán o reservarán directamente desde el stock físico de <strong>{branch.name}</strong>.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* OTHER CARTS BANNER NOTIFICATION */}
      {otherBranchesWithCarts.length > 0 && (
        <div
          style={{
            backgroundColor: 'rgba(255, 184, 0, 0.08)',
            border: '1px solid rgba(255, 184, 0, 0.35)',
            borderRadius: '8px',
            padding: '10px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            fontSize: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={16} color="#ffb800" />
            <span>
              Tienes carritos guardados en otras tiendas:{' '}
              {otherBranchesWithCarts.map((item, idx) => (
                <strong key={item.branchId}>
                  {item.name} ({item.count} ítems){idx < otherBranchesWithCarts.length - 1 ? ', ' : ''}
                </strong>
              ))}
            </span>
          </div>

          {onSelectOtherBranch && (
            <div style={{ display: 'flex', gap: '6px' }}>
              {otherBranchesWithCarts.map((item) => (
                <button
                  key={item.branchId}
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '11px', padding: '3px 8px' }}
                  onClick={() => onSelectOtherBranch(item.branchId)}
                >
                  Ir a {item.name.split(' ')[1] || item.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MAIN CONTENT: PRODUCTS GRID + CART PANEL */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '24px', alignItems: 'start' }}>
        {/* LEFT COLUMN: FILTERS & PRODUCTS */}
        <div>
          {/* SEARCH & CATEGORY FILTER */}
          <div className="cyber-card" style={{ padding: '16px', marginBottom: '18px' }}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ position: 'relative', flex: 1, display: 'flex', alignItems: 'center' }}>
                <Search size={16} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  placeholder="Buscar por nombre, modelo, SKU (ej. NV2, Crucial, Arctic)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px 8px 36px',
                    borderRadius: '6px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-surface-2)',
                    color: 'var(--text-primary)',
                    fontSize: '13px',
                  }}
                />
              </div>

              <span style={{ fontSize: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                {filteredProducts.length} productos
              </span>
            </div>

            {/* Category Pills */}
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {categories.map((c) => (
                <button
                  key={c.id}
                  className={`btn btn-sm ${selectedCategory === c.id ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setSelectedCategory(c.id)}
                  style={{ fontSize: '11px', padding: '5px 10px' }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* PRODUCTS GRID */}
          {filteredProducts.length === 0 ? (
            <div className="cyber-card" style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
              <Store size={40} style={{ margin: '0 auto 10px', opacity: 0.4 }} />
              <h4>No se encontraron productos en esta sucursal</h4>
              <p style={{ fontSize: '12px', marginTop: '4px' }}>
                Prueba buscando otro componente o selecciona otra categoría.
              </p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
              {filteredProducts.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  cartItem={cart.find((it) => it.product.id === p.id)}
                  onAdd={addToCart}
                  onUpdateQuantity={updateQuantity}
                />
              ))}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: PER-BRANCH CART PANEL */}
        <div
          className="cyber-card"
          style={{
            position: 'sticky',
            top: '20px',
            padding: '18px',
            border: '1.5px solid rgba(44, 31, 243, 0.4)',
          }}
        >
          {/* CART HEADER */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShoppingCart size={18} color="var(--primary)" />
              <div>
                <h3 style={{ fontSize: '14px', fontWeight: 800, margin: 0 }}>
                  Carrito de Tienda
                </h3>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                  {branch.name}
                </div>
              </div>
            </div>

            <span className="chip chip-normal" style={{ fontSize: '10px' }}>
              {cart.reduce((acc, it) => acc + it.quantity, 0)} ITEMS
            </span>
          </div>

          {cart.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px 10px', color: 'var(--text-muted)', fontSize: '12px' }}>
              <ShoppingCart size={32} style={{ margin: '0 auto 8px', opacity: 0.3 }} />
              <div>Tu carrito en <strong>{branch.name}</strong> está vacío.</div>
              <p style={{ fontSize: '11px', marginTop: '6px', color: 'var(--text-secondary)' }}>
                Agrega repuestos desde el catálogo para solicitar despacho o recojo en esta sucursal.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {/* CLEAR BUTTON */}
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={clearCart}
                  style={{ fontSize: '10px', padding: '2px 8px', color: 'var(--danger)' }}
                >
                  <Trash2 size={11} /> Vaciar Carrito
                </button>
              </div>

              {/* ITEMS LIST */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '260px', overflowY: 'auto' }}>
                {cart.map((it) => (
                  <div
                    key={it.product.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: 'var(--bg-surface-2)',
                      padding: '8px 10px',
                      borderRadius: '6px',
                      border: '1px solid var(--border-color)',
                    }}
                  >
                    <div style={{ flex: 1, paddingRight: '8px' }}>
                      <div style={{ fontSize: '12px', fontWeight: 600, lineHeight: 1.2 }}>
                        {it.product.name}
                      </div>
                      <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--primary)', marginTop: '2px' }}>
                        S/. {(it.product.price * it.quantity).toFixed(2)}
                        <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginLeft: '4px' }}>
                          (S/. {it.product.price.toFixed(2)} c/u)
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '2px 5px' }}
                        onClick={() => updateQuantity(it.product.id, -1)}
                      >
                        <Minus size={10} />
                      </button>
                      <span style={{ fontSize: '12px', fontWeight: 700, fontFamily: 'var(--font-mono)', minWidth: '16px', textAlign: 'center' }}>
                        {it.quantity}
                      </span>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '2px 5px' }}
                        onClick={() => updateQuantity(it.product.id, 1)}
                      >
                        <Plus size={10} />
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '2px 5px', color: 'var(--danger)', marginLeft: '2px' }}
                        onClick={() => removeFromCart(it.product.id)}
                        title="Eliminar"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* DELIVERY TYPE SELECTOR */}
              <div style={{ marginTop: '4px' }}>
                <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginBottom: '5px', textTransform: 'uppercase', fontWeight: 700 }}>
                  Método de Entrega en esta sucursal:
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                  <button
                    className={`btn btn-sm ${deliveryType === 'delivery_express' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setDeliveryType('delivery_express')}
                    style={{ fontSize: '11px', padding: '6px' }}
                  >
                    <Truck size={12} /> Exprés (+S/. 15)
                  </button>
                  <button
                    className={`btn btn-sm ${deliveryType === 'pickup_store' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setDeliveryType('pickup_store')}
                    style={{ fontSize: '11px', padding: '6px' }}
                  >
                    <Building size={12} /> Recojo Gratis
                  </button>
                </div>
              </div>

              {/* CALCULATION SUMMARY */}
              <div
                style={{
                  borderTop: '1px solid var(--border-color)',
                  paddingTop: '10px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  fontSize: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>Subtotal:</span>
                  <span className="mono">S/. {subtotal.toFixed(2)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                  <span>IGV (18%):</span>
                  <span className="mono">S/. {tax.toFixed(2)}</span>
                </div>
                {deliveryFee > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                    <span>Costo Delivery:</span>
                    <span className="mono">S/. {deliveryFee.toFixed(2)}</span>
                  </div>
                )}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '15px',
                    fontWeight: 800,
                    color: 'var(--primary)',
                    marginTop: '6px',
                    borderTop: '1px solid var(--border-color)',
                    paddingTop: '6px',
                  }}
                >
                  <span>TOTAL A PAGAR:</span>
                  <span className="mono">S/. {total.toFixed(2)}</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '10px', color: 'var(--text-muted)' }}>
                <span style={{ color: '#00d084', fontWeight: 700 }}>● Culqi Pago Seguro</span>
                <span>• Visa, Mastercard, Yape, Plin</span>
              </div>

              {checkoutError && (
                <div
                  style={{
                    padding: '10px 12px',
                    marginBottom: '12px',
                    background: 'var(--danger-surface)',
                    border: '1px solid var(--danger)',
                    borderRadius: '6px',
                    color: 'var(--danger)',
                    fontSize: '12px',
                  }}
                >
                  {checkoutError}
                </div>
              )}

              <button
                className="btn btn-primary"
                style={{ width: '100%', padding: '12px', fontSize: '13px', fontWeight: 800 }}
                onClick={handleCheckout}
                disabled={placingOrder}
              >
                {placingOrder
                  ? 'Procesando pago...'
                  : `Pagar con Culqi (S/. ${total.toFixed(2)})`}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
