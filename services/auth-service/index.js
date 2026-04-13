// services/auth-service/index.js
// Microservicio de autenticación — Puerto 3001
require('dotenv').config();

const express     = require('express');
const cors        = require('cors');
const morgan      = require('morgan');
const swaggerUi   = require('swagger-ui-express');
const swaggerJsDoc = require('swagger-jsdoc');
const authRoutes  = require('./routes/auth.routes');

const app  = express();
const PORT = process.env.PORT || 3001;

// -----------------------------------------------------------
// Middlewares
// -----------------------------------------------------------
app.use(cors({
  origin: '*',   // En producción restringe esto a tu dominio
  methods: ['GET','POST','PUT','PATCH','DELETE','OPTIONS'],
  allowedHeaders: ['Content-Type','Authorization']
}));
app.use(express.json());
app.use(morgan('dev'));

// -----------------------------------------------------------
// Swagger / OpenAPI
// -----------------------------------------------------------
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Auth Service API',
      version: '1.0.0',
      description: 'Microservicio de autenticación con JWT'
    },
    servers: [{ url: `http://localhost:${PORT}` }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      }
    }
  },
  apis: ['./routes/*.js']
};
const swaggerSpec = swaggerJsDoc(swaggerOptions);
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// -----------------------------------------------------------
// Rutas
// -----------------------------------------------------------
app.use('/auth', authRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ service: 'auth-service', status: 'ok', port: PORT });
});

// Error handler global
app.use((err, req, res, next) => {
  console.error('[auth-service]', err);
  res.status(err.statusCode || 500).json({ error: err.message || 'Error interno' });
});

// -----------------------------------------------------------
// Iniciar
// -----------------------------------------------------------
app.listen(PORT, () => {
  console.log(`\n🔐 auth-service en http://localhost:${PORT}`);
  console.log(`   Docs: http://localhost:${PORT}/docs\n`);
});

module.exports = app;
