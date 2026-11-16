import { Request, Response } from 'express';
import { z, ZodError } from 'zod';
import { asyncHandler } from '@shared/presentation/middlewares/async.handler';
import { AuthenticatedRequest } from '@shared/presentation/middlewares/auth.middleware';
import { WalletRepository } from '../../infrastructure/repositories/wallet.repository';
import { BadRequestError } from '@shared/domain/errors/http.error';

const walletRepository = new WalletRepository();

const withdrawalSchema = z.object({
  monto: z.number().positive('El monto debe ser mayor a 0.'),
  metodo_retiro: z.enum(['TRANSFERENCIA_BANCARIA', 'YAPE', 'PLIN']),
  cuenta_destino: z.string().min(6, 'Indica la cuenta/CCI/número de destino.').max(60),
  titular_cuenta: z.string().min(3).max(120),
});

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

export const getWallet = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const resumen = await walletRepository.getResumen(req.user!.id);
  res.json(resumen);
});

export const getMovements = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const limite = req.query.limite ? Math.min(Number(req.query.limite), 100) : 50;
  const movimientos = await walletRepository.getMovimientos(req.user!.id, limite);
  res.json({ movimientos });
});

export const requestWithdrawal = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(withdrawalSchema, req.body);
  const resultado = await walletRepository.solicitarRetiro(req.user!.id, dto);
  res.status(201).json({
    ...resultado,
    message: 'Solicitud de retiro registrada. El admin la liquidará a tu cuenta.',
  });
});

export const getMyWithdrawals = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const retiros = await walletRepository.getRetirosTecnico(req.user!.id);
  res.json({ retiros });
});

// ---- Admin ---------------------------------------------------------------

export const getWithdrawalsAdmin = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const estado = req.query.estado as string | undefined;
  const retiros = await walletRepository.getRetirosAdmin(estado);
  res.json({ retiros });
});

export const processWithdrawalAdmin = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { decision, motivo } = req.body as { decision: 'APROBADO' | 'RECHAZADO' | 'PAGADO'; motivo?: string };
  if (!['APROBADO', 'RECHAZADO', 'PAGADO'].includes(decision)) {
    throw new BadRequestError('decision debe ser APROBADO, RECHAZADO o PAGADO.');
  }
  if (decision === 'RECHAZADO' && !(motivo || '').trim()) {
    throw new BadRequestError('Indica el motivo del rechazo.');
  }
  const retiro = await walletRepository.procesarRetiro(Number(req.params.id), req.user!.id, decision, motivo);
  res.json({
    message: decision === 'RECHAZADO' ? 'Retiro rechazado y monto devuelto al técnico.' : 'Retiro liquidado con éxito.',
    retiro,
  });
});
