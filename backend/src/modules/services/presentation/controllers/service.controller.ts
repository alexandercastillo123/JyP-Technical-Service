import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { asyncHandler } from '@shared/presentation/middlewares/async.handler';
import { AuthenticatedRequest } from '@shared/presentation/middlewares/auth.middleware';
import { ServiceRepository } from '../../infrastructure/repositories/service.repository';
import { GetCategoriesUseCase, GetEspecialidadesUseCase } from '../../application/use-cases/get-categories.usecase';
import { CreateServiceUseCase } from '../../application/use-cases/create-service.usecase';
import { GetMyServicesUseCase, GetTechnicianServicesUseCase, GetBranchServicesUseCase } from '../../application/use-cases/get-my-services.usecase';
import { GetMyUbicacionesUseCase, CreateUbicacionUseCase } from '../../application/use-cases/ubicaciones.usecase';
import { GetServiceByIdUseCase } from '../../application/use-cases/get-service-by-id.usecase';
import { AdvanceStateUseCase } from '../../application/use-cases/advance-state.usecase';
import { EstimatePriceUseCase } from '../../application/use-cases/estimate-price.usecase';
import { AddServiceImagesUseCase } from '../../application/use-cases/add-service-images.usecase';
import {
  estimatePriceQuerySchema,
  createServiceSchema,
  advanceStateSchema,
  cancelServiceSchema,
  createUbicacionSchema,
} from '../../application/dtos/service.dto';
import { uploadSolicitud } from '@shared/presentation/middlewares/upload.middleware';
import { BadRequestError } from '@shared/domain/errors/http.error';

const serviceRepository = new ServiceRepository();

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

export const getCategories = asyncHandler(async (_req: Request, res: Response) => {
  const result = await new GetCategoriesUseCase(serviceRepository).execute();
  res.json(result);
});

export const getEspecialidades = asyncHandler(async (req: Request, res: Response) => {
  const categoriaId = req.query.categoria_id ? Number(req.query.categoria_id) : undefined;
  const result = await new GetEspecialidadesUseCase(serviceRepository).execute(categoriaId);
  res.json(result);
});

export const estimatePrice = asyncHandler(async (req: Request, res: Response) => {
  const dto = parseWith(estimatePriceQuerySchema, req.query);
  const estimacion = await new EstimatePriceUseCase(serviceRepository).execute(dto);
  res.json(estimacion);
});

export const createService = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(createServiceSchema, req.body);
  const solicitud = await new CreateServiceUseCase(serviceRepository).execute(req.user!.id, dto);
  res.status(201).json(solicitud);
});

export const getMyServices = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const solicitudes = await new GetMyServicesUseCase(serviceRepository).execute(req.user!.id);
  res.json({ solicitudes });
});

export const getMyUbicaciones = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const ubicaciones = await new GetMyUbicacionesUseCase(serviceRepository).execute(req.user!.id);
  res.json({ ubicaciones });
});

export const createUbicacion = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(createUbicacionSchema, req.body);
  const ubicacion = await new CreateUbicacionUseCase(serviceRepository).execute(req.user!.id, dto);
  res.status(201).json({ ubicacion });
});

export const getTechnicianServices = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const solicitudes = await new GetTechnicianServicesUseCase(serviceRepository).execute(req.user!.id);
  res.json({ solicitudes });
});

export const getBranchServices = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const solicitudes = await new GetBranchServicesUseCase(serviceRepository).execute(req.user!.id);
  res.json({ solicitudes });
});

export const getServiceById = asyncHandler(async (req: Request, res: Response) => {
  const solicitud = await new GetServiceByIdUseCase(serviceRepository).execute(Number(req.params.id));
  res.json(solicitud);
});

export const updateServiceStatus = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(advanceStateSchema, req.body);
  const solicitud = await new AdvanceStateUseCase(serviceRepository).execute(
    req.user!,
    Number(req.params.id),
    dto
  );
  res.json(solicitud);
});

export const cancelService = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(cancelServiceSchema, req.body);
  const solicitud = await new AdvanceStateUseCase(serviceRepository).execute(req.user!, Number(req.params.id), {
    nuevo_estado: 'CANCELADO',
    motivo: dto.motivo,
    confirmacion_penalizacion: dto.confirmacion_penalizacion,
    motivo_cancelacion_codigo: dto.motivo_cancelacion_codigo,
  });
  res.json(solicitud);
});

export const finalizeService = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const solicitud = await new AdvanceStateUseCase(serviceRepository).execute(req.user!, Number(req.params.id), {
    nuevo_estado: 'COMPLETADO',
  });
  res.json(solicitud);
});

export const addServiceImages = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const files = (req.files as Express.Multer.File[]) || [];
  if (files.length === 0) {
    throw new BadRequestError('Adjunta al menos una imagen (campo "imagenes").');
  }
  const resultado = await new AddServiceImagesUseCase(serviceRepository).execute(
    req.user!.id,
    Number(req.params.id),
    files
  );
  res.status(201).json(resultado);
});
