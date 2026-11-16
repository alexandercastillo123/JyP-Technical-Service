import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { asyncHandler } from '@shared/presentation/middlewares/async.handler';
import { AuthenticatedRequest } from '@shared/presentation/middlewares/auth.middleware';
import { AuthRepository } from '../../infrastructure/repositories/auth.repository';
import { LoginUseCase } from '../../application/use-cases/login.usecase';
import { RegisterClientUseCase } from '../../application/use-cases/register-client.usecase';
import { RegisterTechnicianUseCase } from '../../application/use-cases/register-technician.usecase';
import { RegisterSucursalUseCase } from '../../application/use-cases/register-sucursal.usecase';
import { VerifyCodeUseCase } from '../../application/use-cases/verify-code.usecase';
import { ForgotPasswordUseCase } from '../../application/use-cases/forgot-password.usecase';
import { ResetPasswordUseCase } from '../../application/use-cases/reset-password.usecase';
import { GetProfileUseCase } from '../../application/use-cases/get-profile.usecase';
import {
  loginSchema,
  registerClientSchema,
  registerTechnicianSchema,
  registerSucursalSchema,
  verifyCodeSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
} from '../../application/dtos/auth.dto';
import { fileUrl } from '@shared/presentation/middlewares/upload.middleware';
import { BadRequestError } from '@shared/domain/errors/http.error';

const authRepository = new AuthRepository();

/** Convierte los archivos Multer a URLs (`<fieldname>_url`) y los fusiona con los campos JSON. */
function mergedFiles<T extends Record<string, any>>(body: T, files?: Express.Multer.File[] | { [fieldname: string]: Express.Multer.File[] }): T {
  const map: Record<string, string> = {};
  // Ojo: los fieldnames multipart son p. ej. "foto_di_frontal" y el DTO espera
  // "foto_di_frontal_url"; sin el sufijo las fotos nunca llegaban al schema (F-17).
  const push = (f: Express.Multer.File) => { map[`${f.fieldname}_url`] = fileUrl(f.destination.split(/[\\/]/).slice(-1)[0], f.filename); };
  if (Array.isArray(files)) files.forEach(push);
  else if (files) Object.values(files).forEach(list => list.forEach(push));
  return { ...body, ...map };
}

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

export const login = asyncHandler(async (req: Request, res: Response) => {
  const dto = parseWith(loginSchema, req.body);
  const result = await new LoginUseCase(authRepository).execute(dto);
  res.json(result);
});

export const registerClient = asyncHandler(async (req: Request, res: Response) => {
  const data = mergedFiles(req.body, req.files as Express.Multer.File[]);
  const dto = parseWith(registerClientSchema, data);
  const result = await new RegisterClientUseCase(authRepository).execute(dto);
  res.status(201).json(result);
});

export const registerTechnician = asyncHandler(async (req: Request, res: Response) => {
  const data = mergedFiles(req.body, req.files as Express.Multer.File[]);

  // El certificado puede venir como archivo (certificado_url), como objeto JSON
  // o como campo multipart con JSON serializado (string).
  if (typeof data.certificado === 'string') {
    try {
      data.certificado = JSON.parse(data.certificado);
    } catch {
      delete data.certificado;
    }
  }
  if (data.certificado_url && !data.certificado) {
    data.certificado = {
      titulo: data.certificado_titulo || 'Certificado de experiencia',
      institucion: data.certificado_institucion || 'Instituto no especificado',
      nivel_prestigio: data.nivel_prestigio === 'EMPIRICO_SIN_CERTIFICADO' ? 'OTRO_INSTITUTO' : (data.nivel_prestigio || 'ALTO_PRESTIGIO'),
      documento_url: data.certificado_url,
      fecha_emision: data.certificado_fecha_emision,
    };
  }
  if (typeof data.especialidades === 'string') {
    data.especialidades = data.especialidades.split(',').map((s: string) => Number(s.trim())).filter(Boolean);
  }

  const dto = parseWith(registerTechnicianSchema, data);
  const result = await new RegisterTechnicianUseCase(authRepository).execute(dto);
  res.status(201).json(result);
});

export const registerSucursal = asyncHandler(async (req: Request, res: Response) => {
  const data = mergedFiles(req.body, req.files as Express.Multer.File[]);
  const dto = parseWith(registerSucursalSchema, {
    ...data,
    latitud: data.latitud !== undefined ? Number(data.latitud) : undefined,
    longitud: data.longitud !== undefined ? Number(data.longitud) : undefined,
  });
  const result = await new RegisterSucursalUseCase(authRepository).execute(dto);
  res.status(201).json(result);
});

export const verifyCode = asyncHandler(async (req: Request, res: Response) => {
  const dto = parseWith(verifyCodeSchema, req.body);
  const result = await new VerifyCodeUseCase(authRepository).execute(dto);
  res.json(result);
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const dto = parseWith(forgotPasswordSchema, req.body);
  const result = await new ForgotPasswordUseCase(authRepository).execute(dto);
  res.json(result);
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const dto = parseWith(resetPasswordSchema, req.body);
  const result = await new ResetPasswordUseCase(authRepository).execute(dto);
  res.json(result);
});

export const getProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const usuario = await new GetProfileUseCase(authRepository).execute(req.user!.id);
  res.json(usuario);
});

export const toggleDarkMode = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const modoOscuro = Boolean(req.body.modo_oscuro);
  const result = await authRepository.toggleDarkMode(req.user!.id, modoOscuro);
  res.json({ modo_oscuro: result, message: 'Preferencia de tema actualizada.' });
});

export const updateLocation = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { latitud, longitud } = req.body;
  await authRepository.updateUserLocation(req.user!.id, Number(latitud), Number(longitud));
  res.json({ latitud: Number(latitud), longitud: Number(longitud), message: 'Ubicación actualizada.' });
});

export const updateProfile = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const data = mergedFiles(req.body, req.files as Express.Multer.File[]);
  const dto = parseWith(updateProfileSchema, data);
  const usuario = await authRepository.updateProfile(req.user!.id, dto);
  const { clave, ...seguro } = usuario as any;
  res.json(seguro);
});
