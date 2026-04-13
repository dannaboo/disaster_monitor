// services/auth-service/middleware/auth.middleware.js
// Protege rutas verificando el JWT en el header Authorization
const AuthService = require('../services/auth.service');
const UserModel   = require('../models/user.model');

// Verifica que el token sea válido y agrega req.user
const authenticate = async (req, res, next) => {
  try {
    const header = req.headers['authorization'];
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token no proporcionado' });
    }

    const token = header.split(' ')[1];
    const decoded = AuthService.verifyToken(token);

    // Verificar que el usuario siga activo en DB
    const user = await UserModel.findById(decoded.id);
    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Usuario no autorizado' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(err.statusCode || 401).json({ error: err.message });
  }
};

// Verificar rol (uso: requireRole('admin') o requireRole(['admin','analyst']))
const requireRole = (roles) => (req, res, next) => {
  const allowed = Array.isArray(roles) ? roles : [roles];
  if (!req.user || !allowed.includes(req.user.role)) {
    return res.status(403).json({
      error: `Acceso denegado. Se requiere rol: ${allowed.join(' o ')}`
    });
  }
  next();
};

module.exports = { authenticate, requireRole };
