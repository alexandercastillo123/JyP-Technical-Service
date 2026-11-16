import { z } from 'zod';

export const createRatingSchema = z.object({
  tipo_resena: z.enum(['SERVICIO', 'SUCURSAL', 'PRODUCTO']).default('SERVICIO'),
  solicitud_id: z.number().int().positive().optional(),
  sucursal_id: z.number().int().positive().optional(),
  producto_id: z.number().int().positive().optional(),
  para_usuario_id: z.number().int().positive().optional(),
  calificacion: z.number().int().min(1, 'Mínimo 1 estrella.').max(5, 'Máximo 5 estrellas.'),
  comentario: z.string().max(1000).optional(),
  etiqueta_ids: z.array(z.number().int().positive()).max(6).optional(),
}).refine(
  (d) =>
    (d.tipo_resena === 'SERVICIO' && !!d.solicitud_id) ||
    (d.tipo_resena === 'SUCURSAL' && !!d.sucursal_id) ||
    (d.tipo_resena === 'PRODUCTO' && !!d.producto_id),
  { message: 'SERVICIO requiere solicitud_id, SUCURSAL requiere sucursal_id, PRODUCTO requiere producto_id.' }
);
export type CreateRatingDto = z.infer<typeof createRatingSchema>;
