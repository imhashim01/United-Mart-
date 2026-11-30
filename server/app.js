import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import morgan from 'morgan';
import dotenv from 'dotenv';

import authRoutes from './src/modules/auth/routes/authRoutes.js';
import userRoutes from './src/modules/users/routes/userRoutes.js';
import adminRoutes from './src/modules/admin/routes/adminRoutes.js';
import categoryRoutes from './src/modules/categories/routes/categoryRoutes.js';
import brandRoutes from './src/modules/brands/routes/brandRoutes.js';
import productRoutes from './src/modules/products/routes/productRoutes.js';
import cartRoutes from './src/modules/cart/routes/cartRoutes.js';
import orderRoutes from './src/modules/orders/routes/orderRoutes.js';
import couponRoutes from './src/modules/coupons/routes/couponRoutes.js';
import rewardRoutes from './src/modules/rewards/routes/rewardRoutes.js';
import paymentRoutes from './src/modules/payments/routes/paymentRoutes.js';
import invoiceRoutes from './src/modules/invoices/routes/invoiceRoutes.js';
import reviewRoutes from './src/modules/reviews/routes/reviewRoutes.js';
import notificationRoutes from './src/modules/notifications/routes/notificationRoutes.js';
import reportRoutes from './src/modules/reports/routes/reportRoutes.js';
import settingRoutes from './src/modules/settings/routes/settingRoutes.js';
import trackingRoutes from './src/modules/tracking/routes/trackingRoutes.js';

import { errorHandler, notFound } from './src/middlewares/errorHandler.js';

dotenv.config();

const API_PREFIX = `/api/${process.env.API_VERSION || 'v1'}`;

export const createApp = () => {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

app.use(helmet());

// Request logging only outside production (and tests) — Vercel already
// logs every request, and per-request logging costs function CPU.
if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

const allowedOrigins = [
  'http://localhost:5173',
  'https://unitedmartsukkur.com',
  'https://www.unitedmartsukkur.com',
  'https://united-mart.vercel.app'
];

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS blocked: ${origin}`));
    }
  },
  credentials: true
}));

app.use((req, res, next) => {
  res.vary('Origin');
  next();
});

app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(mongoSanitize());

  // Reads (GET/HEAD outside /auth) get a much higher limit than auth and
  // write requests: many mobile customers share one carrier IP, and a
  // single visitor browsing the store makes dozens of reads. Each limiter
  // keeps its own count, so heavy browsing never uses up the write budget.
  const rateLimitWindowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000);
  const isReadRequest = (req) =>
    (req.method === 'GET' || req.method === 'HEAD') && !req.path.startsWith(`${API_PREFIX}/auth`);

  app.use(
    rateLimit({
      windowMs: rateLimitWindowMs,
      max: Number(process.env.RATE_LIMIT_MAX_REQUESTS || 200),
      standardHeaders: true,
      legacyHeaders: false,
      skip: isReadRequest,
    })
  );
  app.use(
    rateLimit({
      windowMs: rateLimitWindowMs,
      max: Number(process.env.RATE_LIMIT_READ_MAX_REQUESTS || 500),
      standardHeaders: true,
      legacyHeaders: false,
      skip: (req) => !isReadRequest(req),
    })
  );

  app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

  app.use(`${API_PREFIX}/auth`, authRoutes);
  app.use(`${API_PREFIX}/users`, userRoutes);
  app.use(`${API_PREFIX}/admins`, adminRoutes);
  app.use(`${API_PREFIX}/categories`, categoryRoutes);
  app.use(`${API_PREFIX}/brands`, brandRoutes);
  app.use(`${API_PREFIX}/products`, productRoutes);
  app.use(`${API_PREFIX}/cart`, cartRoutes);
  app.use(`${API_PREFIX}/orders`, orderRoutes);
  app.use(`${API_PREFIX}/coupons`, couponRoutes);
  app.use(`${API_PREFIX}/rewards`, rewardRoutes);
  app.use(`${API_PREFIX}/payments`, paymentRoutes);
  app.use(`${API_PREFIX}/invoices`, invoiceRoutes);
  app.use(`${API_PREFIX}/reviews`, reviewRoutes);
  app.use(`${API_PREFIX}/notifications`, notificationRoutes);
  app.use(`${API_PREFIX}/reports`, reportRoutes);
  app.use(`${API_PREFIX}/settings`, settingRoutes);
  app.use(`${API_PREFIX}/tracking`, trackingRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};

const app = createApp();

export default app;
