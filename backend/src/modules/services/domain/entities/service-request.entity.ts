export type EstadoSolicitud =
  | 'PENDIENTE'
  | 'OFERTADO'
  | 'ASIGNADO'
  | 'EN_CAMINO'
  | 'EN_PUNTO'
  | 'EN_DIAGNOSTICO'
  | 'EN_PROGRESO'
  | 'CONFIRMADO'
  | 'COMPLETADO'
  | 'CANCELADO'
  | 'ANULADO';

export type PrioridadServicio = 'BAJA' | 'NORMAL' | 'ALTA' | 'URGENTE';
export type TipoSolicitud = 'MARKETPLACE_ABIERTO' | 'DIRECTA_SUCURSAL';
export type ModalidadServicio = 'DOMICILIO' | 'TALLER_SUCURSAL';

export interface Categoria {
  id: number;
  nombre: string;
  descripcion?: string;
  precio_base: number;
  icono?: string;
  estado?: boolean;
}

export interface Especialidad {
  id: number;
  categoria_id: number;
  nombre: string;
  precio_referencial_mercado: number;
  tiempo_estimado_minutos: number;
}

export interface Ubicacion {
  id: number;
  cliente_id: number;
  etiqueta: string;
  direccion: string;
  distrito?: string;
  referencia?: string;
  latitud?: number;
  longitud?: number;
  es_principal?: boolean;
}

export interface ImagenSolicitud {
  id: number;
  url_imagen: string;
  solicitud_servicio_id: number;
}

export interface SolicitudServicio {
  id: number;
  cliente_id: number;
  categoria_id: number;
  especialidad_id?: number;
  tipo_solicitud: TipoSolicitud;
  sucursal_id?: number;
  tecnico_id?: number;
  ubicacion_id?: number;
  titulo: string;
  descripcion: string;
  dispositivo_tipo?: string;
  dispositivo_marca_modelo?: string;
  prioridad: PrioridadServicio;
  latitud?: number;
  longitud?: number;
  direccion_texto?: string;
  distrito?: string;
  modalidad?: ModalidadServicio;
  franja_horaria?: string;
  notas_tecnicas?: string;
  precio_estimado: number;
  precio_minimo_permitido: number;
  precio_maximo_permitido: number;
  presupuesto_inicial_cliente: number;
  precio_final_acordado?: number | null;
  estado: EstadoSolicitud;
  fecha_solicitud: Date;
  turno_hora_solicitud: string;
  fecha_programada?: Date;
  hora_en_camino?: Date;
  hora_llegada_punto?: Date;
  tiempo_espera_minutos?: number;
  hora_inicio_trabajo?: Date;
  fecha_completada?: Date;
  duracion_real_min?: number;
  chat_habilitado: boolean;
  motivo_cancelacion?: string;
  motivo_cancelacion_codigo?: string;
  cancelado_por_rol?: string;
  cancelado_por_usuario_id?: number;
  creado_en: Date;
}

export interface SolicitudServicioConDetalle extends SolicitudServicio {
  categoria?: { id: number; nombre: string };
  especialidad?: { id: number; nombre: string };
  cliente?: {
    id: number;
    nombre_completo: string;
    telefono: string;
    correo?: string;
    calificacion_promedio: number;
    avatar_url?: string;
  };
  tecnico?: {
    id: number;
    nombre_completo: string;
    telefono: string;
    calificacion_promedio: number;
    avatar_url?: string;
  };
  sucursal?: { id: number; nombre: string; direccion?: string };
  imagenes?: ImagenSolicitud[];
}

export interface PriceEstimationResult {
  categoria_id: number;
  categoria_nombre: string;
  especialidad_id?: number;
  especialidad_nombre?: string;
  componentes: {
    promedio_tarifas_tecnicos: number;
    referencia_precio_mercado: number;
    precio_base_categoria: number;
  };
  factor_urgencia: number;
  recargo_distancia: number;
  distancia_km: number;
  precio_estimado: number;
  precio_minimo_permitido: number;
  precio_maximo_permitido: number;
  explicacion: string;
}
