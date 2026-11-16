import React, { useState, useMemo } from 'react';
import {
  Store,
  MapPin,
  Clock,
  Star,
  Search,
  ShoppingCart,
  ChevronRight,
  ShieldCheck,
  Phone,
  Navigation,
  Wrench,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
} from 'lucide-react';
import { Branch, Product, CartItem } from '../../../domain/types';
import { PLACEHOLDER_IMAGE } from '../../constants';

interface ClientBranchListViewProps {
  branches: Branch[];
  products: Product[];
  branchCarts: Record<string, CartItem[]>;
  selectedBranchId: string;
  onSelectBranch: (branchId: string) => void;
  onGoHome: () => void;
}

export const ClientBranchListView: React.FC<ClientBranchListViewProps> = ({
  branches,
  products,
  branchCarts,
  onSelectBranch,
  onGoHome,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [onlyOpen, setOnlyOpen] = useState(false);

  // Client approximate position reference (Miraflores, Lima)
  const clientCoords = { lat: -12.1228, lng: -77.0305 };

  // Calculate distance in kilometers using Haversine formula
  const calculateDistance = (lat: number, lng: number): number => {
    const R = 6371; // Earth radius in km
    const dLat = ((lat - clientCoords.lat) * Math.PI) / 180;
    const dLng = ((lng - clientCoords.lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((clientCoords.lat * Math.PI) / 180) *
        Math.cos((lat * Math.PI) / 180) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return parseFloat((R * c).toFixed(1));
  };

  // Get distinct districts
  const districts = useMemo(() => {
    const set = new Set<string>();
    branches.forEach((b) => {
      if (b.district) set.add(b.district);
    });
    return Array.from(set);
  }, [branches]);

  // Enrich branches with distance and sort by closest first
  const sortedBranches = useMemo(() => {
    return branches
      .map((b) => ({
        ...b,
        distanceKm: calculateDistance(b.latitude, b.longitude),
        stockCount: products.filter((p) => p.branchId === b.id).length,
        cartItems: branchCarts[b.id] || [],
        cartTotal: (branchCarts[b.id] || []).reduce(
          (acc, item) => acc + item.product.price * item.quantity,
          0
        ),
      }))
      .filter((b) => {
        if (onlyOpen && !b.isOpen) return false;
        if (selectedDistrict !== 'all' && b.district !== selectedDistrict) return false;
        if (searchTerm.trim() !== '') {
          const query = searchTerm.toLowerCase();
          const matchName = b.name.toLowerCase().includes(query);
          const matchDist = b.district.toLowerCase().includes(query);
          const matchAddr = b.address.toLowerCase().includes(query);
          return matchName || matchDist || matchAddr;
        }
        return true;
      })
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [branches, products, branchCarts, onlyOpen, selectedDistrict, searchTerm]);

  // Count active carts across all branches
  const activeCartsCount = Object.keys(branchCarts).filter(
    (k) => (branchCarts[k] || []).length > 0
  ).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* TOP HEADER */}
      <div
        className="cyber-card"
        style={{
          background: 'linear-gradient(135deg, rgba(44, 31, 243, 0.12) 0%, rgba(10, 15, 29, 0.9) 100%)',
          border: '1px solid rgba(44, 31, 243, 0.35)',
          padding: '24px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <button
                className="btn btn-secondary btn-sm"
                onClick={onGoHome}
                style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px' }}
              >
                <ArrowLeft size={14} />
                <span>Inicio</span>
              </button>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 10px',
                  borderRadius: '16px',
                  backgroundColor: 'rgba(0, 208, 132, 0.15)',
                  border: '1px solid #00d084',
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#00d084',
                }}
              >
                <Navigation size={12} />
                <span>RED DE TIENDAS Y CENTROS DE DESPACHO EN LIMA</span>
              </div>
            </div>

            <h1 style={{ fontSize: '24px', fontWeight: 800, margin: 0, color: 'var(--text-primary)' }}>
              Tiendas Oficiales y Catálogo de Repuestos IT
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '6px', maxWidth: '750px', lineHeight: 1.5 }}>
              Selecciona tu tienda más cercana para ver su catálogo exclusivo de componentes en stock físico (SSD, memorias, pastas, placas).
              Cada tienda gestiona su <strong>carrito personal e independiente</strong> para asegurar despachos rápidos y recojo garantizado.
            </p>
          </div>

          {activeCartsCount > 0 && (
            <div
              style={{
                backgroundColor: 'rgba(0, 208, 132, 0.1)',
                border: '1px solid #00d084',
                borderRadius: '8px',
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <ShoppingCart size={22} color="#00d084" />
              <div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#00d084' }}>
                  {activeCartsCount} {activeCartsCount === 1 ? 'Carrito activo' : 'Carritos activos'}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                  En diferentes sucursales
                </div>
              </div>
            </div>
          )}
        </div>

        {/* SEARCH AND FILTER BAR */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
            marginTop: '20px',
            alignItems: 'center',
          }}
        >
          {/* Search Box */}
          <div
            style={{
              flex: '1 1 280px',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
            }}
          >
            <Search
              size={16}
              style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              placeholder="Buscar tienda por nombre, avenida o distrito..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px 9px 36px',
                borderRadius: '6px',
                border: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-surface-2)',
                color: 'var(--text-primary)',
                fontSize: '13px',
              }}
            />
          </div>

          {/* District Pills */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              className={`btn btn-sm ${selectedDistrict === 'all' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setSelectedDistrict('all')}
              style={{ fontSize: '11px', padding: '6px 12px' }}
            >
              Todos ({branches.length})
            </button>
            {districts.map((d) => (
              <button
                key={d}
                className={`btn btn-sm ${selectedDistrict === d ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSelectedDistrict(d)}
                style={{ fontSize: '11px', padding: '6px 12px' }}
              >
                {d}
              </button>
            ))}
          </div>

          {/* Open Only Toggle */}
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              fontSize: '12px',
              color: 'var(--text-secondary)',
              marginLeft: 'auto',
            }}
          >
            <input
              type="checkbox"
              checked={onlyOpen}
              onChange={(e) => setOnlyOpen(e.target.checked)}
              style={{ accentColor: 'var(--accent-primary)' }}
            />
            <span>Solo abiertas ahora</span>
          </label>
        </div>
      </div>

      {/* BRANCHES LIST / GRID */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 800, margin: 0 }}>
              Tiendas Cercanas Disponibles ({sortedBranches.length})
            </h2>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              • Ordenadas por cercanía a tu dirección en Miraflores
            </span>
          </div>
        </div>

        {sortedBranches.length === 0 ? (
          <div
            className="cyber-card"
            style={{ textAlign: 'center', padding: '50px 20px', color: 'var(--text-muted)' }}
          >
            <Store size={44} style={{ margin: '0 auto 12px', opacity: 0.4 }} />
            <h3>No se encontraron tiendas</h3>
            <p style={{ fontSize: '13px', marginTop: '6px' }}>
              Intenta cambiar los filtros de búsqueda o distrito.
            </p>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
              gap: '20px',
            }}
          >
            {sortedBranches.map((b, index) => {
              const isClosest = index === 0 && !searchTerm && selectedDistrict === 'all';
              const hasCartItems = b.cartItems.length > 0;

              return (
                <div
                  key={b.id}
                  className="cyber-card"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    padding: 0,
                    overflow: 'hidden',
                    border: hasCartItems
                      ? '1.5px solid #00d084'
                      : isClosest
                      ? '1.5px solid var(--accent-primary)'
                      : '1px solid var(--border-color)',
                    boxShadow: hasCartItems
                      ? '0 4px 20px rgba(0, 208, 132, 0.12)'
                      : isClosest
                      ? '0 4px 20px rgba(44, 31, 243, 0.15)'
                      : 'none',
                    transition: 'all 0.25s ease',
                  }}
                >
                  {/* STORE FACADE IMAGE & OVERLAYS */}
                  <div style={{ position: 'relative', height: '160px', width: '100%', overflow: 'hidden' }}>
                    <img
                      src={b.imageUrl || PLACEHOLDER_IMAGE}
                      alt={b.name}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        filter: 'brightness(0.85)',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        inset: 0,
                        background:
                          'linear-gradient(to top, rgba(10, 15, 29, 0.95) 0%, rgba(10, 15, 29, 0.2) 60%, rgba(10, 15, 29, 0.6) 100%)',
                      }}
                    />

                    {/* TOP BADGES */}
                    <div
                      style={{
                        position: 'absolute',
                        top: '12px',
                        left: '12px',
                        right: '12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ display: 'flex', gap: '6px' }}>
                        {isClosest && (
                          <span
                            style={{
                              backgroundColor: 'var(--accent-primary)',
                              color: '#fff',
                              padding: '3px 8px',
                              borderRadius: '4px',
                              fontSize: '10px',
                              fontWeight: 800,
                              textTransform: 'uppercase',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                            }}
                          >
                            <Sparkles size={11} />
                            MÁS CERCANA ({b.distanceKm} KM)
                          </span>
                        )}
                        {!isClosest && (
                          <span
                            style={{
                              backgroundColor: 'rgba(0,0,0,0.65)',
                              color: 'var(--text-primary)',
                              padding: '3px 8px',
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontWeight: 700,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              backdropFilter: 'blur(4px)',
                            }}
                          >
                            <Navigation size={11} />
                            {b.distanceKm} km
                          </span>
                        )}
                        <span
                          style={{
                            backgroundColor: 'rgba(0,0,0,0.65)',
                            color: 'var(--accent-primary)',
                            padding: '3px 8px',
                            borderRadius: '4px',
                            fontSize: '10px',
                            fontWeight: 700,
                            border: '1px solid rgba(44, 31, 243, 0.4)',
                            backdropFilter: 'blur(4px)',
                          }}
                        >
                          {b.type === 'external' ? 'Afiliada Oficial' : 'Sucursal J&P'}
                        </span>
                      </div>

                      <span
                        className="chip"
                        style={{
                          backgroundColor: b.isOpen ? 'rgba(0, 208, 132, 0.25)' : 'rgba(235, 87, 87, 0.25)',
                          color: b.isOpen ? '#00d084' : '#eb5757',
                          border: `1px solid ${b.isOpen ? '#00d084' : '#eb5757'}`,
                          fontSize: '10px',
                          fontWeight: 700,
                        }}
                      >
                        {b.isOpen ? '● Abierto' : '● Cerrado'}
                      </span>
                    </div>

                    {/* BOTTOM OVERLAY INFO: NAME & RATING */}
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '10px',
                        left: '14px',
                        right: '14px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-end',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '16px', fontWeight: 800, color: '#fff', lineHeight: 1.2 }}>
                          {b.name}
                        </div>
                        <div
                          style={{
                            fontSize: '12px',
                            color: 'rgba(255, 255, 255, 0.8)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px',
                            marginTop: '2px',
                          }}
                        >
                          <MapPin size={12} color="var(--accent-primary)" />
                          <span>{b.district}</span>
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          backgroundColor: 'rgba(0,0,0,0.6)',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          border: '1px solid rgba(255, 215, 0, 0.3)',
                        }}
                      >
                        <Star size={12} color="#f5a623" fill="#f5a623" />
                        <span style={{ fontSize: '11px', fontWeight: 800, color: '#fff' }}>
                          {b.rating.toFixed(1)}
                        </span>
                        <span style={{ fontSize: '10px', color: 'rgba(255, 255, 255, 0.6)' }}>
                          ({b.reviewsCount})
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* STORE DETAILS BODY */}
                  <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div
                      style={{
                        fontSize: '12px',
                        color: 'var(--text-secondary)',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '6px',
                      }}
                    >
                      <MapPin size={14} style={{ color: 'var(--text-muted)', flexShrink: 0, marginTop: '2px' }} />
                      <span>{b.address}</span>
                    </div>

                    <div
                      style={{
                        fontSize: '11px',
                        color: 'var(--text-muted)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Clock size={12} />
                        <span>{b.schedule}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Phone size={12} />
                        <span>{b.phone}</span>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        backgroundColor: 'var(--bg-surface-2)',
                        padding: '8px 10px',
                        borderRadius: '6px',
                        fontSize: '11px',
                      }}
                    >
                      <span style={{ color: 'var(--text-secondary)' }}>
                        📦 <strong>{b.stockCount}</strong> componentes en stock
                      </span>
                      <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
                        🛵 {b.activeTechniciansCount} técnicos en zona
                      </span>
                    </div>

                    {/* CART STATUS PER THIS BRANCH */}
                    {hasCartItems ? (
                      <div
                        style={{
                          backgroundColor: 'rgba(0, 208, 132, 0.1)',
                          border: '1px solid rgba(0, 208, 132, 0.35)',
                          borderRadius: '6px',
                          padding: '8px 10px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <ShoppingCart size={15} color="#00d084" />
                          <div>
                            <div style={{ fontSize: '11px', fontWeight: 700, color: '#00d084' }}>
                              Carrito Activo en esta Tienda
                            </div>
                            <div style={{ fontSize: '10px', color: 'var(--text-secondary)' }}>
                              {b.cartItems.reduce((acc, it) => acc + it.quantity, 0)} ítem(s) guardado(s)
                            </div>
                          </div>
                        </div>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 800, color: '#00d084' }}>
                          S/. {b.cartTotal.toFixed(2)}
                        </span>
                      </div>
                    ) : (
                      <div
                        style={{
                          fontSize: '10px',
                          color: 'var(--text-muted)',
                          padding: '2px 4px',
                        }}
                      >
                        🛒 Carrito vacío para esta sucursal
                      </div>
                    )}

                    {/* ENTER STORE BUTTON */}
                    <button
                      className={hasCartItems ? 'btn btn-primary' : 'btn btn-secondary'}
                      style={{
                        width: '100%',
                        marginTop: '4px',
                        padding: '10px 14px',
                        fontSize: '12px',
                        fontWeight: 700,
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                      onClick={() => onSelectBranch(b.id)}
                    >
                      <Store size={15} />
                      <span>{hasCartItems ? 'Continuar Compra en esta Tienda' : 'Entrar a la Tienda & Ver Catálogo'}</span>
                      <ChevronRight size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
