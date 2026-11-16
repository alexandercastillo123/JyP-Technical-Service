import { z } from 'zod';

export const estimatePriceQuerySchema = z.object({
  categoria_id: z.coerce.number().int().positive(),
  especialidad_id: z.coerce.number().int().positive().optional(),
  prioridad: z.enum(['BAJA', 'NORMAL', 'ALTA', 'URGENTE']).default('NORMAL'),
  latitud: z.coerce.number().min(-90).max(90).optional(),
  longitud: z.coerce.number().min(-180).max(180).optional(),
});
export type EstimatePriceQueryDto = z.infer<typeof estimatePriceQuerySchema>;

/** Catálogo fijo de franjas horarias de la agenda (inicio de cada franja en horas, formato 24h). */
export const FRANJAS_HORARIAS = [
  '09:00 AM - 11:00 AM',
  '11:00 AM - 01:00 PM',
  '02:00 PM - 04:00 PM',
  '04:00 PM - 06:00 PM',
  '06:00 PM - 08:00 PM',
] as const;
export type FranjaHoraria = (typeof FRANJAS_HORARIAS)[number];

const fechaProgramadaSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'fecha_programada debe tener formato YYYY-MM-DD.')
  .refine((v) => !Number.isNaN(Date.parse(v)), 'fecha_programada inválida.')
  .refine((v) => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    return Date.parse(v) >= hoy.getTime();
  }, 'fecha_programada no puede ser una fecha pasada.')
  .refine((v) => {
    const max = new Date();
    max.setHours(0, 0, 0, 0);
    max.setDate(max.getDate() + 30);
    return Date.parse(v) <= max.getTime();
  }, 'fecha_programada no puede superar los 30 días de anticipación.');

export const createServiceSchema = z.object({
  categoria_id: z.number().int().positive(),
  especialidad_id: z.number().int().positive().optional(),
  sucursal_id: z.number().int().positive().optional(),
  ubicacion_id: z.number().int().positive().optional(),
  titulo: z.string().min(3).max(150).optional(),
  descripcion: z.string().min(10, 'Describe la avería con al menos 10 caracteres.').max(5000),
  dispositivo_tipo: z.string().max(60).optional(),
  dispositivo_marca_modelo: z.string().max(100).optional(),
  prioridad: z.enum(['BAJA', 'NORMAL', 'ALTA', 'URGENTE']).default('NORMAL'),
  latitud: z.number().min(-90).max(90).optional(),
  longitud: z.number().min(-180).max(180).optional(),
  direccion_texto: z.string().max(255).optional(),
  distrito: z.string().max(100).optional(),
  modalidad: z.enum(['DOMICILIO', 'TALLER_SUCURSAL']).default('DOMICILIO'),
  franja_horaria: z.enum(FRANJAS_HORARIAS).optional(),
  fecha_programada: fechaProgramadaSchema.optional(),
  notas_tecnicas: z.string().max(1000).optional(),
  presupuesto_cliente: z.number().positive().optional(),
  fecha_solicitud: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'fecha_solicitud inválida.'),
  turno_hora_solicitud: z.enum(['TEMPRANO', 'TARDE', 'NOCHE']).default('TEMPRANO'),
  imagenes: z.array(z.string()).max(5).optional(),
});
export type CreateServiceDto = z.infer<typeof createServiceSchema>;

export const advanceStateSchema = z.object({
  nuevo_estado: z.enum([
    'EN_CAMINO', 'EN_PUNTO', 'EN_DIAGNOSTICO', 'EN_PROGRESO', 'COMPLETADO', 'CANCELADO', 'ANULADO',
  ]),
  confirmado_por: z.enum(['cliente', 'tecnico']).optional(),
  confirmacion_penalizacion: z.boolean().optional(),
  motivo: z.string().optional(),
  motivo_cancelacion_codigo: z.enum([
    'DEMORA_TECNICO', 'CANCELACION_CLIENTE', 'PRECIO_NO_RESPETADO', 'NO_SE_PRESENTO', 'PROBLEMA_TECNICO', 'OTRO',
  ]).optional(),
});
export type AdvanceStateDto = z.infer<typeof advanceStateSchema>;

export const cancelServiceSchema = z.object({
  motivo: z.string().min(10, 'El motivo debe tener al menos 10 caracteres.'),
  confirmacion_penalizacion: z.boolean(),
  motivo_cancelacion_codigo: z.enum([
    'DEMORA_TECNICO', 'CANCELACION_CLIENTE', 'PRECIO_NO_RESPETADO', 'NO_SE_PRESENTO', 'PROBLEMA_TECNICO', 'OTRO',
  ]).optional(),
});
export type CancelServiceDto = z.infer<typeof cancelServiceSchema>;

export const createUbicacionSchema = z.object({
  etiqueta: z.string().min(2).max(60),
  direccion: z.string().min(5).max(255),
  distrito: z.string().max(100).optional(),
  referencia: z.string().max(255).optional(),
  latitud: z.number().min(-90).max(90).optional(),
  longitud: z.number().min(-180).max(180).optional(),
  es_principal: z.boolean().optional(),
});
export type CreateUbicacionDto = z.infer<typeof createUbicacionSchema>;
