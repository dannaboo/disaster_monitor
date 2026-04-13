// services/alert-service/controllers/alert.controller.js
const Joi       = require('joi');
const AlertModel = require('../models/alert.model');

const alertSchema = Joi.object({
  event_id:   Joi.string().uuid().allow(null),
  title:      Joi.string().min(3).max(300).required(),
  message:    Joi.string().min(5).max(2000).required(),
  level:      Joi.string().valid('info','warning','critical','emergency').default('info'),
  expires_at: Joi.date().iso().allow(null)
});

const AlertController = {

  // GET /alerts
  async list(req, res) {
    try {
      const { page = 1, limit = 50, level, is_read, event_id } = req.query;
      const result = await AlertModel.findAll({
        page: parseInt(page), limit: Math.min(parseInt(limit), 200),
        level, is_read, event_id
      });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // GET /alerts/unread-count
  async unreadCount(req, res) {
    try {
      const counts = await AlertModel.countUnread();
      const total  = counts.reduce((s, r) => s + r.total, 0);
      res.json({ total, by_level: counts });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // GET /alerts/:id
  async getOne(req, res) {
    try {
      const alert = await AlertModel.findById(req.params.id);
      if (!alert) return res.status(404).json({ error: 'Alerta no encontrada' });
      res.json(alert);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // POST /alerts
  async create(req, res) {
    try {
      const { error, value } = alertSchema.validate(req.body, { abortEarly: false });
      if (error) {
        return res.status(400).json({
          error: 'Datos inválidos',
          details: error.details.map(d => d.message)
        });
      }
      value.created_by = req.user?.id || null;
      const alert = await AlertModel.create(value);
      res.status(201).json({ message: 'Alerta creada', alert });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // PUT /alerts/:id
  async update(req, res) {
    try {
      const alert = await AlertModel.update(req.params.id, req.body);
      if (!alert) return res.status(404).json({ error: 'Alerta no encontrada' });
      res.json({ message: 'Alerta actualizada', alert });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // PATCH /alerts/:id/read  — marcar como leída
  async markRead(req, res) {
    try {
      const alert = await AlertModel.markRead(req.params.id);
      if (!alert) return res.status(404).json({ error: 'Alerta no encontrada' });
      res.json({ message: 'Marcada como leída', alert });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // PATCH /alerts/mark-all-read
  async markAllRead(req, res) {
    try {
      const count = await AlertModel.markAllRead();
      res.json({ message: `${count} alertas marcadas como leídas` });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // DELETE /alerts/:id
  async remove(req, res) {
    try {
      const result = await AlertModel.delete(req.params.id);
      if (!result) return res.status(404).json({ error: 'Alerta no encontrada' });
      res.json({ message: 'Alerta eliminada' });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
};

module.exports = AlertController;
