# 🌋 Disaster Monitor

Sistema de monitoreo de desastres naturales con microservicios Node.js.

---

## 🗂️ Estructura del proyecto

```
disaster-monitor/
├── api-gateway/              ← Enrutador central (puerto 3000)
│   ├── index.js
│   └── package.json
│
├── services/
│   ├── auth-service/         ← Autenticación JWT (puerto 3001)
│   │   ├── controllers/auth.controller.js
│   │   ├── middleware/auth.middleware.js
│   │   ├── models/user.model.js  db.js
│   │   ├── routes/auth.routes.js
│   │   ├── services/auth.service.js
│   │   ├── index.js
│   │   └── package.json
│   │
│   ├── event-service/        ← CRUD + NASA EONET + USGS (puerto 3002)
│   │   ├── controllers/event.controller.js
│   │   ├── middleware/auth.middleware.js
│   │   ├── models/event.model.js
│   │   ├── routes/event.routes.js
│   │   ├── services/external-api.service.js
│   │   ├── index.js
│   │   └── package.json
│   │
│   ├── alert-service/        ← Alertas (puerto 3003)
│   │   ├── controllers/alert.controller.js
│   │   ├── models/alert.model.js
│   │   ├── routes/alert.routes.js
│   │   ├── index.js
│   │   └── package.json
│   │
│   └── history-service/      ← Historial + estadísticas (puerto 3004)
│       ├── index.js
│       └── package.json
│
├── database/
│   └── init.sql              ← Script completo PostgreSQL
│
├── frontend/
│   ├── css/styles.css
│   ├── js/api.js  dashboard.js
│   └── pages/login.html  dashboard.html
│
├── start-all.sh
└── package.json
```

---

## ⚙️ Requisitos previos

