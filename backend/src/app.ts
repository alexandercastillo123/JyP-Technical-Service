import express, { Express } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { setupSwagger } from './config/swagger';
import authRoutes from './modules/auth/presentation/routes/auth.routes';
import servicesRoutes from './modules/services/presentation/routes/service.routes';
import techniciansRoutes from './modules/technicians/presentation/routes/technician.routes';
import chatRoutes from './modules/chat/presentation/routes/message.routes';
import ratingsRoutes from './modules/ratings/presentation/routes/rating.routes';
import storeRoutes from './modules/store/presentation/routes/store.routes';
import adminRoutes from './modules/admin/presentation/routes/admin.routes';
import incidentsRoutes from './modules/incidents/presentation/routes/incident.routes';
import notificationsRoutes from './modules/notifications/presentation/routes/notification.routes';
import walletRoutes from './modules/wallet/presentation/routes/wallet.routes';
import { authenticateToken } from './shared/presentation/middlewares/auth.middleware';
import { uploadsAuth } from './shared/presentation/middlewares/uploads-auth.middleware';
import { errorHandler } from './shared/infrastructure/error.handler';
import { env } from './config/env';

dotenv.config();

const app: Express = express();

// CORS restringido por configuración (PROP-01). En desarrollo CORS_ORIGIN='*'.
const corsOrigins = env.CORS_ORIGIN === '*' ? true : env.CORS_ORIGIN.split(',').map((o) => o.trim());
app.use(cors({ origin: corsOrigins, credentials: true }));
// Se conserva el body crudo de los webhooks para verificar la firma HMAC (PROP-03).
app.use(express.json({
  limit: '2mb',
  verify: (req, _res, buf) => {
    if (req.url?.includes('/culqi/webhook')) {
      (req as any).rawBody = buf;
    }
  },
}));
app.use(express.urlencoded({ extended: true }));
app.use(helmet());
app.use(morgan('dev'));

// Archivos estáticos de uploads (fotos DNI, certificados, solicitudes, avatares)
// protegidos con JWT (header Authorization o ?token=) — PROP-01.
app.use('/uploads', uploadsAuth, express.static(path.isAbsolute(env.UPLOAD_DIR) ? env.UPLOAD_DIR : path.join(process.cwd(), env.UPLOAD_DIR)));

// Middleware global de extracción de JWT
app.use(authenticateToken);

setupSwagger(app);

app.use('/api/auth', authRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/technicians', techniciansRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/ratings', ratingsRoutes);
app.use('/api/store', storeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/incidents', incidentsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/wallet', walletRoutes);

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use(errorHandler);

export default app;
