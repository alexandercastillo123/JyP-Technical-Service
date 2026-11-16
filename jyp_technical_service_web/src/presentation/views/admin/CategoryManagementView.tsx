import React, { useState } from 'react';
import { Layers, Plus, Edit2, CheckCircle2, XCircle, Search, DollarSign, Info } from 'lucide-react';

interface CategoryItem {
  id: number;
  nombre: string;
  descripcion: string;
  precioBase: number;
  icono: string;
  estado: boolean;
  solicitudesHistoricas: number;
}

const INITIAL_CATEGORIES: CategoryItem[] = [
  {
    id: 1,
    nombre: 'Mantenimiento Preventivo & Limpieza',
    descripcion: 'Limpieza de componentes, pasta térmica de alta conductividad, soplado de chasis.',
    precioBase: 50.0,
    icono: 'Wrench',
    estado: true,
    solicitudesHistoricas: 142,
  },
  {
    id: 2,
    nombre: 'Reparación de Placa Madre & Microelectrónica',
    descripcion: 'Microsoldadura SMD, reemplazo de condensadores y componentes en corto.',
    precioBase: 95.0,
    icono: 'Cpu',
    estado: true,
    solicitudesHistoricas: 89,
  },
  {
    id: 3,
    nombre: 'Formateo, SO & Optimización',
    descripcion: 'Instalación de Windows/Linux limpio, drivers oficiales y suites de oficina.',
    precioBase: 45.0,
    icono: 'HardDrive',
    estado: true,
    solicitudesHistoricas: 215,
  },
  {
    id: 4,
    nombre: 'Cableado Estructurado & Redes Wi-Fi',
    descripcion: 'Ponchado de conectores RJ45, configuración de routers y switch gigabit.',
    precioBase: 70.0,
    icono: 'Network',
    estado: true,
    solicitudesHistoricas: 64,
  },
  {
    id: 5,
    nombre: 'Recuperación de Datos & Backup',
    descripcion: 'Rescate de información en discos con sectores dañados o formateos accidentales.',
    precioBase: 120.0,
    icono: 'Database',
    estado: true,
    solicitudesHistoricas: 38,
  },
];

