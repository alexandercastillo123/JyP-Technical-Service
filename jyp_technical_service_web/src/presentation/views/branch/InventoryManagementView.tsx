import React, { useState } from 'react';
import {
  Package,
  Plus,
  Search,
  Filter,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  Tag,
  Trash2,
} from 'lucide-react';
import { Product, ProductCategory } from '../../../domain/types';

interface InventoryManagementViewProps {
  products: Product[];
  onUpdateStock: (productId: string, newStock: number) => void;
  onDeleteProduct: (productId: string) => void;
  onOpenNewProductModal: () => void;
}

export const InventoryManagementView: React.FC<InventoryManagementViewProps> = ({
  products,
  onUpdateStock,
  onDeleteProduct,
  onOpenNewProductModal,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filteredProducts = products.filter((p) => {
    if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
    if (
      searchTerm &&
      !p.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
      !p.sku.toLowerCase().includes(searchTerm.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const totalStockUnits = products.reduce((acc, p) => acc + p.stock, 0);
  const totalValuation = products.reduce((acc, p) => acc + p.stock * p.price, 0);
  const criticalItems = products.filter((p) => p.stock <= p.minStockAlert).length;

  return (
    <div>
      {/* Header and Actions */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <div>
          <h2>Catálogo e Inventario de Repuestos (Sucursal)</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
            Control de stock en tienda física, componentes de reparación y consumibles técnicos.
          </p>
        </div>
        <button className="btn btn-primary" onClick={onOpenNewProductModal}>
          <Plus size={16} /> Nuevo Repuesto / Producto
        </button>
      </div>

      {/* Mini KPIs */}
      <div className="kpi-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Unidades Totales</span>
            <Package size={16} color="var(--primary)" />
          </div>
          <div className="kpi-value">{totalStockUnits}</div>
          <div className="kpi-trend">
            <span>En almacén Miraflores</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-header">
            <span className="kpi-title">Valorización de Stock</span>
            <TrendingUp size={16} color="var(--success)" />
          </div>
          <div className="kpi-value">S/. {totalValuation.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</div>
          <div className="kpi-trend" style={{ color: 'var(--success)' }}>
            <span>Precio de venta al público</span>
          </div>
        </div>

        <div className="kpi-card kpi-urgent">
          <div className="kpi-header">
            <span className="kpi-title">Alertas Críticas</span>
            <AlertTriangle size={16} color="var(--danger)" />
          </div>
          <div className="kpi-value" style={{ color: criticalItems > 0 ? 'var(--danger)' : 'var(--text-primary)' }}>
            {criticalItems}
          </div>
          <div className="kpi-trend" style={{ color: 'var(--danger)' }}>
            <span>Por debajo del stock mínimo</span>
          </div>
        </div>
      </div>

      {/* Search and Category Filter Toolbar */}
      <div
        className="cyber-card"
        style={{
          padding: '12px 18px',
          display: 'flex',
          gap: '16px',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', gap: '12px', flex: 1, maxWidth: '600px' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={14} color="var(--text-muted)" style={{ position: 'absolute', left: '10px', top: '10px' }} />
            <input
              type="text"
              placeholder="Buscar por nombre, modelo, SKU..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="form-input"
              style={{ paddingLeft: '32px', height: '34px', fontSize: '12px' }}
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="form-select"
            style={{ width: '180px', height: '34px', fontSize: '12px' }}
          >
            <option value="all">Todas las Categorías</option>
            <option value="storage">Almacenamiento (SSD)</option>
            <option value="ram">Memoria RAM</option>
            <option value="gpu">Tarjetas de Video</option>
            <option value="power_supply">Fuentes de Poder</option>
            <option value="thermal_paste">Refrigeración</option>
            <option value="networking">Redes & WiFi</option>
            <option value="tools">Herramientas IT</option>
          </select>
        </div>

        <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
          {filteredProducts.length} productos listados
        </span>
      </div>

      {/* Inventory Table */}
      <div className="data-table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>IMAGEN & PRODUCTO</th>
              <th>CATEGORÍA & SKU</th>
              <th>PRECIO VENTA</th>
              <th>COSTO</th>
              <th>ESTADO DE STOCK</th>
              <th>ACCIONES RÁPIDAS</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.map((p) => {
              const isCritical = p.stock <= p.minStockAlert;

              return (
                <tr key={p.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '4px',
                          objectFit: 'cover',
                          border: '1px solid var(--border)',
                        }}
                      />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--text-primary)' }}>
                          {p.name}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                          Marca: {p.brand} • Garantía: {p.warrantyMonths}m
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: '12px', fontWeight: 600 }}>{p.categoryLabel}</div>
                    <div style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                      {p.sku}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: 'var(--primary)' }}>
                      S/. {p.price.toFixed(2)}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                      S/. {p.costPrice.toFixed(2)}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--success)' }}>
                      +{(((p.price - p.costPrice) / p.costPrice) * 100).toFixed(0)}% margen
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontWeight: 800,
                          fontSize: '14px',
                          color: isCritical ? 'var(--danger)' : 'var(--text-primary)',
                        }}
                      >
                        {p.stock} un.
                      </span>
                      {isCritical ? (
                        <span className="chip chip-urgent" style={{ fontSize: '9px', padding: '1px 4px' }}>
                          REORDENAR
                        </span>
                      ) : (
                        <span className="chip chip-completed" style={{ fontSize: '9px', padding: '1px 4px' }}>
                          ÓPTIMO
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                      Umbral de alerta: {p.minStockAlert} un.
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '2px 8px', fontFamily: 'var(--font-mono)' }}
                        onClick={() => onUpdateStock(p.id, p.stock - 1)}
                        title="Restar 1 al stock"
                      >
                        -1
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '2px 8px', fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}
                        onClick={() => onUpdateStock(p.id, p.stock + 1)}
                        title="Sumar 1 al stock"
                      >
                        +1
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '2px 8px', fontSize: '10px' }}
                        onClick={() => {
                          const val = prompt(`Ingresa nuevo stock para ${p.name}:`, String(p.stock));
                          if (val !== null && !isNaN(Number(val))) {
                            onUpdateStock(p.id, Number(val));
                          }
                        }}
                      >
                        Ajustar
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '2px 8px', fontSize: '10px', color: 'var(--danger)' }}
                        title="Quitar producto del catálogo"
                        onClick={() => {
                          if (window.confirm(`¿Quitar "${p.name}" del catálogo? Esta acción no eliminará el historial de pedidos.`)) {
                            onDeleteProduct(p.id);
                          }
                        }}
                      >
                        <Trash2 size={12} /> Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
