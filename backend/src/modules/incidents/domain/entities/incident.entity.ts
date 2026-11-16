export type TipoIncidencia =
  | 'ACOSO'
  | 'PRECIO_ABUSIVO'
  | 'NO_SE_PRESENTO'
  | 'DANOS_EQUIPO'
  | 'LENGUAJE_INAPROPIADO'
  | 'OTRO';

export type EstadoIncidencia = 'PENDIENTE' | 'EN_REVISION' | 'RESUELTO' | 'SANCIONADO' | 'DESESTIMADO';

export interface ReporteIncidencia {
  id: number;
  denunciante_id: number;
  denunciado_id: number;
  denunciante_nombre?: string;
  denunciado_nombre?: string;
  solicitud_id?: number;
  tipo_incidencia: TipoIncidencia;
  descripcion: string;
  evidencia_url?: string;
  estado_resolucion: EstadoIncidencia;
  resolucion_admin?: string;
  creado_en: Date;
}
