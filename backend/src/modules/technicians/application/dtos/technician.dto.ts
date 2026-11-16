import { z } from 'zod';

export const sendOfferSchema = z.object({
  solicitud_servicio_id: z.number().int().positive(),
  descripcion_oferta: z.string().min(10, 'Describe tu propuesta (mín. 10 caracteres).').max(2000),
  precio_oferta: z.number().positive('El precio debe ser mayor a 0.'),
  es_contrapropuesta: z.boolean().optional(),
  tiempo_estimado_llegada: z.string().max(60).optional(),
});
export type SendOfferDto = z.infer<typeof sendOfferSchema>;

export const upsertTarifaSchema = z.object({
  especialidad_id: z.number().int().positive(),
  precio_base_tecnico: z.number().positive(),
  tiempo_estimado_minutos: z.number().int().positive().max(1440).default(60),
  anios_experiencia: z.number().int().min(0).max(70).default(1),
});
export type UpsertTarifaDto = z.infer<typeof upsertTarifaSchema>;

export const uploadCertificateSchema = z.object({
  titulo: z.string().min(3).max(150),
  institucion: z.string().min(2).max(150),
  nivel_prestigio: z.enum(['ALTO_PRESTIGIO', 'OTRO_INSTITUTO']).default('ALTO_PRESTIGIO'),
  fecha_emision: z.string().optional(),
});
export type UploadCertificateDto = z.infer<typeof uploadCertificateSchema>;

export const createInternalTechnicianSchema = z.object({
  nombre_completo: z.string().min(3).max(120),
  correo: z.string().email(),
  clave: z.string().min(6).max(72),
  telefono: z.string().min(6).max(20),
  documento_entidad: z.string().min(6).max(20),
  nivel_prestigio_academico: z.enum(['ALTO_PRESTIGIO', 'OTRO_INSTITUTO', 'EMPIRICO_SIN_CERTIFICADO']).default('EMPIRICO_SIN_CERTIFICADO'),
  explicacion_experiencia: z.string().optional(),
});
export type CreateInternalTechnicianDto = z.infer<typeof createInternalTechnicianSchema>;

export const assignInternalTechnicianSchema = z.object({
  solicitud_servicio_id: z.number().int().positive(),
  tecnico_usuario_id: z.number().int().positive(),
});
export type AssignInternalTechnicianDto = z.infer<typeof assignInternalTechnicianSchema>;

export const updateInternalTechnicianSchema = z.object({
  nombre_completo: z.string().min(3).max(120).optional(),
  telefono: z.string().min(6).max(20).optional(),
  documento_entidad: z.string().min(6).max(20).optional(),
  nivel_prestigio_academico: z.enum(['ALTO_PRESTIGIO', 'OTRO_INSTITUTO', 'EMPIRICO_SIN_CERTIFICADO']).optional(),
  explicacion_experiencia: z.string().optional(),
  disponible: z.boolean().optional(),
});
export type UpdateInternalTechnicianDto = z.infer<typeof updateInternalTechnicianSchema>;
