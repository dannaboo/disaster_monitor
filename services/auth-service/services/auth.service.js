// services/auth-service/services/auth.service.js
// Lógica de negocio: registro, login, verificación de tokens
const bcrypt  = require('bcrypt');
const jwt     = require('jsonwebtoken');
const UserModel = require('../models/user.model');

const ROUNDS  = parseInt(process.env.BCRYPT_ROUNDS) || 10;
const SECRET  = process.env.JWT_SECRET || 'dev_secret_cambiame';
const EXPIRES = process.env.JWT_EXPIRES_IN || '7d';

const AuthService = {

  // Registrar nuevo usuario
  async register({ name, email, password, role }) {
    // Verificar si el email ya existe
    const existing = await UserModel.findByEmail(email);
    if (existing) {
      const err = new Error('El email ya está registrado');
      err.statusCode = 409;
      throw err;
    }

    // Hashear contraseña
    const password_hash = await bcrypt.hash(password, ROUNDS);

    // Crear usuario en DB
    const user = await UserModel.create({ name, email, password_hash, role });

    // Generar token
    const token = AuthService.generateToken(user);

    return { user, token };
  },

  // Login
  async login({ email, password }) {
    // Buscar usuario
    const user = await UserModel.findByEmail(email);
    if (!user) {
      const err = new Error('Credenciales incorrectas');
      err.statusCode = 401;
      throw err;
    }

    // Verificar contraseña
    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      const err = new Error('Credenciales incorrectas');
      err.statusCode = 401;
      throw err;
    }

    // Actualizar último login
    await UserModel.updateLastLogin(user.id);

    // Generar token
    const token = AuthService.generateToken(user);

    // No devolver el hash de la contraseña
    const { password_hash, ...safeUser } = user;
    return { user: safeUser, token };
  },

  // Generar JWT
  generateToken(user) {
    return jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      SECRET,
      { expiresIn: EXPIRES }
    );
  },

  // Verificar y decodificar JWT
  verifyToken(token) {
    try {
      return jwt.verify(token, SECRET);
    } catch (err) {
      const e = new Error('Token inválido o expirado');
      e.statusCode = 401;
      throw e;
    }
  }
};

module.exports = AuthService;
