// services/auth-service/controllers/auth.controller.js
// Maneja peticiones HTTP de registro y login
const Joi        = require('joi');
const AuthService = require('../services/auth.service');
const UserModel   = require('../models/user.model');

// Esquemas de validación con Joi
const registerSchema = Joi.object({
  name:     Joi.string().min(2).max(150).required().messages({
    'string.min': 'El nombre debe tener al menos 2 caracteres',
    'any.required': 'El nombre es obligatorio'
  }),
  email:    Joi.string().email().required().messages({
    'string.email': 'Email inválido',
    'any.required': 'El email es obligatorio'
  }),
  password: Joi.string().min(8).pattern(/[A-Z]/).pattern(/[0-9]/).required().messages({
    'string.min': 'La contraseña debe tener al menos 8 caracteres',
    'string.pattern.base': 'La contraseña debe incluir mayúscula y número'
  }),
  role: Joi.string().valid('admin','analyst','viewer').default('viewer')
});

const loginSchema = Joi.object({
  email:    Joi.string().email().required(),
  password: Joi.string().required()
});

const AuthController = {

  // POST /auth/register
  async register(req, res) {
    try {
      const { error, value } = registerSchema.validate(req.body, { abortEarly: false });
      if (error) {
        return res.status(400).json({
          error: 'Datos inválidos',
          details: error.details.map(d => d.message)
        });
      }

      const result = await AuthService.register(value);
      res.status(201).json({
        message: 'Usuario registrado exitosamente',
        user:  result.user,
        token: result.token
      });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  // POST /auth/login
  async login(req, res) {
    try {
      const { error, value } = loginSchema.validate(req.body);
      if (error) {
        return res.status(400).json({ error: error.details[0].message });
      }

      const result = await AuthService.login(value);
      res.json({
        message: 'Login exitoso',
        user:  result.user,
        token: result.token
      });
    } catch (err) {
      res.status(err.statusCode || 500).json({ error: err.message });
    }
  },

  // GET /auth/me  (requiere token)
  async me(req, res) {
    res.json({ user: req.user });
  },

  // GET /users  (solo admin)
  async listUsers(req, res) {
    try {
      const page  = parseInt(req.query.page)  || 1;
      const limit = parseInt(req.query.limit) || 20;
      const result = await UserModel.findAll({ page, limit });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // PUT /users/:id  (admin puede cambiar rol/estado)
  async updateUser(req, res) {
    try {
      const { id } = req.params;
      const updated = await UserModel.update(id, req.body);
      if (!updated) return res.status(404).json({ error: 'Usuario no encontrado' });
      res.json({ message: 'Usuario actualizado', user: updated });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  },

  // DELETE /users/:id  (admin, soft delete)
  async deleteUser(req, res) {
    try {
      const { id } = req.params;
      if (id === req.user.id) {
        return res.status(400).json({ error: 'No puedes desactivar tu propia cuenta' });
      }
      const result = await UserModel.deactivate(id);
      if (!result) return res.status(404).json({ error: 'Usuario no encontrado' });
      res.json({ message: 'Usuario desactivado', id });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
};

module.exports = AuthController;
