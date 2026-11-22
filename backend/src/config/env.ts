import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),

  DB_HOST: z.string().default('localhost'),
  DB_USER: z.string().default('root'),
  DB_PASS: z.string().default(''),
  DB_NAME: z.string().default('servicio_tecnico'),

  JWT_SECRET: z.string().min(1).default('clave_secreta_segura'),

  /** Orígenes permitidos para CORS (API + Socket.IO). '*' = cualquiera (solo desarrollo). */
  CORS_ORIGIN: z.string().default('*'),

  // Los valores vacíos (p. ej. GMAIL_USER= en Docker) se tratan como no configurados.
  GMAIL_USER: z.preprocess((v) => (v === '' ? undefined : v), z.string().email().optional()),
  GMAIL_APP_PASSWORD: z.preprocess((v) => (v === '' ? undefined : v), z.string().optional()),

  CULQI_SECRET_KEY: z.string().optional(),
  CULQI_PUBLIC_KEY: z.string().optional(),
  /** Secreto para verificar la firma HMAC de los webhooks de Culqi. */
  CULQI_WEBHOOK_SECRET: z.string().optional(),

  UPLOAD_DIR: z.string().default('public/uploads'),
  WITHDRAWAL_MIN_AMOUNT: z.coerce.number().positive().default(50),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Variables de entorno inválidas:', parsed.error.flatten().fieldErrors);
  throw new Error('Configuración de entorno inválida. Revisa el archivo .env.');
}

export const env = parsed.data;
export const isDev = env.NODE_ENV === 'development';

// Fail-fast (F-20): en producción no se permite operar Culqi en modo simulado
// silencioso ni aceptar webhooks sin secreto configurado.
if (env.NODE_ENV === 'production') {
  if (!env.CULQI_SECRET_KEY) {
    throw new Error('CULQI_SECRET_KEY es obligatoria en producción. Configura la pasarela real.');
  }
  if (!env.CULQI_WEBHOOK_SECRET) {
    throw new Error('CULQI_WEBHOOK_SECRET es obligatoria en producción para verificar webhooks.');
  }
}
