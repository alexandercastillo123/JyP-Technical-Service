import { ReporteIncidencia, EstadoIncidencia } from '../entities/incident.entity';

export interface IIncidentRepository {
  crear(data: {
    denunciante_id: number;
    denunciado_id: number;
    solicitud_id?: number;
    tipo_incidencia: string;
    descripcion: string;
    evidencia_url?: string;
  }): Promise<ReporteIncidencia>;
  getMisIncidencias(usuario_id: number): Promise<ReporteIncidencia[]>;
  getBandejaAdmin(estado?: EstadoIncidencia): Promise<ReporteIncidencia[]>;
  resolver(id: number, admin_id: number, estado: 'RESUELTO' | 'SANCIONADO' | 'DESESTIMADO', resolucion: string, sancionPuntos?: number): Promise<ReporteIncidencia>;
}
