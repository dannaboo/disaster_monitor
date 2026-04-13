// frontend/js/api.js
// Wrapper central para todas las peticiones al backend

const API_BASE = 'http://localhost:3000/api';  // API Gateway

const API = {

  // Petición genérica CORREGIDA
  async request(method, path, body = null) {
    const token = localStorage.getItem('token');

    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    };

    if (body) options.body = JSON.stringify(body);

    const response = await fetch(`${API_BASE}${path}`, options);

    // 1. PRIMERO validamos si la respuesta es OK
    if (!response.ok) {
      // Intentamos leer el error solo si hay contenido, si no, usamos un mensaje genérico
      let errorMsg = `Error ${response.status}`;
      try {
        const errorData = await response.json();
        errorMsg = errorData.error || errorData.message || errorMsg;
      } catch (e) {
        // Si no es JSON, no pasa nada, ya tenemos el errorMsg genérico
      }

      // Manejo de token expirado
      if (response.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (!window.location.pathname.includes('login')) {
          window.location.href = 'login.html';
        }
      }
      throw new Error(errorMsg);
    }

    // 2. SOLO SI ES OK, intentamos leer el JSON
    return await response.json();
  },

  get(path)         { return this.request('GET',    path); },
  post(path, body)  { return this.request('POST',   path, body); },
  put(path, body)   { return this.request('PUT',    path, body); },
  patch(path, body) { return this.request('PATCH',  path, body); },
  del(path)         { return this.request('DELETE', path); },

  // Helpers de sesión
  getUser()  { return JSON.parse(localStorage.getItem('user') || 'null'); },
  getToken() { return localStorage.getItem('token'); },
  isLoggedIn() { return !!this.getToken(); },

  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = 'login.html';
  }
};

// Protección de rutas: si no hay token, ir al login
function requireAuth() {
  if (!API.isLoggedIn()) {
    window.location.href = 'login.html';
  }
}

// Mostrar toast global
function showToast(msg, type = 'info', duration = 3000) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <div style="display:flex;align-items:center;gap:8px">
      <span>${msg}</span>
      <button onclick="this.closest('.toast').remove()"
              style="margin-left:auto;background:none;border:none;color:inherit;cursor:pointer;font-size:18px;line-height:1">
        &times;
      </button>
    </div>`;
  document.body.appendChild(toast);
  setTimeout(() => toast?.remove(), duration);
}
