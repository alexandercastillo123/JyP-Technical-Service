import React, { useState } from 'react';
import {
  Store,
  CheckCircle,
  Clock,
  PlusCircle,
  MapPin,
  Phone,
  FileText,
  Building,
  Star,
  XCircle,
} from 'lucide-react';
import { Branch } from '../../../domain/types';
import { mockDb } from '../../../data/mock/mockDatabase';
import { DEFAULT_LOCATION } from '../../constants';

interface BranchManagementViewProps {
  branches: Branch[];
}

export const BranchManagementView: React.FC<BranchManagementViewProps> = ({
  branches,
}) => {
  const [activeTab, setActiveTab] = useState<'approved' | 'pending'>('approved');
  const [isNewBranchModalOpen, setIsNewBranchModalOpen] = useState(false);

  // New J&P Branch Form State
  const [newName, setNewName] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newDistrict, setNewDistrict] = useState('Surco');
  const [newPhone, setNewPhone] = useState('+51 (01) ');
  const [newSchedule, setNewSchedule] = useState('Lun - Sáb: 8:30 AM - 7:30 PM');

  const approvedBranches = branches.filter((b) => (b.approvalStatus ?? 'approved') === 'approved');
  const pendingBranches = branches.filter((b) => b.approvalStatus === 'pending');

  const handleCreateJypBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newAddress.trim()) return;

    mockDb.createJypBranch({
      name: newName.trim(),
      address: newAddress.trim(),
      district: newDistrict.trim(),
      phone: newPhone.trim(),
      schedule: newSchedule.trim(),
      latitude: DEFAULT_LOCATION.latitude,
      longitude: DEFAULT_LOCATION.longitude,
    });

    setIsNewBranchModalOpen(false);
    setNewName('');
    setNewAddress('');
  };

  const handleApproveExternal = (branchId: string) => {
    mockDb.approveBranch(branchId);
  };

  const handleRejectExternal = (branchId: string) => {
    mockDb.rejectBranch(branchId);
  };

  return (
    <div>
      <div style={{ marginBottom: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h2>Gestión de Sucursales y Tiendas IT</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
            Control de sedes oficiales J&P (creación directa) y auditoría de comercios y talleres externos asociados.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            className="btn btn-primary"
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            onClick={() => setIsNewBranchModalOpen(true)}
          >
            <PlusCircle size={16} />
            <span>Crear Sede Propia J&P</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <button
          className={`btn ${activeTab === 'approved' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('approved')}
        >
          <Building size={15} style={{ marginRight: '6px' }} />
          Sedes Activas ({approvedBranches.length})
        </button>
        <button
          className={`btn ${activeTab === 'pending' ? 'btn-primary' : 'btn-ghost'}`}
          onClick={() => setActiveTab('pending')}
        >
          <Clock size={15} style={{ marginRight: '6px' }} />
          Solicitudes Externas Pendientes ({pendingBranches.length})
        </button>
      </div>

      {/* ── TAB 1: SEDES ACTIVAS ── */}
      {activeTab === 'approved' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
          {approvedBranches.map((b) => {
            const isJyp = (b.type ?? 'jyp_owned') === 'jyp_owned';

            return (
              <div key={b.id} className="cyber-card" style={{ padding: '16px' }}>
                <div style={{ position: 'relative', height: '140px', borderRadius: '10px', overflow: 'hidden', marginBottom: '12px' }}>
                  <img
                    src={b.imageUrl}
                    alt={b.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                  <div
                    style={{
                      position: 'absolute',
                      top: '8px',
                      right: '8px',
                      background: isJyp ? 'var(--primary)' : 'var(--accent)',
                      color: '#000',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: 800,
                    }}
                  >
                    {isJyp ? 'SEDE PROPIA J&P' : 'TIENDA EXTERNA'}
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <h4 style={{ margin: 0, fontSize: '15px' }}>{b.name}</h4>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '3px', color: 'var(--warning)', fontSize: '12px', fontWeight: 700 }}>
                    <Star size={13} fill="currentColor" /> {b.rating}
                  </div>
                </div>

                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '4px' }}>
                  <MapPin size={12} color="var(--primary)" /> {b.address}, {b.district}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px', marginBottom: '12px' }}>
                  <Phone size={12} color="var(--text-muted)" /> {b.phone}
                </div>

                <div style={{ borderTop: '1px solid var(--border)', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: 'var(--text-muted)' }}>
                  <span>Técnicos adscritos: {b.activeTechniciansCount}</span>
                  <span className="chip chip-completed" style={{ fontSize: '10px' }}>OPERATIVA</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── TAB 2: SOLICITUDES DE TIENDAS EXTERNAS PENDIENTES ── */}
      {activeTab === 'pending' && (
        <div className="cyber-card">
          <div className="cyber-card-header">
            <div className="cyber-card-title">
              <Clock size={18} color="var(--warning)" />
              <span>Comercios y Talleres en Proceso de Registro</span>
            </div>
            <span className="chip chip-in-progress">{pendingBranches.length} PENDIENTES</span>
          </div>

          {pendingBranches.length === 0 ? (
            <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
              <CheckCircle size={36} color="var(--success)" style={{ margin: '0 auto 12px' }} />
              <div>No hay solicitudes de tiendas externas pendientes de aprobación.</div>
            </div>
          ) : (
            <div style={{ padding: '16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '16px' }}>
              {pendingBranches.map((branch) => (
                <div key={branch.id} style={{ background: 'var(--surface-1)', border: '1px solid var(--border)', borderRadius: '12px', padding: '16px' }}>
                  <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                    <img
                      src={branch.facadeUrl || branch.imageUrl}
                      alt={branch.name}
                      style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border)' }}
                    />
                    <div>
                      <h4 style={{ margin: 0, fontSize: '15px' }}>{branch.name}</h4>
                      <div style={{ fontSize: '12px', color: 'var(--primary)', fontWeight: 600, marginTop: '2px' }}>
                        RUC: {branch.ruc || '20559876543'}
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        {branch.address}, {branch.district}
                      </div>
                    </div>
                  </div>

                  <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '14px', background: 'var(--surface-2)', padding: '8px 12px', borderRadius: '6px' }}>
                    <FileText size={13} style={{ display: 'inline', marginRight: '4px' }} />
                    Ficha RUC y Licencia Comercial adjunta y validada por SUNAT.
                  </div>

                  <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                    <button
                      className="btn btn-ghost"
                      style={{ color: 'var(--error)', padding: '6px 12px', fontSize: '12px' }}
                      onClick={() => handleRejectExternal(branch.id)}
                    >
                      <XCircle size={13} style={{ marginRight: '4px' }} /> Rechazar
                    </button>
                    <button
                      className="btn btn-primary"
                      style={{ padding: '6px 12px', fontSize: '12px' }}
                      onClick={() => handleApproveExternal(branch.id)}
                    >
                      <CheckCircle size={13} style={{ marginRight: '4px' }} /> Aprobar Comercio
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── MODAL: CREAR SEDE PROPIA J&P ── */}
      {isNewBranchModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Store size={20} color="var(--primary)" />
                <h3 style={{ margin: 0 }}>Crear Nueva Sede J&P</h3>
              </div>
              <button className="btn btn-ghost" style={{ padding: '4px' }} onClick={() => setIsNewBranchModalOpen(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateJypBranch} style={{ padding: '20px' }}>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: 0 }}>
                Las sedes oficiales de J&P se habilitan inmediatamente en la base de datos sin requerir solicitud externa.
              </p>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Nombre de la Sede</label>
                <input
                  type="text"
                  className="cyber-input"
                  placeholder="Ej: J&P Sede San Borja"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                  style={{ width: '100%', marginTop: '4px' }}
                />
              </div>

              <div style={{ marginBottom: '12px' }}>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Dirección Física</label>
                <input
                  type="text"
                  className="cyber-input"
                  placeholder="Ej: Av. Aviación 2850"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  required
                  style={{ width: '100%', marginTop: '4px' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Distrito</label>
                  <input
                    type="text"
                    className="cyber-input"
                    value={newDistrict}
                    onChange={(e) => setNewDistrict(e.target.value)}
                    style={{ width: '100%', marginTop: '4px' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Teléfono Central</label>
                  <input
                    type="text"
                    className="cyber-input"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    style={{ width: '100%', marginTop: '4px' }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Horario de Atención</label>
                <input
                  type="text"
                  className="cyber-input"
                  value={newSchedule}
                  onChange={(e) => setNewSchedule(e.target.value)}
                  style={{ width: '100%', marginTop: '4px' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setIsNewBranchModalOpen(false)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Dar de Alta Sede J&P
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
