export type UserRole = 'cliente' | 'tecnico' | 'sucursal' | 'admin';

export type NivelPrestigio = 'ALTO_PRESTIGIO' | 'OTRO_INSTITUTO' | 'EMPIRICO_SIN_CERTIFICADO';
export type EstadoRevision = 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
export type TipoVinculo = 'INDEPENDIENTE' | 'EMPLEADO_SUCURSAL';

export interface Usuario {
  id: number;
  correo: string;
  clave: string;
  rol: UserRole;
  nombre_completo: string;
  f_nacimiento: Date;
  telefono: string;
  direccion?: string;
  distrito?: string;
  tipo_di: string;
  documento_entidad: string;
  foto_di_frontal_url?: string;
  foto_di_dorsal_url?: string;
  avatar_url?: string;
  modo_oscuro?: boolean;
  calificacion_promedio?: number;
  total_calificaciones?: number;
  total_cancelaciones?: number;
  puntos_penalizacion?: number;
  latitud?: number;
  longitud?: number;
  es_verificado: boolean;
  estado_revision_admin: EstadoRevision;
  motivo_rechazo_admin?: string;
  creado_en: Date;
  estado: boolean;
}

export interface Cliente {
  id: number;
  usuario_id: number;
}

export interface Tecnico {
  id: number;
  usuario_id: number;
  Sucursal_id?: number;
  tipo_vinculo?: TipoVinculo;
  nivel_prestigio_academico?: NivelPrestigio;
  explicacion_experiencia?: string;
  disponible?: boolean;
  radio_cobertura_km?: number;
  saldo_billetera?: number;
}

export interface CertificadoTecnico {
  id: number;
  tecnico_id: number;
  titulo: string;
  institucion: string;
  nivel_prestigio: 'ALTO_PRESTIGIO' | 'OTRO_INSTITUTO';
  documento_url: string;
  estado_revision: EstadoRevision;
  motivo_rechazo?: string;
}

export interface CodigoValidacion {
  id: number;
  usuario_id: number;
  codigo: string;
  tipo: 'REGISTRO' | 'RECUPERAR_CLAVE';
  expiracion: Date;
  es_valido: boolean;
}

export interface UsuarioConPerfil extends Usuario {
  cliente?: Cliente;
  tecnico?: Tecnico;
  especialidades?: Array<{
    id: number;
    nombre: string;
    categoria_id: number;
    experiencia_anios: number;
    precio_base_tecnico?: number;
  }>;
}
