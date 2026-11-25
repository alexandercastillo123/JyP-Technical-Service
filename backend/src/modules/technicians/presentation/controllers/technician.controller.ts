import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { asyncHandler } from '@shared/presentation/middlewares/async.handler';
import { AuthenticatedRequest } from '@shared/presentation/middlewares/auth.middleware';
import { TechnicianRepository } from '../../infrastructure/repositories/technician.repository';
import { GetNearbyTechniciansUseCase } from '../../application/use-cases/get-nearby-technicians.usecase';
import { SendOfferUseCase } from '../../application/use-cases/send-offer.usecase';
import { GetOffersUseCase } from '../../application/use-cases/get-offers.usecase';
import { AcceptOfferUseCase } from '../../application/use-cases/accept-offer.usecase';
import { UpdateLocationUseCase } from '../../application/use-cases/update-location.usecase';
import { ToggleAvailabilityUseCase } from '../../application/use-cases/toggle-availability.usecase';
import { GetMarketplaceLeadsUseCase } from '../../application/use-cases/get-marketplace-leads.usecase';
import {
  GetTarifasUseCase,
  UpsertTarifaUseCase,
  UploadCertificateUseCase,
  GetTechnicianStatsUseCase,
  GetProfessionalProfileUseCase,
  CreateInternalTechnicianUseCase,
  GetBranchTeamUseCase,
  UpdateInternalTechnicianUseCase,
  DeleteInternalTechnicianUseCase,
} from '../../application/use-cases/technician-profile.usecases';
import { AssignInternalTechnicianUseCase } from '../../application/use-cases/assign-internal-technician.usecase';
import {
  sendOfferSchema,
  upsertTarifaSchema,
  uploadCertificateSchema,
  createInternalTechnicianSchema,
  assignInternalTechnicianSchema,
  updateInternalTechnicianSchema,
} from '../../application/dtos/technician.dto';
import { uploadCertificado } from '@shared/presentation/middlewares/upload.middleware';
import { BadRequestError } from '@shared/domain/errors/http.error';

const technicianRepository = new TechnicianRepository();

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

export const getNearbyTechnicians = asyncHandler(async (req: Request, res: Response) => {
  const tecnicos = await new GetNearbyTechniciansUseCase(technicianRepository).execute(
    Number(req.query.latitud || -12.0464),
    Number(req.query.longitud || -77.0428),
    req.query.categoria_id ? Number(req.query.categoria_id) : undefined
  );
  res.json({ tecnicos });
});

export const sendOffer = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(sendOfferSchema, req.body);
  const oferta = await new SendOfferUseCase(technicianRepository).execute(req.user!, dto);
  res.status(201).json(oferta);
});

export const getOffers = asyncHandler(async (req: Request, res: Response) => {
  const ofertas = await new GetOffersUseCase(technicianRepository).execute(Number(req.params.id));
  res.json({ ofertas });
});

export const acceptOffer = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const result = await new AcceptOfferUseCase(technicianRepository).execute(req.user!, Number(req.params.id));
  res.json({
    solicitud_servicio_id: result.solicitud_servicio_id,
    chat_sala_id: result.chat_sala_id,
    precio_final: result.precio_final,
    chat_habilitado: true,
    message: 'Oferta aceptada con éxito. El chat en tiempo real se ha desbloqueado.',
  });
});

export const updateLocation = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { latitud, longitud } = req.body;
  if (latitud === undefined || longitud === undefined) {
    throw new BadRequestError('latitud y longitud son requeridos.');
  }
  const result = await new UpdateLocationUseCase(technicianRepository).execute(
    req.user!.id,
    Number(latitud),
    Number(longitud)
  );
  res.json({ ...result, message: 'Ubicación actualizada en tiempo real.' });
});

export const toggleAvailability = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { disponible } = req.body;
  const result = await new ToggleAvailabilityUseCase(technicianRepository).execute(
    req.user!.id,
    Boolean(disponible)
  );
  res.json({ ...result, message: 'Disponibilidad actualizada.' });
});

export const getMarketplaceLeads = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const leads = await new GetMarketplaceLeadsUseCase(technicianRepository).execute(req.user!.id);
  res.json({ leads });
});

export const getTarifas = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const tarifas = await new GetTarifasUseCase(technicianRepository).execute(req.user!.id);
  res.json({ tarifas });
});

export const upsertTarifa = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(upsertTarifaSchema, req.body);
  const tarifa = await new UpsertTarifaUseCase(technicianRepository).execute(req.user!.id, dto);
  res.status(201).json(tarifa);
});

export const uploadCertificate = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(uploadCertificateSchema, req.body);
  const file = req.file as Express.Multer.File | undefined;
  const result = await new UploadCertificateUseCase(technicianRepository).execute(req.user!.id, dto, file);
  res.status(201).json(result);
});

export const getStats = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const stats = await new GetTechnicianStatsUseCase(technicianRepository).execute(req.user!.id);
  res.json(stats);
});

export const getProfessionalProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const profile = await new GetProfessionalProfileUseCase(technicianRepository).execute(req.user!.id);
  res.json(profile);
});

export const createInternalTechnician = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(createInternalTechnicianSchema, req.body);
  const result = await new CreateInternalTechnicianUseCase(technicianRepository).execute(req.user!.id, dto);
  res.status(201).json({
    message: 'Técnico interno creado. Solo recibirá trabajos asignados por tu sucursal.',
    ...result,
  });
});

export const getBranchTeam = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const equipo = await new GetBranchTeamUseCase(technicianRepository).execute(req.user!.id);
  res.json({ equipo });
});

export const updateInternalTechnician = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(updateInternalTechnicianSchema, req.body);
  const result = await new UpdateInternalTechnicianUseCase(technicianRepository).execute(
    req.user!.id,
    Number(req.params.usuarioId),
    dto
  );
  res.json(result);
});

export const deleteInternalTechnician = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const result = await new DeleteInternalTechnicianUseCase(technicianRepository).execute(
    req.user!.id,
    Number(req.params.usuarioId)
  );
  res.json(result);
});

export const assignInternalTechnician = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(assignInternalTechnicianSchema, req.body);
  const result = await new AssignInternalTechnicianUseCase(technicianRepository).execute(
    req.user!,
    dto.solicitud_servicio_id,
    dto.tecnico_usuario_id
  );
  res.json({
    ...result,
    chat_habilitado: true,
    message: 'Técnico interno asignado. El chat en tiempo real se ha desbloqueado.',
  });
});
