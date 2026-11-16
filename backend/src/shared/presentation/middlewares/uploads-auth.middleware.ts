import { Request, Response, NextFunction } from 'express';
import { JwtService } from '@shared/infrastructure/jwt.service';

/**
 * Protección de /uploads (PROP-01): los archivos (DNI, certificados, fachadas,
 * evidencias, avatares) solo se sirven a quien presenta un JWT válido, ya sea
 * en el header Authorization o en el query param ?token= (los <img> de los
 * frontends no pueden enviar headers).
 */
export function uploadsAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  const queryToken = typeof req.query.token === 'string' ? req.query.token : undefined;
  const token = header?.replace('Bearer ', '') || queryToken;

  if (token && JwtService.verify(token)) {
    next();
    return;
  }
  res.status(401).json({ error: 'Unauthorized', message: 'Token requerido para acceder al archivo.' });
}
