import { Request, Response, NextFunction } from 'express';
import { JwtService } from '@shared/infrastructure/jwt.service';

export interface AuthenticatedRequest extends Request {
  user?: { id: number; correo: string; rol: string };
}

export function authenticateToken(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  const token =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.substring(7) : null;

  if (!token) {
    return next();
  }

  const payload = JwtService.verify(token);
  if (payload) {
    req.user = { id: payload.id, correo: payload.correo, rol: payload.rol };
  }

  next();
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Token de autenticación requerido.',
    });
    return;
  }
  next();
}

export function requireRole(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Token de autenticación requerido.',
      });
      return;
    }
    if (!roles.includes(req.user.rol)) {
      res.status(403).json({
        error: 'Forbidden',
        message: 'No tienes permisos para acceder a este recurso.',
      });
      return;
    }
    next();
  };
}