export const CategoryManagementView: React.FC = () => {
  const [categories, setCategories] = useState<CategoryItem[]>(INITIAL_CATEGORIES);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    precioBase: 50.0,
  });

  const handleOpenCreate = () => {
    setEditingCategory(null);
    setFormData({ nombre: '', descripcion: '', precioBase: 50.0 });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setFormData({
      nombre: cat.nombre,
      descripcion: cat.descripcion,
      precioBase: cat.precioBase,
    });
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nombre.trim()) return;

    if (editingCategory) {
      setCategories((prev) =>
        prev.map((c) =>
          c.id === editingCategory.id
            ? { ...c, nombre: formData.nombre, descripcion: formData.descripcion, precioBase: Number(formData.precioBase) }
            : c
        )
      );
    } else {
      const newCat: CategoryItem = {
        id: Date.now(),
        nombre: formData.nombre,
        descripcion: formData.descripcion,
        precioBase: Number(formData.precioBase),
        icono: 'Layers',
        estado: true,
        solicitudesHistoricas: 0,
      };
      setCategories((prev) => [newCat, ...prev]);
    }
    setIsModalOpen(false);
  };

  const toggleStatus = (id: number) => {
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, estado: !c.estado } : c))
    );
  };

  const filteredCategories = categories.filter((c) =>
    c.nombre.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.descripcion.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="view-container">
      {/* Header */}
      <div className="view-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
            Catálogo Maestro de Categorías & Precios
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '14px', margin: '4px 0 0' }}>
            Base de conocimiento que alimenta el algoritmo de cotización inDrive (margen tolerado: -25% a +40%, mín S/. 35.00).
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: 'var(--accent-primary)',
            color: '#fff',
            border: 'none',
            padding: '10px 18px',
            borderRadius: '10px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <Plus size={18} />
          Nueva Categoría
        </button>
      </div>

      {/* Info banner */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
          backgroundColor: 'rgba(44, 31, 243, 0.08)',
          border: '1px solid rgba(44, 31, 243, 0.25)',
          padding: '14px 18px',
          borderRadius: '12px',
          marginBottom: '20px',
        }}
      >
        <Info size={20} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
        <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
          <strong>Regla de Mercado:</strong> El precio base establecido aquí sirve como referencia central para el cálculo de distancias de Haversine y las contrapropuestas técnicas. Ninguna orden podrá presupuestarse por debajo de S/. 35.00 ni exceder el 140% del precio estimado.
        </span>
      </div>

      {/* Search Bar */}
      <div style={{ marginBottom: '20px', position: 'relative', maxWidth: '400px' }}>
        <Search size={18} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
        <input
          type="text"
          placeholder="Buscar rubro técnico o especialidad..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{
            width: '100%',
            padding: '10px 14px 10px 38px',
            backgroundColor: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            borderRadius: '10px',
            color: 'var(--text-primary)',
            fontSize: '14px',
          }}
        />
      </div>

      {/* Table list */}
      <div style={{ backgroundColor: 'var(--bg-card)', borderRadius: '16px', border: '1px solid var(--border-color)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
          <thead>
            <tr style={{ backgroundColor: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
              <th style={{ padding: '14px 20px' }}>Categoría / Especialidad</th>
              <th style={{ padding: '14px 20px' }}>Precio Base Referencial</th>
              <th style={{ padding: '14px 20px' }}>Rango Tolerado inDrive</th>
              <th style={{ padding: '14px 20px' }}>Solicitudes Totales</th>
              <th style={{ padding: '14px 20px' }}>Estado</th>
              <th style={{ padding: '14px 20px', textAlign: 'right' }}>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filteredCategories.map((cat) => {
              const minAllowed = Math.max(35, Math.round(cat.precioBase * 0.75));
              const maxAllowed = Math.round(cat.precioBase * 1.4);

              return (
                <tr key={cat.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '16px 20px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '10px',
                          backgroundColor: 'rgba(44, 31, 243, 0.1)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'var(--accent-primary)',
                        }}
                      >
                        <Layers size={18} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{cat.nombre}</div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '12px', maxWidth: '340px' }}>
                          {cat.descripcion}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td style={{ padding: '16px 20px', fontWeight: 800, color: 'var(--accent-primary)' }}>
                    S/. {cat.precioBase.toFixed(2)}
                  </td>
                  <td style={{ padding: '16px 20px', color: 'var(--text-secondary)', fontSize: '13px' }}>
                    S/. {minAllowed.toFixed(0)} — S/. {maxAllowed.toFixed(0)}
                  </td>
                  <td style={{ padding: '16px 20px', color: 'var(--text-primary)' }}>
                    {cat.solicitudesHistoricas} órdenes
                  </td>
                  <td style={{ padding: '16px 20px' }}>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: 700,
                        backgroundColor: cat.estado ? 'rgba(0, 230, 118, 0.12)' : 'rgba(255, 42, 66, 0.12)',
                        color: cat.estado ? 'var(--success)' : 'var(--danger)',
                        border: `1px solid ${cat.estado ? 'var(--success)' : 'var(--danger)'}`,
                      }}
                    >
                      {cat.estado ? 'Activo' : 'Pausado'}
                    </span>
                  </td>
                  <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => handleOpenEdit(cat)}
                        title="Editar categoría"
                        style={{
                          backgroundColor: 'transparent',
                          border: '1px solid var(--border-color)',
                          color: 'var(--text-primary)',
                          padding: '6px 10px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                        }}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => toggleStatus(cat.id)}
                        title={cat.estado ? 'Desactivar' : 'Activar'}
                        style={{
                          backgroundColor: 'transparent',
                          border: `1px solid ${cat.estado ? 'var(--danger)' : 'var(--success)'}`,
                          color: cat.estado ? 'var(--danger)' : 'var(--success)',
                          padding: '6px 10px',
                          borderRadius: '8px',
                          cursor: 'pointer',
                        }}
                      >
                        {cat.estado ? <XCircle size={14} /> : <CheckCircle2 size={14} />}
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal Crear / Editar */}
      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-color)',
              borderRadius: '20px',
              padding: '28px',
              width: '100%',
              maxWidth: '500px',
            }}
          >
            <h3 style={{ margin: '0 0 16px', color: 'var(--text-primary)', fontSize: '18px', fontWeight: 800 }}>
              {editingCategory ? 'Editar Categoría de Servicio' : 'Nueva Categoría de Servicio'}
            </h3>
            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Nombre del Rubro
                </label>
                <input
                  type="text"
                  required
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  placeholder="Ej. Diagnóstico y Mantenimiento de Servidores"
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-main)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Descripción de Alcance
                </label>
                <textarea
                  rows={3}
                  value={formData.descripcion}
                  onChange={(e) => setFormData({ ...formData, descripcion: e.target.value })}
                  placeholder="Detalles sobre lo que cubre el trabajo estándar..."
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'var(--bg-main)',
                    color: 'var(--text-primary)',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                  Precio Base Referencial (S/.)
                </label>
                <div style={{ position: 'relative' }}>
                  <DollarSign size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--text-muted)' }} />
                  <input
                    type="number"
                    min={35}
                    step={5}
                    required
                    value={formData.precioBase}
                    onChange={(e) => setFormData({ ...formData, precioBase: Number(e.target.value) })}
                    style={{
                      width: '100%',
                      padding: '10px 14px 10px 36px',
                      borderRadius: '10px',
                      border: '1px solid var(--border-color)',
                      backgroundColor: 'var(--bg-main)',
                      color: 'var(--text-primary)',
                    }}
                  />
                </div>
                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  Mínimo regulado por tesis: S/. 35.00
                </span>
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  style={{
                    padding: '10px 18px',
                    borderRadius: '10px',
                    border: '1px solid var(--border-color)',
                    backgroundColor: 'transparent',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: '10px 20px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: 'var(--accent-primary)',
                    color: '#fff',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Guardar Categoría
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
