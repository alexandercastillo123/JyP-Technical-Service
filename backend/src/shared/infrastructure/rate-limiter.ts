import { Request, Response, NextFunction } from 'express';

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

// Limpieza periódica de buckets expirados (cada 10 minutos).
setInterval(() => {
  const ahora = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= ahora) buckets.delete(key);
  }
}, 10 * 60 * 1000).unref();

function clientIp(req: Request): string {
  return (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
}

/**
 * Rate limiter en memoria (ventana fija por IP) — PROP-01.
 * Uso: app.use('/api/auth/login', rateLimit({ windowMs: 5*60_000, max: 10 }), handler)
 */
export function rateLimit(options: { windowMs: number; max: number; message?: string; key?: string }) {
  return (req: Request, res: Response, next: NextFunction) => {
    const bucketKey = `${options.key || req.path}:${clientIp(req)}`;
    const ahora = Date.now();
    const bucket = buckets.get(bucketKey);

    if (!bucket || bucket.resetAt <= ahora) {
      buckets.set(bucketKey, { count: 1, resetAt: ahora + options.windowMs });
      next();
      return;
    }

    bucket.count += 1;
    if (bucket.count > options.max) {
      res.status(429).json({
        error: 'TooManyRequests',
        message: options.message || 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
      });
      return;
    }
    next();
  };
}
