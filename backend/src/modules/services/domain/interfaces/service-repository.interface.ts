import {
  Categoria,
  Especialidad,
  EstadoSolicitud,
  SolicitudServicio,
  SolicitudServicioConDetalle,
  PriceEstimationResult,
  Ubicacion,
} from '../entities/service-request.entity';

export interface EstimatePriceParams {
  categoria_id: number;
  especialidad_id?: number;
  prioridad: string;
  latitud?: number;
  longitud?: number;
}

export interface CreateSolicitudParams {
  cliente_id: number;
  categoria_id: number;
  especialidad_id?: number;
  tipo_solicitud: 'MARKETPLACE_ABIERTO' | 'DIRECTA_SUCURSAL';
  sucursal_id?: number | null;
  ubicacion_id?: number | null;
  titulo: string;
  descripcion: string;
  dispositivo_tipo?: string;
  dispositivo_marca_modelo?: string;
  prioridad: string;
  latitud?: number;
  longitud?: number;
  direccion_texto?: string;
  distrito?: string;
  modalidad?: string;
  franja_horaria?: string;
  fecha_programada?: Date;
  notas_tecnicas?: string;
  presupuesto_inicial_cliente: number;
  fecha_solicitud: Date;
  turno_hora_solicitud: string;
  imagenes?: string[];
}

export interface IServiceRepository {
  getCategorias(): Promise<Categoria[]>;
  getEspecialidades(categoria_id?: number): Promise<Especialidad[]>;
  estimatePrice(params: EstimatePriceParams): Promise<PriceEstimationResult>;
  createSolicitud(data: CreateSolicitudParams): Promise<SolicitudServicioConDetalle>;
  getMySolicitudes(cliente_id: number): Promise<SolicitudServicioConDetalle[]>;
  getTecnicoSolicitudes(tecnico_id: number): Promise<SolicitudServicioConDetalle[]>;
  getSucursalSolicitudes(sucursal_id: number): Promise<SolicitudServicioConDetalle[]>;
  getSolicitudById(id: number): Promise<SolicitudServicioConDetalle | null>;
  addImagenes(solicitud_id: number, urls: string[]): Promise<void>;
  advanceEstado(
    solicitud_id: number,
    nuevo_estado: EstadoSolicitud,
    extras?: {
      confirmado_por?: 'cliente' | 'tecnico';
      motivo_cancelacion_codigo?: string;
    }
  ): Promise<SolicitudServicioConDetalle>;
  cancelSolicitud(
    id: number,
    usuario_id: number,
    motivo: string,
    codigoMotivo?: string
  ): Promise<{ solicitud: SolicitudServicio; nueva_calificacion: number; mensaje_penalizacion: string }>;
  finalizarSolicitud(id: number): Promise<SolicitudServicioConDetalle>;
  getNearbyTechnicianUserIds(latitud: number, longitud: number, radiusKm?: number): Promise<number[]>;
  getUbicacionesByUsuarioId(usuario_id: number): Promise<Ubicacion[]>;
  createUbicacion(
    usuario_id: number,
    data: {
      etiqueta: string;
      direccion: string;
      distrito?: string;
      referencia?: string;
      latitud?: number;
      longitud?: number;
      es_principal?: boolean;
    }
  ): Promise<Ubicacion>;
}
