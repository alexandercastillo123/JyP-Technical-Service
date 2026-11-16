import {
  AdminTechnicianSummary,
  AdminBranchSummary,
  AdminCancellationRecord,
  AdminMetrics,
} from '../entities/admin.entity';

export interface CreateJypBranchDTO {
  nombre: string;
  direccion: string;
  distrito: string;
  telefono: string;
  horario_atencion?: string;
  latitud: number;
  longitud: number;
  imagen_url?: string;
  foto_fachada_url?: string;
}

export interface IAdminRepository {
  getTechnicians(status?: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO'): Promise<AdminTechnicianSummary[]>;
  getTechnicianDetail(technicianId: number): Promise<AdminTechnicianSummary | null>;
  verifyTechnician(
    technicianId: number,
    adminId: number,
    decision: 'APROBADO' | 'RECHAZADO',
    motivo?: string
  ): Promise<boolean>;
  verifyCertificate(
    certificateId: number,
    adminId: number,
    decision: 'APROBADO' | 'RECHAZADO',
    motivo?: string
  ): Promise<boolean>;
  getBranches(status?: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO'): Promise<AdminBranchSummary[]>;
  createJypBranch(data: CreateJypBranchDTO, adminId: number): Promise<AdminBranchSummary>;
  approveBranch(
    branchId: number,
    adminId: number,
    decision: 'APROBADO' | 'RECHAZADO',
    motivo?: string
  ): Promise<boolean>;
  getCancellationAudit(): Promise<AdminCancellationRecord[]>;
  getDashboardMetrics(): Promise<AdminMetrics>;
  getCategories(): Promise<Array<{ id: number; nombre: string; descripcion?: string; precio_base: number; icono?: string; estado: boolean }>>;
  createCategory(data: { nombre: string; descripcion?: string; precio_base: number; icono?: string }): Promise<any>;
  updateCategory(id: number, data: { nombre?: string; descripcion?: string; precio_base?: number; icono?: string; estado?: boolean }): Promise<boolean>;
  // Business Intelligence (vistas SQL del esquema)
  getBiTechnicians(): Promise<any[]>;
  getBiServices(): Promise<any[]>;
  getBiDemandByDistrict(): Promise<any[]>;
  getBiCulqiSales(): Promise<any>;
  // Catálogo maestro de especialidades
  getEspecialidades(categoria_id?: number): Promise<any[]>;
  createEspecialidad(data: { categoria_id: number; nombre: string; descripcion?: string; precio_referencial_mercado?: number; tiempo_estimado_minutos?: number }): Promise<any>;
  updateEspecialidad(id: number, data: { nombre?: string; descripcion?: string; precio_referencial_mercado?: number; tiempo_estimado_minutos?: number; estado?: boolean }): Promise<boolean>;
}
