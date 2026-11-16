import { Router } from 'express';
import {
  getWallet,
  getMovements,
  requestWithdrawal,
  getMyWithdrawals,
  getWithdrawalsAdmin,
  processWithdrawalAdmin,
} from '../controllers/wallet.controller';
import { requireAuth, requireRole } from '@shared/presentation/middlewares/auth.middleware';

const router = Router();

/**
 * @openapi
 * /api/wallet:
 *   get:
 *     summary: Resumen de billetera del técnico (vw_wallet_resumen)
 *     tags: [Billetera]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/', requireAuth, requireRole('tecnico'), getWallet);

/**
 * @openapi
 * /api/wallet/movements:
 *   get:
 *     summary: Libro diario de movimientos (ingresos, comisiones, retiros)
 *     tags: [Billetera]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/movements', requireAuth, requireRole('tecnico'), getMovements);

/**
 * @openapi
 * /api/wallet/withdrawals:
 *   post:
 *     summary: Solicitar retiro (mínimo S/ 50; el monto queda retenido hasta liquidación)
 *     tags: [Billetera]
 *     security: [{ bearerAuth: [] }]
 *   get:
 *     summary: Mis solicitudes de retiro
 *     tags: [Billetera]
 *     security: [{ bearerAuth: [] }]
 */
router.post('/withdrawals', requireAuth, requireRole('tecnico'), requestWithdrawal);
router.get('/withdrawals', requireAuth, requireRole('tecnico'), getMyWithdrawals);

/**
 * @openapi
 * /api/wallet/admin/withdrawals:
 *   get:
 *     summary: Bandeja de retiros para liquidación (admin)
 *     tags: [Billetera]
 *     security: [{ bearerAuth: [] }]
 */
router.get('/admin/withdrawals', requireAuth, requireRole('admin'), getWithdrawalsAdmin);

/**
 * @openapi
 * /api/wallet/admin/withdrawals/{id}:
 *   put:
 *     summary: Liquidar (PAGADO) o rechazar (devuelve el hold) un retiro — admin
 *     tags: [Billetera]
 *     security: [{ bearerAuth: [] }]
 */
router.put('/admin/withdrawals/:id', requireAuth, requireRole('admin'), processWithdrawalAdmin);

export default router;
