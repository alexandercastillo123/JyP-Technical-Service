import { Request, Response, NextFunction } from 'express';
import { ZodSchema, ZodError } from 'zod';
import { BadRequestError } from '@shared/domain/errors/http.error';

export function validateBody(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const detalle = err.issues
          .map(i => `${i.path.join('.') || 'body'}: ${i.message}`)
          .join(' | ');
        next(new BadRequestError(`Validación fallida → ${detalle}`));
        return;
      }
      next(err);
    }
  };
}

export function validateQuery(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      req.query = schema.parse(req.query) as any;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const detalle = err.issues
          .map(i => `${i.path.join('.') || 'query'}: ${i.message}`)
          .join(' | ');
        next(new BadRequestError(`Parámetros inválidos → ${detalle}`));
        return;
      }
      next(err);
    }
  };
}
