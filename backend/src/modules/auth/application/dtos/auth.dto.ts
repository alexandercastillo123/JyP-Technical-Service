import { z } from 'zod';

export const loginSchema = z.object({
  correo: z.string().email('Correo inválido.'),
  clave: z.string().min(1, 'La contraseña es requerida.'),
});
export type LoginDto = z.infer<typeof loginSchema>;

const baseRegistro = {
  nombre_completo: z.string().min(3, 'El nombre completo es requerido (mín. 3 caracteres).').max(120),
  correo: z.string().email('Correo inválido.'),
  clave: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres.').max(72),
  f_nacimiento: z.string().refine((v) => !Number.isNaN(Date.parse(v)), {
    message: 'f_nacimiento debe ser una fecha válida (YYYY-MM-DD).',
  }),
  telefono: z.string().min(6, 'Teléfono inválido.').max(20),
  tipo_di: z.enum(['DNI', 'CE', 'PASAPORTE', 'RUC']),
  documento_entidad: z.string().min(6, 'Número de documento inválido.').max(20),
};

export const registerClientSchema = z.object({
  ...baseRegistro,
  // Fotos del documento obligatorias (F-17): la verificación de identidad
  // y mayoría de edad es requisito del negocio, no opcional.
  foto_di_frontal_url: z.string().min(1, 'La foto frontal del documento es obligatoria.'),
  foto_di_dorsal_url: z.string().min(1, 'La foto dorsal del documento es obligatoria.'),
});
export type RegisterClientDto = z.infer<typeof registerClientSchema>;

export const registerTechnicianSchema = z.object({
  ...baseRegistro,
  nivel_prestigio_academico: z.enum(['ALTO_PRESTIGIO', 'OTRO_INSTITUTO', 'EMPIRICO_SIN_CERTIFICADO']).default('EMPIRICO_SIN_CERTIFICADO'),
  explicacion_experiencia: z.string().optional(),
  especialidades: z.array(z.number().int().positive()).min(1, 'Debe indicar al menos una especialidad.').max(20),
  // Fotos del documento obligatorias (F-17) — misma regla que el cliente.
  foto_di_frontal_url: z.string().min(1, 'La foto frontal del documento es obligatoria.'),
  foto_di_dorsal_url: z.string().min(1, 'La foto dorsal del documento es obligatoria.'),
  certificado: z.object({
    titulo: z.string().min(3).max(150),
    institucion: z.string().min(2).max(150),
    nivel_prestigio: z.enum(['ALTO_PRESTIGIO', 'OTRO_INSTITUTO']).default('ALTO_PRESTIGIO'),
    documento_url: z.string().min(1, 'La URL del certificado es requerida.'),
    fecha_emision: z.string().optional(),
  }).optional(),
}).refine(
  // Regla de negocio: los niveles con formación exigen certificado documentado;
  // solo el nivel empírico se sostiene con la explicación de experiencia.
  (d) => d.nivel_prestigio_academico === 'EMPIRICO_SIN_CERTIFICADO' || !!d.certificado,
  { message: 'El nivel seleccionado exige el certificado (título, institución y documento).' }
).refine(
  (d) => d.nivel_prestigio_academico !== 'EMPIRICO_SIN_CERTIFICADO' ||
    (d.explicacion_experiencia !== undefined && d.explicacion_experiencia.trim().length >= 20),
  { message: 'El nivel empírico exige una explicación de experiencia (mín. 20 caracteres).' }
);
export type RegisterTechnicianDto = z.infer<typeof registerTechnicianSchema>;

export const registerSucursalSchema = z.object({
  ...baseRegistro,
  nombre_sucursal: z.string().min(3, 'El nombre de la sucursal es requerido.').max(120),
  ruc: z.string().min(11, 'RUC inválido (11 dígitos).').max(20),
  direccion: z.string().min(5, 'La dirección es requerida.').max(255),
  distrito: z.string().min(2, 'El distrito es requerido.').max(100),
  latitud: z.number().min(-90).max(90).default(-12.1221),
  longitud: z.number().min(-180).max(180).default(-77.0298),
  // Evidencia física obligatoria: la aprobación admin exige fachada y licencia (F-17).
  foto_fachada_url: z.string().min(1, 'La foto de fachada es obligatoria.'),
  licencia_funcionamiento_url: z.string().min(1, 'La licencia de funcionamiento es obligatoria.'),
});
export type RegisterSucursalDto = z.infer<typeof registerSucursalSchema>;

export const verifyCodeSchema = z.object({
  correo: z.string().email(),
  codigo: z.string().length(6, 'El código tiene 6 dígitos.'),
  tipo: z.enum(['REGISTRO', 'RECUPERAR_CLAVE']).default('REGISTRO'),
});
export type VerifyCodeDto = z.infer<typeof verifyCodeSchema>;

export const forgotPasswordSchema = z.object({
  correo: z.string().email(),
});
export type ForgotPasswordDto = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  correo: z.string().email(),
  codigo: z.string().length(6, 'El código tiene 6 dígitos.'),
  nueva_clave: z.string().min(6, 'La nueva contraseña debe tener al menos 6 caracteres.').max(72),
});
export type ResetPasswordDto = z.infer<typeof resetPasswordSchema>;

export const updateProfileSchema = z.object({
  nombre_completo: z.string().min(3).max(120).optional(),
  telefono: z.string().min(6).max(20).optional(),
  avatar_url: z.string().optional(),
  direccion: z.string().max(255).optional(),
  distrito: z.string().max(100).optional(),
});
export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;
