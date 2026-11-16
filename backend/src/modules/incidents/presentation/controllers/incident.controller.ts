import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { asyncHandler } from '@shared/presentation/middlewares/async.handler';
import { AuthenticatedRequest } from '@shared/presentation/middlewares/auth.middleware';
import { IncidentRepository } from '../../infrastructure/repositories/incident.repository';
import { createIncidentSchema } from '../../application/dtos/incident.dto';
import { fileUrl } from '@shared/presentation/middlewares/upload.middleware';
import { BadRequestError } from '@shared/domain/errors/http.error';

const incidentRepository = new IncidentRepository();

function parseWith<T>(schema: { parse: (data: unknown) => T }, data: unknown): T {
  try {
    return schema.parse(data);
  } catch (err) {
    if (err instanceof ZodError) {
      const detalle = err.issues.map(i => `${i.path.join('.') || 'body'}: ${i.message}`).join(' | ');
      throw new BadRequestError(`Validación fallida → ${detalle}`);
    }
    throw err;
  }
}

export const createIncident = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(createIncidentSchema, req.body);
  const file = req.file as Express.Multer.File | undefined;
  const evidenciaUrl = file
    ? fileUrl(file.destination.split(/[\\/]/).slice(-1)[0], file.filename)
    : undefined;

  const incidencia = await incidentRepository.crear({
    denunciante_id: req.user!.id,
    denunciado_id: dto.denunciado_id,
    solicitud_id: dto.solicitud_id,
    tipo_incidencia: dto.tipo_incidencia,
    descripcion: dto.descripcion,
    evidencia_url: evidenciaUrl,
  });

  res.status(201).json({
    ...incidencia,
    message: 'Incidencia reportada. El equipo de J&P la revisará y te notificará la resolución.',
  });
});

export const getMyIncidents = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const incidencias = await incidentRepository.getMisIncidencias(req.user!.id);
  res.json({ incidencias });
});
