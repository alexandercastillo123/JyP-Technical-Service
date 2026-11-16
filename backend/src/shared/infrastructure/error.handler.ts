import { Request, Response, NextFunction } from 'express';
import { HttpError } from '../domain/errors/http.error';

export function errorHandler(
  error: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  // Errores de negocio lanzados como HttpError o como objeto plano { statusCode, message }
  const statusCode = error?.statusCode;
  if (typeof statusCode === 'number' && statusCode >= 400 && statusCode < 600) {
    res.status(statusCode).json({
      error: error.name && error.name !== 'Error' ? error.name : 'HttpError',
      message: error.message || 'Error de negocio.',
      statusCode,
    });
    return;
  }

  if (error instanceof HttpError) {
    res.status(error.statusCode).json({
      error: error.name,
      message: error.message,
      statusCode: error.statusCode,
    });
    return;
  }

  console.error('Unexpected error:', error);
  res.status(500).json({
    error: 'Internal Server Error',
    message: 'Error interno del servidor.',
    statusCode: 500,
  });
}
