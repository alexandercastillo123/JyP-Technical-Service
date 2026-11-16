import { Request, Response } from 'express';
import { ZodError } from 'zod';
import { asyncHandler } from '@shared/presentation/middlewares/async.handler';
import { AuthenticatedRequest } from '@shared/presentation/middlewares/auth.middleware';
import { RatingRepository } from '../../infrastructure/repositories/rating.repository';
import { CreateRatingUseCase } from '../../application/use-cases/create-rating.usecase';
import {
  GetTechnicianRatingsUseCase,
  GetSucursalRatingsUseCase,
  GetProductRatingsUseCase,
  GetEtiquetasUseCase,
} from '../../application/use-cases/get-ratings.usecases';
import { createRatingSchema } from '../../application/dtos/rating.dto';
import { BadRequestError } from '@shared/domain/errors/http.error';

const ratingRepository = new RatingRepository();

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

export const createRating = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const dto = parseWith(createRatingSchema, req.body);
  const resena = await new CreateRatingUseCase(ratingRepository).execute(req.user!, dto);
  res.status(201).json(resena);
});

export const getTechnicianRatings = asyncHandler(async (req: Request, res: Response) => {
  const ratings = await new GetTechnicianRatingsUseCase(ratingRepository).execute(Number(req.params.id));
  res.json({ ratings });
});

export const getSucursalRatings = asyncHandler(async (req: Request, res: Response) => {
  const ratings = await new GetSucursalRatingsUseCase(ratingRepository).execute(Number(req.params.id));
  res.json({ ratings });
});

export const getProductRatings = asyncHandler(async (req: Request, res: Response) => {
  const ratings = await new GetProductRatingsUseCase(ratingRepository).execute(Number(req.params.id));
  res.json({ ratings });
});

export const getEtiquetas = asyncHandler(async (_req: Request, res: Response) => {
  const etiquetas = await new GetEtiquetasUseCase(ratingRepository).execute();
  res.json({ etiquetas });
});
