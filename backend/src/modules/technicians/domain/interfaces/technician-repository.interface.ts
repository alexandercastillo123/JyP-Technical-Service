import {
  OfertaTecnico,
  TecnicoConDetalle,
  TarifaTecnico,
  TecnicoStats,
  TechnicianProfessionalProfile,
} from '../entities/technician.entity';

export interface SendOfferData {
  ofertado_por_tipo: 'TECNICO_INDEPENDIENTE' | 'SUCURSAL';
  tecnico_id?: number;
  sucursal_id?: number;
  solicitud_servicio_id: number;
  descripcion_oferta: string;
  precio_oferta: number;
  es_contrapropuesta: boolean;
  tiempo_estimado_llegada?: string;
}

export interface AcceptOfferResult {
  solicitud_servicio_id: number;
  tecnico_usuario_id?: number;
  cliente_usuario_id: number;
  sucursal_id?: number;
  tecnico_id?: number;
  precio_final: number;
  chat_sala_id: number;
  titulo: string;
  fecha_programada?: Date;
  franja_horaria?: string;
  /** Postulantes no elegidos (solo informativo, sus ofertas quedan RECHAZADAS). */
  ofertas_rechazadas: { tecnico_usuario_id?: number; sucursal_id?: number }[];
}

export interface ITechnicianRepository {
  getTechnicianIdByUserId(usuario_id: number): Promise<number>;
  getSucursalIdByUserId(usuario_id: number): Promise<number>;
  getTecnicoVinculo(usuario_id: number): Promise<{ tecnico_id: number; tipo_vinculo: string; Sucursal_id?: number }>;
  getNearbyTechnicians(latitud: number, longitud: number, categoria_id?: number): Promise<TecnicoConDetalle[]>;
  sendOffer(data: SendOfferData): Promise<OfertaTecnico>;
  getOffers(solicitud_servicio_id: number): Promise<OfertaTecnico[]>;
  acceptOffer(oferta_id: number): Promise<AcceptOfferResult>;
  updateLocation(usuario_id: number, latitud: number, longitud: number): Promise<void>;
  toggleAvailability(usuario_id: number, disponible: boolean): Promise<boolean>;
  getMarketplaceLeads(usuario_id: number): Promise<any[]>;
  getTarifas(usuario_id: number): Promise<TarifaTecnico[]>;
  upsertTarifa(usuario_id: number, data: Omit<TarifaTecnico, 'id' | 'tecnico_id' | 'activo' | 'especialidad_nombre' | 'categoria_id'>): Promise<TarifaTecnico>;
  addCertificate(usuario_id: number, data: { titulo: string; institucion: string; nivel_prestigio: string; documento_url: string; fecha_emision?: string }): Promise<{ id: number }>;
  getStats(usuario_id: number): Promise<TecnicoStats>;
  getProfessionalProfile(usuario_id: number): Promise<TechnicianProfessionalProfile>;
  createInternalTechnician(sucursalUsuarioId: number, data: {
    nombre_completo: string; correo: string; clave: string; telefono: string;
    documento_entidad: string; nivel_prestigio_academico: string; explicacion_experiencia?: string;
  }): Promise<{ usuario_id: number; tecnico_id: number }>;
  getBranchTeam(sucursalUsuarioId: number): Promise<any[]>;
  updateInternalTechnician(
    sucursalUsuarioId: number,
    tecnicoUsuarioId: number,
    data: {
      nombre_completo?: string; telefono?: string; documento_entidad?: string;
      nivel_prestigio_academico?: string; explicacion_experiencia?: string; disponible?: boolean;
    }
  ): Promise<void>;
  deleteInternalTechnician(sucursalUsuarioId: number, tecnicoUsuarioId: number): Promise<void>;
  assignInternalTechnician(
    sucursalUsuarioId: number,
    solicitudServicioId: number,
    tecnicoUsuarioId: number
  ): Promise<AssignOfferResult>;
}

export interface AssignOfferResult {
  solicitud_servicio_id: number;
  tecnico_usuario_id: number;
  cliente_usuario_id: number;
  sucursal_id: number;
  tecnico_id: number;
  precio_final: number;
  chat_sala_id: number;
  titulo: string;
  fecha_programada?: Date;
  franja_horaria?: string;
}
