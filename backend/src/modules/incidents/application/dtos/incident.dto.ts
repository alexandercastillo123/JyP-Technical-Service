import { z } from 'zod';

export const createIncidentSchema = z.object({
  // coerce: en multipart los campos llegan como strings.
  denunciado_id: z.coerce.number().int().positive(),
  solicitud_id: z.coerce.number().int().positive().optional(),
  tipo_incidencia: z.enum(['ACOSO', 'PRECIO_ABUSIVO', 'NO_SE_PRESENTO', 'DANOS_EQUIPO', 'LENGUAJE_INAPROPIADO', 'OTRO']),
  descripcion: z.string().min(20, 'Describe la incidencia con al menos 20 caracteres.').max(3000),
});
export type CreateIncidentDto = z.infer<typeof createIncidentSchema>;

export const resolveIncidentSchema = z.object({
  estado: z.enum(['RESUELTO', 'SANCIONADO', 'DESESTIMADO']),
  resolucion: z.string().min(10, 'Indica la resolución (mín. 10 caracteres).'),
  sancion_puntos: z.number().min(0.1).max(5).optional(),
});
export type ResolveIncidentDto = z.infer<typeof resolveIncidentSchema>;
