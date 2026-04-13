// services/event-service/routes/event.routes.js
const router = require('express').Router();
const EventController = require('../controllers/event.controller');
const { authenticate, requireRole } = require('../middleware/auth.middleware');

/**
 * @swagger
 * tags:
 *   - name: Events
 *     description: CRUD de eventos de desastre
 *   - name: Categories
 *     description: Categorías de desastre
 *   - name: Sync
 *     description: Sincronización con APIs externas
 */

// -------------------------------------------------------
// CATEGORÍAS (públicas)
// -------------------------------------------------------

/**
 * @swagger
 * /categories:
 *   get:
 *     summary: Listar todas las categorías de desastre
 *     tags: [Categories]
 *     responses:
 *       200:
 *         description: Lista de categorías
 */
router.get('/categories', EventController.listCategories);

// -------------------------------------------------------
// ESTADÍSTICAS (públicas)
// -------------------------------------------------------

/**
 * @swagger
 * /events/stats/by-category:
 *   get:
 *     summary: Total de eventos por categoría
 *     tags: [Events]
 *     responses:
 *       200:
 *         description: Estadísticas agrupadas por categoría
 */
router.get('/events/stats/by-category', EventController.statsByCategory);

// -------------------------------------------------------
// CRUD EVENTOS
// -------------------------------------------------------

/**
 * @swagger
 * /events:
 *   get:
 *     summary: Listar eventos con filtros y paginación
 *     tags: [Events]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 50 }
 *       - in: query
 *         name: source
 *         schema: { type: string, enum: [nasa_eonet, usgs, manual] }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [open, closed, monitoring] }
 *       - in: query
 *         name: search
 *         schema: { type: string }
 *         description: Buscar por título (parcial)
 *     responses:
 *       200:
 *         description: Lista paginada de eventos
 */
router.get('/events', EventController.list);

/**
 * @swagger
 * /events/{id}:
 *   get:
 *     summary: Obtener un evento por ID
 *     tags: [Events]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Evento encontrado }
 *       404: { description: Evento no encontrado }
 */
router.get('/events/:id', EventController.getOne);

/**
 * @swagger
 * /events:
 *   post:
 *     summary: Crear nuevo evento manualmente
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, latitude, longitude]
 *             properties:
 *               title:         { type: string }
 *               description:   { type: string }
 *               category_id:   { type: string, format: uuid }
 *               latitude:      { type: number }
 *               longitude:     { type: number }
 *               location_name: { type: string }
 *               magnitude:     { type: number }
 *               status:        { type: string, enum: [open, closed, monitoring] }
 *     responses:
 *       201: { description: Evento creado }
 *       400: { description: Datos inválidos }
 *       401: { description: No autorizado }
 */
router.post('/events', authenticate, requireRole(['admin','analyst']), EventController.create);

/**
 * @swagger
 * /events/{id}:
 *   put:
 *     summary: Actualizar un evento
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Evento actualizado }
 *       404: { description: Evento no encontrado }
 */
router.put('/events/:id', authenticate, requireRole(['admin','analyst']), EventController.update);

/**
 * @swagger
 * /events/{id}:
 *   delete:
 *     summary: Eliminar un evento
 *     tags: [Events]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string, format: uuid }
 *     responses:
 *       200: { description: Evento eliminado }
 *       404: { description: Evento no encontrado }
 */
router.delete('/events/:id', authenticate, requireRole('admin'), EventController.remove);

// -------------------------------------------------------
// SINCRONIZACIÓN MANUAL
// -------------------------------------------------------

/**
 * @swagger
 * /events/sync:
 *   post:
 *     summary: Disparar sincronización con NASA EONET y USGS
 *     tags: [Sync]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: Sincronización iniciada }
 */
router.post('/events/sync', authenticate, requireRole(['admin','analyst']), EventController.sync);

module.exports = router;
