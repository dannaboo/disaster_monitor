// services/alert-service/routes/alert.routes.js
const router = require('express').Router();
const AlertController = require('../controllers/alert.controller');
const jwt = require('jsonwebtoken');

// Middleware JWT reutilizable (igual que en otros servicios)
const authenticate = (req, res, next) => {
  const h = req.headers['authorization'];
  if (!h?.startsWith('Bearer '))
    return res.status(401).json({ error: 'Token requerido' });
  try {
    req.user = jwt.verify(h.split(' ')[1], process.env.JWT_SECRET || 'dev_secret_cambiame');
    next();
  } catch {
    res.status(401).json({ error: 'Token inválido' });
  }
};

const requireRole = (roles) => (req, res, next) => {
  const r = Array.isArray(roles) ? roles : [roles];
  if (!r.includes(req.user?.role))
    return res.status(403).json({ error: 'Acceso denegado' });
  next();
};

/**
 * @swagger
 * tags:
 *   name: Alerts
 *   description: Gestión de alertas de desastre
 */

/**
 * @swagger
 * /alerts:
 *   get:
 *     summary: Listar alertas (filtros opcionales)
 *     tags: [Alerts]
 *     parameters:
 *       - in: query
 *         name: level
 *         schema: { type: string, enum: [info, warning, critical, emergency] }
 *       - in: query
 *         name: is_read
 *         schema: { type: boolean }
 *       - in: query
 *         name: event_id
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Lista de alertas }
 */
router.get('/alerts', AlertController.list);
router.get('/alerts/unread-count', AlertController.unreadCount);
router.get('/alerts/:id', AlertController.getOne);

/**
 * @swagger
 * /alerts:
 *   post:
 *     summary: Crear nueva alerta
 *     tags: [Alerts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, message]
 *             properties:
 *               event_id:   { type: string, format: uuid }
 *               title:      { type: string }
 *               message:    { type: string }
 *               level:      { type: string, enum: [info, warning, critical, emergency] }
 *               expires_at: { type: string, format: date-time }
 *     responses:
 *       201: { description: Alerta creada }
 */
router.post('/alerts',   authenticate, requireRole(['admin','analyst']), AlertController.create);
router.put('/alerts/:id', authenticate, requireRole(['admin','analyst']), AlertController.update);
router.patch('/alerts/mark-all-read', authenticate, AlertController.markAllRead);
router.patch('/alerts/:id/read', authenticate, AlertController.markRead);
router.delete('/alerts/:id', authenticate, requireRole('admin'), AlertController.remove);

module.exports = router;
