import { RowDataPacket } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import { IServiceRepository } from '../../domain/interfaces/service-repository.interface';
import { SolicitudServicioConDetalle } from '../../domain/entities/service-request.entity';

export class GetMyServicesUseCase {
  constructor(private serviceRepository: IServiceRepository) {}

  async execute(usuarioId: number): Promise<SolicitudServicioConDetalle[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Cliente WHERE Usuario_id = ?',
      [usuarioId]
    );
    if (rows.length === 0) return [];
    return this.serviceRepository.getMySolicitudes(rows[0].id);
  }
}

export class GetTechnicianServicesUseCase {
  constructor(private serviceRepository: IServiceRepository) {}

  async execute(usuarioId: number): Promise<SolicitudServicioConDetalle[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Tecnico WHERE Usuario_id = ?',
      [usuarioId]
    );
    if (rows.length === 0) return [];
    return this.serviceRepository.getTecnicoSolicitudes(rows[0].id);
  }
}

export class GetBranchServicesUseCase {
  constructor(private serviceRepository: IServiceRepository) {}

  async execute(usuarioId: number): Promise<SolicitudServicioConDetalle[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Sucursal WHERE Usuario_id = ?',
      [usuarioId]
    );
    if (rows.length === 0) return [];
    return this.serviceRepository.getSucursalSolicitudes(rows[0].id);
  }
}