- **Node.js** v18+ → [nodejs.org](https://nodejs.org)
- **PostgreSQL** 14+ → [postgresql.org](https://postgresql.org)
- **VSCode** con extensión **Live Server** (para el frontend)

---

## 🚀 Instalación paso a paso

### 1. Clonar / descargar el proyecto

```bash
# Si usas git:
git clone <tu-repositorio>
cd disaster-monitor

# O simplemente navega a la carpeta del proyecto
cd disaster-monitor
```

### 2. Configurar PostgreSQL

```bash
# Entrar a psql como superusuario
psql -U postgres

# Crear la base de datos
CREATE DATABASE disaster_monitor;
\q

# Ejecutar el script de inicialización
psql -U postgres -d disaster_monitor -f database/init.sql
```

Verifica que se crearon las tablas:
```sql
psql -U postgres -d disaster_monitor
\dt
-- Debe mostrar: categories, users, events, alerts, history
```

### 3. Instalar dependencias de todos los servicios

```bash
# Desde la raíz del proyecto:
npm run install:all

# O manualmente, servicio por servicio:
cd api-gateway && npm install && cd ..
cd services/auth-service && npm install && cd ../..
cd services/event-service && npm install && cd ../..
cd services/alert-service && npm install && cd ../..
cd services/history-service && npm install && cd ../..
```

### 4. Configurar variables de entorno

Copia el archivo `.env.example` de cada servicio y crea un `.env`:

```bash
cp api-gateway/.env.example          api-gateway/.env
cp services/auth-service/.env.example    services/auth-service/.env
cp services/event-service/.env.example   services/event-service/.env
cp services/alert-service/.env.example   services/alert-service/.env
cp services/history-service/.env.example services/history-service/.env
```

**Edita cada `.env`** con tus credenciales de PostgreSQL y un JWT_SECRET seguro.

Ejemplo de `.env`:
```env
PORT=3001
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=TU_PASSWORD_AQUI
DB_NAME=disaster_monitor
JWT_SECRET=mi_secreto_super_seguro_de_mas_de_32_chars_aqui
JWT_EXPIRES_IN=7d
```

### 5. Iniciar todos los servicios

**Opción A — Script automático (recomendado):**
```bash
bash start-all.sh
```

**Opción B — Terminales separadas (mejor para desarrollo):**

Abre 5 terminales y ejecuta en cada una:
```bash
# Terminal 1 — API Gateway
cd api-gateway && npm run dev

# Terminal 2 — Auth Service
cd services/auth-service && npm run dev

# Terminal 3 — Event Service
cd services/event-service && npm run dev

# Terminal 4 — Alert Service
cd services/alert-service && npm run dev

# Terminal 5 — History Service
cd services/history-service && npm run dev
```

### 6. Abrir el frontend

1. Abre VSCode en la carpeta del proyecto
2. Instala la extensión **Live Server** (si no la tienes)
3. Clic derecho sobre `frontend/pages/login.html` → **Open with Live Server**
4. Se abrirá en `http://127.0.0.1:5500/frontend/pages/login.html`

**Credenciales de prueba:**
- Email: `admin@disaster.io`
- Password: `Admin1234!`

---

## 📡 Endpoints principales

| Método | URL | Descripción | Auth |
|--------|-----|-------------|------|
| POST | `/api/auth/register` | Registrar usuario | No |
| POST | `/api/auth/login` | Login → JWT | No |
| GET  | `/api/auth/me` | Perfil propio | ✅ |
| GET  | `/api/events` | Listar eventos | No |
| POST | `/api/events` | Crear evento | ✅ Admin/Analyst |
| PUT  | `/api/events/:id` | Actualizar evento | ✅ Admin/Analyst |
| DELETE | `/api/events/:id` | Eliminar evento | ✅ Admin |
| POST | `/api/events/sync` | Sincronizar APIs | ✅ Admin/Analyst |
| GET  | `/api/alerts` | Listar alertas | No |
| POST | `/api/alerts` | Crear alerta | ✅ Admin/Analyst |
| PATCH | `/api/alerts/:id/read` | Marcar leída | ✅ |
| GET  | `/api/history/stats/overview` | Estadísticas | No |
| GET  | `/api/history/stats/map-data` | Datos del mapa | No |
| GET  | `/api/history/stats/timeline` | Línea de tiempo | No |

---

## 📚 Documentación Swagger

Cada microservicio expone su propia documentación:

| Servicio | URL |
|----------|-----|
| auth-service | http://localhost:3001/docs |
| event-service | http://localhost:3002/docs |
| alert-service | http://localhost:3003/docs |
| history-service | http://localhost:3004/docs |

---

## 🗄️ Base de datos — Entidades

| Tabla | Descripción |
|-------|-------------|
| `categories` | Tipos de desastre (earthquake, wildfire, etc.) |
| `users` | Usuarios del sistema con roles |
| `events` | Eventos de desastre (NASA/USGS/manual) |
| `alerts` | Alertas generadas |
| `history` | Log de sincronizaciones con APIs externas |

---

## 🔄 Sincronización automática

El `event-service` sincroniza automáticamente cada **30 minutos** con:
- **NASA EONET** → `https://eonet.gsfc.nasa.gov/api/v3/events`
- **USGS Earthquake** → `https://earthquake.usgs.gov/fdsnws/event/1/query`

También puedes disparar una sincronización manual desde el dashboard o con:
```bash
curl -X POST http://localhost:3000/api/events/sync \
  -H "Authorization: Bearer TU_TOKEN_JWT"
```

---

## 🐛 Solución de problemas

**"Cannot connect to PostgreSQL"**
→ Verifica que PostgreSQL esté corriendo: `pg_ctl status`
→ Verifica credenciales en el `.env`

**"Port already in use"**
→ Cambia el puerto en el `.env` del servicio correspondiente
→ O mata el proceso: `lsof -ti:3001 | xargs kill`

**"Token inválido"**
→ Verifica que el `JWT_SECRET` sea idéntico en todos los servicios

**El mapa no carga marcadores**
→ Verifica que `history-service` esté corriendo (puerto 3004)
→ Revisa la consola del navegador para errores de CORS

---

## 👤 Roles y permisos

| Rol | Permisos |
|-----|----------|
| `viewer` | Solo lectura |
| `analyst` | Crear/editar eventos y alertas |
| `admin` | Todo, incluyendo eliminar y gestionar usuarios |
