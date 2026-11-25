import bcrypt from 'bcryptjs';
import { ITechnicianRepository } from '../../domain/interfaces/technician-repository.interface';
import { UpsertTarifaDto, UploadCertificateDto, CreateInternalTechnicianDto, UpdateInternalTechnicianDto } from '../dtos/technician.dto';
import {
  TarifaTecnico,
  TecnicoStats,
  TechnicianProfessionalProfile,
} from '../../domain/entities/technician.entity';
import { BadRequestError } from '@shared/domain/errors/http.error';
import { fileUrl } from '@shared/presentation/middlewares/upload.middleware';

export class GetTarifasUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}
  async execute(usuarioId: number): Promise<TarifaTecnico[]> {
    return this.technicianRepository.getTarifas(usuarioId);
  }
}

export class UpsertTarifaUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}
  async execute(usuarioId: number, dto: UpsertTarifaDto): Promise<TarifaTecnico> {
    return this.technicianRepository.upsertTarifa(usuarioId, dto);
  }
}

export class UploadCertificateUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}
  async execute(usuarioId: number, dto: UploadCertificateDto, file?: Express.Multer.File): Promise<{ id: number; message: string }> {
    const documentoUrl = file
      ? fileUrl(file.destination.split(/[\\/]/).slice(-1)[0], file.filename)
      : ((dto as any).documento_url ?? 'pendiente-de-carga');

    const result = await this.technicianRepository.addCertificate(usuarioId, {
      titulo: dto.titulo,
      institucion: dto.institucion,
      nivel_prestigio: dto.nivel_prestigio,
      documento_url: documentoUrl,
      fecha_emision: dto.fecha_emision,
    });

    return {
      id: result.id,
      message: 'Certificado cargado. Queda pendiente de revisión del administrador.',
    };
  }
}

export class GetTechnicianStatsUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}
  async execute(usuarioId: number): Promise<TecnicoStats> {
    return this.technicianRepository.getStats(usuarioId);
  }
}

/** SPEC-QA-WEB-002 / RF-01: perfil profesional del técnico autenticado. */
export class GetProfessionalProfileUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}
  async execute(usuarioId: number): Promise<TechnicianProfessionalProfile> {
    return this.technicianRepository.getProfessionalProfile(usuarioId);
  }
}

export class GetBranchTeamUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}
  async execute(sucursalUsuarioId: number): Promise<any[]> {
    return this.technicianRepository.getBranchTeam(sucursalUsuarioId);
  }
}

export class CreateInternalTechnicianUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}
  async execute(sucursalUsuarioId: number, dto: CreateInternalTechnicianDto) {
    if (
      dto.nivel_prestigio_academico === 'EMPIRICO_SIN_CERTIFICADO' &&
      (dto.explicacion_experiencia || '').trim().length < 20
    ) {
      throw new BadRequestError('Debes justificar la experiencia del técnico con al menos 20 caracteres.');
    }
    const hashedClave = await bcrypt.hash(dto.clave, 10);
    return this.technicianRepository.createInternalTechnician(sucursalUsuarioId, {
      ...dto,
      clave: hashedClave,
    });
  }
}

export class UpdateInternalTechnicianUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}
  async execute(sucursalUsuarioId: number, tecnicoUsuarioId: number, dto: UpdateInternalTechnicianDto) {
    const tieneAlgunCampo = Object.values(dto).some((v) => v !== undefined);
    if (!tieneAlgunCampo) {
      throw new BadRequestError('Envía al menos un campo para actualizar.');
    }
    if (
      dto.nivel_prestigio_academico === 'EMPIRICO_SIN_CERTIFICADO' &&
      (dto.explicacion_experiencia || '').trim().length < 20
    ) {
      throw new BadRequestError('Debes justificar la experiencia del técnico con al menos 20 caracteres.');
    }
    await this.technicianRepository.updateInternalTechnician(sucursalUsuarioId, tecnicoUsuarioId, dto);
    return { message: 'Técnico actualizado correctamente.' };
  }
}

export class DeleteInternalTechnicianUseCase {
  constructor(private technicianRepository: ITechnicianRepository) {}
  async execute(sucursalUsuarioId: number, tecnicoUsuarioId: number) {
    await this.technicianRepository.deleteInternalTechnician(sucursalUsuarioId, tecnicoUsuarioId);
    return { message: 'Técnico dado de baja. Puedes crearlo de nuevo cuando lo necesites.' };
  }
}
