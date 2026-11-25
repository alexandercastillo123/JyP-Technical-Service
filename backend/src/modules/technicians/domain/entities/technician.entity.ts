export interface Tecnico {
  id: number;
  usuario_id: number;
  Sucursal_id?: number;
  tipo_vinculo?: 'INDEPENDIENTE' | 'EMPLEADO_SUCURSAL';
  nivel_prestigio_academico?: string;
  disponible?: boolean;
  radio_cobertura_km?: number;
  saldo_billetera?: number;
  comision_pendiente?: number;
}

export interface Especialidad {
  id: number;
  nombre: string;
  categoria_id: number;
}

export interface TarifaTecnico {
  id: number;
  tecnico_id: number;
  especialidad_id: number;
  precio_base_tecnico: number;
  tiempo_estimado_minutos: number;
  anios_experiencia: number;
  activo: boolean;
  especialidad_nombre?: string;
  categoria_id?: number;
}

export type OfertadoPorTipo = 'TECNICO_INDEPENDIENTE' | 'SUCURSAL';

export interface OfertaTecnico {
  id: number;
  ofertado_por_tipo: OfertadoPorTipo;
  tecnico_id?: number;
  sucursal_id?: number;
  solicitud_servicio_id: number;
  descripcion_oferta: string;
  precio_oferta: number;
  es_contrapropuesta: boolean;
  tiempo_estimado_llegada?: string | null;
  estado: 'PENDIENTE' | 'ACEPTADA' | 'RECHAZADA';
  creado_en: Date;
  tecnico?: {
    id: number;
    nombre_completo: string;
    telefono: string;
    correo: string;
    calificacion_promedio: number;
    avatar_url?: string;
  };
  sucursal?: {
    id: number;
    nombre: string;
    direccion: string;
    calificacion: number;
    imagen_url?: string;
  };
}

export interface TecnicoConDetalle extends Tecnico {
  usuario?: {
    id: number;
    nombre_completo: string;
    correo: string;
    telefono: string;
    especialidades?: Especialidad[];
    calificacion_promedio?: number;
    avatar_url?: string;
    distancia_metros?: number;
  };
}

export interface TecnicoStats {
  tecnico_id: number;
  servicios_completados: number;
  calificacion_promedio: number;
  total_resenas: number;
  ofertas_enviadas: number;
  ofertas_aceptadas: number;
  tasa_aceptacion: number;
  saldo_billetera: number;
  ganancias_totales: number;
}

/** Perfil profesional del técnico autenticado (SPEC-QA-WEB-002, RF-01). */
export interface TechnicianProfessionalSpecialty {
  especialidad_id: number;
  nombre: string;
  categoria_id?: number;
  precio_base_tecnico: number;
  tiempo_estimado_minutos: number;
  anios_experiencia: number;
}

export interface TechnicianProfessionalCertificate {
  id: number;
  titulo: string;
  institucion: string;
  nivel_prestigio?: string;
  documento_url?: string;
  fecha_emision?: string | null;
  estado_revision: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
}

export interface TechnicianProfessionalProfile {
  tecnico_id: number;
  usuario_id: number;
  nombre_completo: string;
  avatar_url?: string | null;
  documento_entidad?: string | null;
  correo?: string | null;
  telefono?: string | null;
  distrito?: string | null;
  verification_status: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
  tipo_vinculo?: 'INDEPENDIENTE' | 'EMPLEADO_SUCURSAL' | null;
  sucursal_id?: number | null;
  sucursal_nombre?: string | null;
  academic_prestige?: string | null;
  experiencia_descripcion?: string | null;
  disponible: boolean;
  radio_cobertura_km: number;
  rating: number | null;
  total_calificaciones: number;
  total_servicios_completados: number;
  on_time_rate: number | null;
  tasa_aceptacion: number | null;
  especialidades: TechnicianProfessionalSpecialty[];
  certificados: TechnicianProfessionalCertificate[];
}
