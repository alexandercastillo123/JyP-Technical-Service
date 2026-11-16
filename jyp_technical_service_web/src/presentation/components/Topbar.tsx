import React from 'react';
import {
  MapPin,
  ChevronDown,
  Bell,
  Search,
  RotateCcw,
  Sun,
  Moon,
  User,
} from 'lucide-react';
import { Branch, UserEntity } from '../../domain/types';

interface TopbarProps {
  branches: Branch[];
  selectedBranchId?: string;
  onSelectBranch?: (branchId: string) => void;
  currentUser: UserEntity;
  onResetDb: () => void;
  onSearch: (query: string) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenProfile: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({
  branches,
  currentUser,
  onResetDb,
  onSearch,
  theme,
  onToggleTheme,
  onOpenProfile,
}) => {
  return (
    <header className="topbar">
      <div className="topbar-left">
        {/* Identificador de sucursal asignada (sólo informativo) */}
        {currentUser.branchId && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              background: 'var(--bg-card)',
              borderRadius: '8px',
              border: '1px solid var(--border)',
              fontSize: '12px',
              fontWeight: 600,
              color: 'var(--text-primary)',
            }}
          >
            <MapPin size={15} color="var(--primary)" />
            <span>
              {branches.find((b) => b.id === currentUser.branchId)?.name || 'J&P Sucursal Asignada'}
            </span>
          </div>
        )}

        {/* Global Fast Search */}
        <div style={{ position: 'relative', width: '320px' }}>
          <Search
            size={14}
            color="var(--text-muted)"
            style={{ position: 'absolute', left: '10px', top: '10px' }}
          />
          <input
            type="text"
            placeholder="Buscar orden, SKU, ticket, servicio..."
            onChange={(e) => onSearch(e.target.value)}
            className="form-input"
            style={{ paddingLeft: '32px', height: '34px', fontSize: '12px' }}
          />
        </div>
      </div>

      <div className="topbar-right">
        {/* Theme Toggle Button (Dark / Light Mode) */}
        <button
          className="theme-toggle-btn"
          onClick={onToggleTheme}
          title={`Cambiar a modo ${theme === 'dark' ? 'claro' : 'oscuro'}`}
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        {/* Refresh data button (recarga las vistas desde el servidor) */}
        <button
          className="btn btn-secondary btn-sm"
          onClick={onResetDb}
          title="Recargar datos desde el servidor"
        >
          <RotateCcw size={13} />
          <span style={{ fontSize: '11px' }}>Recargar</span>
        </button>

        {/* Notifications */}
        <div
          style={{
            position: 'relative',
            cursor: 'pointer',
            padding: '7px',
            background: 'var(--bg-surface-2)',
            borderRadius: '6px',
            border: '1px solid var(--border)',
          }}
        >
          <Bell size={16} color="var(--text-secondary)" />
          <span
            style={{
              position: 'absolute',
              top: '5px',
              right: '5px',
              width: '6px',
              height: '6px',
              background: 'var(--primary)',
              borderRadius: '50%',
              boxShadow: '0 0 6px var(--primary)',
            }}
          />
        </div>

        {/* User Profile Pill with click to profile */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            cursor: 'pointer',
            padding: '4px 8px',
            borderRadius: '6px',
            border: '1px solid transparent',
          }}
          onClick={onOpenProfile}
          title="Ver y editar mi perfil"
          onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
          onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'transparent')}
        >
          <img
            src={currentUser.avatarUrl}
            alt={currentUser.fullName}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              border: '2px solid var(--primary)',
              objectFit: 'cover',
            }}
          />
          <div style={{ lineHeight: 1.2 }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)' }}>
              {currentUser.fullName}
            </div>
            <div style={{ fontSize: '10px', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
              {currentUser.role.toUpperCase()}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
