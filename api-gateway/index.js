// =============================================================
// API Gateway — index.js
// Puerto 3000 · 
// =============================================================
require('dotenv').config();

const express    = require('express');
const cors       = require('cors');
const morgan     = require('morgan');
const rateLimit  = require('express-rate-limit');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();

// -----------------------------------------------------------
// Configuración general
// -----------------------------------------------------------
const PORT          = process.env.PORT || 3000;
const AUTH_SERVICE  = process.env.AUTH_SERVICE_URL  || 'http://localhost:3001';
const EVENT_SERVICE = process.env.EVENT_SERVICE_URL || 'http://localhost:3002';
const ALERT_SERVICE = process.env.ALERT_SERVICE_URL || 'http://localhost:3003';
const HIST_SERVICE  = process.env.HIST_SERVICE_URL  || 'http://localhost:3004';

// -----------------------------------------------------------
// Middlewares globales
// -----------------------------------------------------------
app.use(cors({
  origin: '*',
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization']
}));

// Responder preflight OPTIONS inmediatamente
app.options('*', cors());

app.use(morgan('dev'));

// Rate limiter global: 100 peticiones por minuto por IP
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'Demasiadas peticiones, intenta en un minuto.' }
});
app.use(limiter);

// -----------------------------------------------------------
// Opciones del proxy — con pathRewrite para eliminar /api/prefix
// Ejemplo: /api/auth/login  →  http://localhost:3001/login
//          /api/events      →  http://localhost:3002/events
// -----------------------------------------------------------
const proxyOptions = (target, stripPrefix) => ({
  target,
  changeOrigin: true,
    timeout: 60000, 
     proxyTimeout: 60000,
  pathRewrite: { [`^/api/${stripPrefix}`]: `/${stripPrefix}` },
  on: {
    error: (err, req, res) => {
      console.error(`[Gateway] Error al conectar con ${target}:`, err.message);
      res.status(503).json({
        error: 'Servicio temporalmente no disponible',
        service: target
      });
    },
    proxyReq: (proxyReq, req) => {
      // Log de cada petición enrutada (útil para debug)
      console.log(`[Gateway] ${req.method} ${req.path} → ${target}`);
    }
  }
});

// -----------------------------------------------------------
// Rutas → microservicios
// -----------------------------------------------------------
// /api/auth/*       → http://localhost:3001/auth/*
app.use('/api/auth', createProxyMiddleware(proxyOptions(AUTH_SERVICE, 'auth')));

// /api/users/*      → http://localhost:3001/users/*
app.use('/api/users', createProxyMiddleware(proxyOptions(AUTH_SERVICE, 'users')));

// /api/events/*     → http://localhost:3002/events/*
app.use('/api/events', createProxyMiddleware(proxyOptions(EVENT_SERVICE, 'events')));

// /api/categories/* → http://localhost:3002/categories/*
app.use('/api/categories', createProxyMiddleware(proxyOptions(EVENT_SERVICE, 'categories')));

// /api/alerts/*     → http://localhost:3003/alerts/*
app.use('/api/alerts', createProxyMiddleware(proxyOptions(ALERT_SERVICE, 'alerts')));

// /api/history/*    → http://localhost:3004/history/*
app.use('/api/history', createProxyMiddleware(proxyOptions(HIST_SERVICE, 'history')));

// /api/stats/*      → http://localhost:3004/stats/*
app.use('/api/stats', createProxyMiddleware(proxyOptions(HIST_SERVICE, 'stats')));

// -----------------------------------------------------------
// Health check del Gateway
// -----------------------------------------------------------
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    gateway: 'running',
    timestamp: new Date().toISOString(),
    services: {
      auth:    AUTH_SERVICE,
      events:  EVENT_SERVICE,
      alerts:  ALERT_SERVICE,
      history: HIST_SERVICE
    }
  });
});

// -----------------------------------------------------------
// Ruta raíz
// -----------------------------------------------------------
app.get('/', (req, res) => {
  res.json({
    name: 'Disaster Monitor API Gateway',
    version: '1.0.0',
    docs: '/api/events/docs',
    health: '/health'
  });
});

// -----------------------------------------------------------
// 404 para rutas no definidas
// -----------------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ error: `Ruta ${req.method} ${req.path} no encontrada` });
});

// -----------------------------------------------------------
// Iniciar servidor
// -----------------------------------------------------------
app.listen(PORT, () => {
  console.log(`\n🌐 API Gateway corriendo en http://localhost:${PORT}`);
  console.log(`   → /api/auth     → ${AUTH_SERVICE}`);
  console.log(`   → /api/events   → ${EVENT_SERVICE}`);
  console.log(`   → /api/alerts   → ${ALERT_SERVICE}`);
  console.log(`   → /api/history  → ${HIST_SERVICE}`);
  console.log(`   → /health       health check\n`);
});

module.exports = app;
