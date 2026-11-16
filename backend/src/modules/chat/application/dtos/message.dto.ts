import { z } from 'zod';

export const sendMessageSchema = z.object({
  contenido: z.string().min(1, 'El mensaje no puede estar vacío.').max(4000),
  tipo: z.enum(['TEXTO', 'IMAGEN', 'UBICACION']).default('TEXTO'),
  adjunto_url: z.string().optional(),
  latitud: z.number().min(-90).max(90).optional(),
  longitud: z.number().min(-180).max(180).optional(),
});
export type SendMessageDto = z.infer<typeof sendMessageSchema>;
