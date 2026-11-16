export interface AdminTechnicianSummary {
  tecnico_id: number;
  usuario_id: number;
  nombre_completo: string;
  correo: string;
  telefono: string;
  documento_entidad: string;
  tipo_vinculo: 'INDEPENDIENTE' | 'EMPLEADO_SUCURSAL';
  nivel_prestigio_academico: 'ALTO_PRESTIGIO' | 'OTRO_INSTITUTO' | 'EMPIRICO_SIN_CERTIFICADO';
  explicacion_experiencia?: string;
  es_verificado: boolean;
  estado_revision_admin: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
  foto_di_frontal_url?: string;
  foto_di_dorsal_url?: string;
  calificacion_promedio: number;
  total_calificaciones: number;
  total_cancelaciones: number;
  saldo_billetera: number;
  comision_pendiente: number;
  nombre_sucursal_adscrita?: string | null;
  total_certificados_aprobados: number;
  certificados_por_revisar: number;
  certificados?: Array<{
    id: number;
    titulo: string;
    institucion: string;
    nivel_prestigio: string;
    documento_url: string;
    estado_revision: string;
    motivo_rechazo?: string;
  }>;
}

export interface AdminBranchSummary {
  id: number;
  nombre: string;
  tipo_sucursal: 'PROPIA_JYP' | 'EXTERNA';
  ruc?: string;
  direccion: string;
  distrito: string;
  telefono: string;
  horario_atencion: string;
  latitud: number;
  longitud: number;
  calificacion: number;
  foto_fachada_url?: string;
  licencia_funcionamiento_url?: string;
  estado_aprobacion: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
  motivo_rechazo?: string;
  esta_abierta: boolean;
  creado_en: Date;
}

export interface AdminCancellationRecord {
  solicitud_id: number;
  categoria: string;
  cliente_nombre: string;
  tecnico_nombre?: string;
  motivo_cancelacion: string;
  cancelado_por_rol: string;
  fecha_cancelacion: Date;
  penalizacion_estrellas: number;
}

export interface AdminMetrics {
  total_usuarios: number;
  total_tecnicos: number;
  total_tecnicos_pendientes: number;
  total_sucursales: number;
  total_solicitudes: number;
  solicitudes_completadas: number;
  solicitudes_canceladas: number;
  tasa_completadas_porcentaje: number;
  ingreso_bruto_servicios: number;
  comision_plataforma: number;
  categorias_mas_demandadas: Array<{
    categoria: string;
    total_solicitudes: number;
    completados: number;
    cancelados: number;
    precio_promedio: number;
  }>;
}
