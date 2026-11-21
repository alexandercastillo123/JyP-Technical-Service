import React, { useState } from 'react';
import { X, Package, Plus, AlertTriangle } from 'lucide-react';
import { Product, ProductCategory } from '../../domain/types';
import { FilePickerField } from './FilePickerField';

interface NewProductModalProps {
  branchId: string;
  onClose: () => void;
  onCreateProduct: (data: Omit<Product, 'id'>, imagen: File) => Promise<boolean>;
}

export const NewProductModal: React.FC<NewProductModalProps> = ({
  branchId,
  onClose,
  onCreateProduct,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('storage');
  const [price, setPrice] = useState('150.00');
  const [costPrice, setCostPrice] = useState('110.00');
  const [stock, setStock] = useState('10');
  const [minStockAlert, setMinStockAlert] = useState('3');
  const [sku, setSku] = useState('REP-NEW-01');
  const [brand, setBrand] = useState('Kingston');
  const [description, setDescription] = useState('');
  const [imagen, setImagen] = useState<File | null>(null);
  const [imageError, setImageError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || isSaving) return;
    if (!imagen) {
      setImageError('La imagen del producto es obligatoria.');
      return;
    }

    setIsSaving(true);
    const guardado = await onCreateProduct({
      branchId,
      name,
      category,
      categoryLabel: category.toUpperCase(),
      price: parseFloat(price) || 0,
      costPrice: parseFloat(costPrice) || 0,
      stock: parseInt(stock, 10) || 0,
      minStockAlert: parseInt(minStockAlert, 10) || 2,
      sku: sku.toUpperCase(),
      imageUrl: '',
      description,
      brand: brand || 'Genérico',
      warrantyMonths: 12,
      isAvailable: true,
    }, imagen);
    setIsSaving(false);
    if (guardado) onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Package size={18} color="var(--primary)" />
            <h3 style={{ fontSize: '16px' }}>Registrar Nuevo Repuesto / Producto</h3>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Nombre del Producto / Repuesto:</label>
            <input
              type="text"
              required
              placeholder="Ej: Memoria RAM DDR5 16GB 4800MHz"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="form-input"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label">Categoría:</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="form-select"
              >
                <option value="storage">Almacenamiento (SSD / HDD)</option>
                <option value="ram">Memoria RAM</option>
                <option value="gpu">Tarjeta de Video</option>
                <option value="power_supply">Fuente de Poder</option>
                <option value="thermal_paste">Refrigeración / Pasta</option>
                <option value="networking">Redes / Conectividad</option>
                <option value="tools">Herramientas IT</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Código SKU:</label>
              <input
                type="text"
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="form-input"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label">Precio Venta (S/.):</label>
              <input
                type="number"
                step="0.1"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Costo (S/.):</label>
              <input
                type="number"
                step="0.1"
                required
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Stock Inicial:</label>
              <input
                type="number"
                required
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="form-input"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label">Alerta Stock Mínimo:</label>
              <input
                type="number"
                required
                value={minStockAlert}
                onChange={(e) => setMinStockAlert(e.target.value)}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Marca / Fabricante:</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="form-input"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Descripción Técnica:</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="form-textarea"
              placeholder="Especificaciones, compatibilidad o notas para el técnico..."
            />
          </div>

          <div className="form-group" style={{ marginTop: '14px' }}>
            <FilePickerField
              label="Imagen del producto *"
              file={imagen}
              onChange={(file) => {
                setImagen(file);
                if (file) setImageError('');
              }}
              hint="JPG, PNG o WEBP · máximo 5 MB"
            />
            {imageError && (
              <div style={{ marginTop: 6, fontSize: 11, color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <AlertTriangle size={12} /> {imageError}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '16px' }}>
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isSaving}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              <Plus size={14} /> {isSaving ? 'Guardando...' : 'Guardar Repuesto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
