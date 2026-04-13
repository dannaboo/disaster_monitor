// services/event-service/controllers/event.controller.js
const Joi = require('joi');
const { EventModel } = require('../models/event.model');
const { syncExternalEvents } = require('../services/external-api.service');

// Esquema de validación para crear/actualizar evento
const eventSchema = Joi.object({
  external_id:   Joi.string().max(100),
  source:        Joi.string().valid('nasa_eonet','usgs','manual').default('manual'),
  title:         Joi.string().min(3).max(500).required()
                   .messages({ 'any.required': 'El título es obligatorio' }),
  description:   Joi.string().max(2000).allow(null,''),
  category_id:   Joi.string().uuid().allow(null),
  status:        Joi.string().valid('open','closed','monitoring').default('open'),
  magnitude:     Joi.number().min(0).max(12).allow(null),
  latitude:      Joi.number().min(-90).max(90).required()
                   .messages({ 'any.required': 'La latitud es obligatoria' }),
  longitude:     Joi.number().min(-180).max(180).required()
                   .messages({ 'any.required': 'La longitud es obligatoria' }),
  location_name: Joi.string().max(300).allow(null,''),
  started_at:    Joi.date().iso().allow(null),
  ended_at:      Joi.date().iso().allow(null)
});

const updateSchema = eventSchema.fork(
  ['title','latitude','longitude'], f => f.optional()
);

const EventController = {

  // GET /events
  async list(req, res) {
    try {
      const {
        page = 1, limit = 50,
        source, status, category_id, search
      } = req.query;

      const result = await EventModel.findAll({
        page:  parseInt(page),
        limit: Math.min(parseInt(limit), 200), // máximo 200
        source, status, category_id, search
      });

      res.json(result);
    } catch (err) {
      console.error('[EventController.list]', err);
      res.status(500).json({ error: 'Error al obtener eventos' });
    }
  },

  // GET /events/:id
  async getOne(req, res) {
    try {
      const event = await EventModel.findById(req.params.id);
      if (!event) return res.status(404).json({ error: 'Evento no encontrado' });
      res.json(event);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // POST /events
  async create(req, res) {
    try {
      const { error, value } = eventSchema.validate(req.body, { abortEarly: false });
      if (error) {
        return res.status(400).json({
          error: 'Datos inválidos',
          details: error.details.map(d => d.message)
        });
      }

      const event = await EventModel.create(value);
      res.status(201).json({ message: 'Evento creado', event });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // PUT /events/:id
  async update(req, res) {
    try {
      const { error, value } = updateSchema.validate(req.body, { abortEarly: false });
      if (error) {
        return res.status(400).json({
          error: 'Datos inválidos',
          details: error.details.map(d => d.message)
        });
      }

      const event = await EventModel.update(req.params.id, value);
      if (!event) return res.status(404).json({ error: 'Evento no encontrado' });
      res.json({ message: 'Evento actualizado', event });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // DELETE /events/:id
  async remove(req, res) {
    try {
      const result = await EventModel.delete(req.params.id);
      if (!result) return res.status(404).json({ error: 'Evento no encontrado' });
      res.json({ message: 'Evento eliminado', id: req.params.id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // POST /events/sync  — disparar sincronización manual
  async sync(req, res) {
    try {
      res.json({ message: 'Sincronización iniciada en segundo plano' });
      // Ejecutar asíncrono sin bloquear la respuesta
      syncExternalEvents().then(r => {
        console.log('[Sync manual] Resultado:', r);
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // GET /events/stats/by-category
  async statsByCategory(req, res) {
    try {
      const stats = await EventModel.statsByCategory();
      res.json(stats);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // GET /categories
  async listCategories(req, res) {
    try {
      const cats = await EventModel.allCategories();
      res.json(cats);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
};

module.exports = EventController;
