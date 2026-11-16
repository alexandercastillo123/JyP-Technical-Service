import { Router } from 'express';
import { rateLimit } from '@shared/infrastructure/rate-limiter';
import {
  login,
  registerClient,
  registerTechnician,
  registerSucursal,
  verifyCode,
  forgotPassword,
  resetPassword,
  getProfile,
  toggleDarkMode,
  updateLocation,
  updateProfile,
} from '../controllers/auth.controller';
import { requireAuth } from '@shared/presentation/middlewares/auth.middleware';
import {
  uploadIdentidad,
  uploadCertificado,
  uploadFachada,
  uploadAvatar,
} from '@shared/presentation/middlewares/upload.middleware';

const router = Router();

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     summary: Iniciar sesión (JWT 7 días)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [correo, clave]
 *             properties:
 *               correo: { type: string, example: carlos.mendoza@gmail.com }
 *               clave: { type: string, example: mipassword123 }
 *     responses:
 *       200: { description: Token y perfil de usuario. }
 *       401: { $ref: '#/components/schemas/Error' }
 */
router.post(
  '/login',
  rateLimit({ windowMs: 5 * 60_000, max: 10, key: 'login', message: 'Demasiados intentos de inicio de sesión. Espera 5 minutos.' }),
  login
);

/**
 * @openapi
 * /api/auth/register/cliente:
 *   post:
 *     summary: Registrar cliente (mayoría de edad + fotos de DNI)
 *     description: Acepta multipart/form-data con foto_di_frontal y foto_di_dorsal, o JSON con *_url.
 *     tags: [Auth]
 *     responses:
 *       201: { description: Cliente registrado; se envía OTP al correo. }
 *       400: { $ref: '#/components/schemas/Error' }
 *       409: { $ref: '#/components/schemas/Error' }
 */
router.post(
  '/register/cliente',
  uploadIdentidad.fields([
    { name: 'foto_di_frontal', maxCount: 1 },
    { name: 'foto_di_dorsal', maxCount: 1 },
  ]),
  registerClient
);

/**
 * @openapi
 * /api/auth/register/tecnico:
 *   post:
 *     summary: Registrar técnico (niveles de prestigio + certificado)
 *     description: multipart con datos, especialidades (CSV o JSON) y certificado (archivo o JSON).
 *     tags: [Auth]
 *     responses:
 *       201: { description: Técnico registrado (PENDIENTE de aprobación admin). }
 *       400: { $ref: '#/components/schemas/Error' }
 */
router.post(
  '/register/tecnico',
  uploadCertificado.fields([
    { name: 'foto_di_frontal', maxCount: 1 },
    { name: 'foto_di_dorsal', maxCount: 1 },
    { name: 'certificado', maxCount: 1 },
  ]),
  registerTechnician
);

/**
 * @openapi
 * /api/auth/register/sucursal:
 *   post:
 *     summary: Registrar sucursal/tienda externa (RUC + fachada)
 *     description: La tienda queda PENDIENTE hasta que el admin la apruebe en Web.
 *     tags: [Auth]
 *     responses:
 *       201: { description: Sucursal registrada (PENDIENTE). }
 */
router.post(
  '/register/sucursal',
  uploadFachada.fields([
    { name: 'foto_fachada', maxCount: 1 },
    { name: 'licencia_funcionamiento', maxCount: 1 },
  ]),
  registerSucursal
);

/**
 * @openapi
 * /api/auth/verify-code:
 *   post:
 *     summary: Verificar OTP (activa la cuenta y emite JWT)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [correo, codigo]
 *             properties:
 *               correo: { type: string }
 *               codigo: { type: string, example: '123456' }
 *               tipo: { type: string, enum: [REGISTRO, RECUPERAR_CLAVE], default: REGISTRO }
 *     responses:
 *       200: { description: Cuenta verificada; token emitido. }
 *       401: { $ref: '#/components/schemas/Error' }
 */
router.post('/verify-code', verifyCode);

/**
 * @openapi
 * /api/auth/forgot-password:
 *   post:
 *     summary: Solicitar código de recuperación por correo
 *     tags: [Auth]
 */
router.post(
  '/forgot-password',
  rateLimit({ windowMs: 15 * 60_000, max: 5, key: 'forgot', message: 'Demasiadas solicitudes de recuperación. Espera 15 minutos.' }),
  forgotPassword
);

/**
 * @openapi
 * /api/auth/reset-password:
 *   post:
 *     summary: Restablecer contraseña con código de recuperación
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [correo, codigo, nueva_clave]
 *             properties:
 *               correo: { type: string }
 *               codigo: { type: string, example: '123456' }
 *               nueva_clave: { type: string, example: nuevaClave123 }
 *     responses:
 *       200: { description: Contraseña actualizada. }
 *       401: { $ref: '#/components/schemas/Error' }
 */
router.post('/reset-password', resetPassword);

/**
 * @openapi
 * /api/auth/profile:
 *   get:
 *     summary: Perfil de usuario autenticado
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 *   put:
 *     summary: Actualizar perfil (nombre, teléfono, avatar, dirección, distrito)
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/profile', requireAuth, getProfile);
router.put('/profile', requireAuth, uploadAvatar.single('avatar'), updateProfile);

/**
 * @openapi
 * /api/auth/dark-mode:
 *   put:
 *     summary: Alternar modo oscuro
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 */
router.put('/dark-mode', requireAuth, toggleDarkMode);

/**
 * @openapi
 * /api/auth/location:
 *   put:
 *     summary: Actualizar ubicación GPS del usuario
 *     tags: [Auth]
 *     security: [{ bearerAuth: [] }]
 */
router.put('/location', requireAuth, updateLocation);

export default router;
