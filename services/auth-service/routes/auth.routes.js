// services/auth-service/routes/auth.routes.js
const router = require('express').Router();
const AuthController = require('../controllers/auth.controller');
const { authenticate, requireRole } = require('../middleware/auth.middleware');

/**
 * @swagger
 * tags:
 *   name: Auth
 *   description: Autenticación y gestión de usuarios
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Registrar nuevo usuario
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, password]
 *             properties:
 *               name:     { type: string, example: "Juan Pérez" }
 *               email:    { type: string, example: "juan@example.com" }
 *               password: { type: string, example: "Segura123" }
 *               role:     { type: string, enum: [admin, analyst, viewer] }
 *     responses:
 *       201: { description: Usuario creado }
 *       400: { description: Datos inválidos }
 *       409: { description: Email ya registrado }
 */
router.post('/register', AuthController.register);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Iniciar sesión
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:    { type: string }
 *               password: { type: string }
 *     responses:
 *       200: { description: Token JWT generado }
 *       401: { description: Credenciales incorrectas }
 */
router.post('/login', AuthController.login);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Perfil del usuario autenticado
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Datos del usuario }
 *       401: { description: No autorizado }
 */
router.get('/me', authenticate, AuthController.me);

// ------- Gestión de usuarios (solo admin) -------
router.get('/users',      authenticate, requireRole('admin'), AuthController.listUsers);
router.put('/users/:id',  authenticate, requireRole('admin'), AuthController.updateUser);
router.delete('/users/:id', authenticate, requireRole('admin'), AuthController.deleteUser);

module.exports = router;
