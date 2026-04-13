#!/bin/bash
# start-all.sh — Inicia todos los microservicios
# Uso: bash start-all.sh

echo ""
echo "╔══════════════════════════════════════╗"
echo "║   🌋 DISASTER MONITOR — START ALL   ║"
echo "╚══════════════════════════════════════╝"
echo ""

# Colores
RED='\033[0;31m'; CYAN='\033[0;36m'; GREEN='\033[0;32m'; NC='\033[0m'

# Verificar que .env existe en cada servicio
for svc in api-gateway services/auth-service services/event-service services/alert-service services/history-service; do
  if [ ! -f "$svc/.env" ]; then
    echo -e "${RED}⚠️  Falta $svc/.env (copia .env.example y edítalo)${NC}"
  fi
done

echo -e "${CYAN}Iniciando microservicios...${NC}"
echo ""

# Iniciar en background
# ... (parte de arriba del script igual)

# Iniciar en background con la ruta correcta
(cd api-gateway && node index.js) &
PID_GW=$!
echo -e "🌐 API Gateway   → http://localhost:3000   (PID $PID_GW)"

sleep 0.5

(cd services/auth-service && node index.js) &
PID_AUTH=$!
echo -e "🔐 auth-service  → http://localhost:3001   (PID $PID_AUTH)"

sleep 0.5

(cd services/event-service && node index.js) &
PID_EVT=$!
echo -e "🌊 event-service → http://localhost:3002   (PID $PID_EVT)"

sleep 0.5

(cd services/alert-service && node index.js) &
PID_ALR=$!
echo -e "🚨 alert-service → http://localhost:3003   (PID $PID_ALR)"

sleep 0.5

(cd services/history-service && node index.js) &
PID_HST=$!
echo -e "📊 history-service → http://localhost:3004   (PID $PID_HST)"

# ... (resto del script igual)

echo ""
echo -e "${GREEN}✅ Todos los servicios iniciados${NC}"
echo ""
echo "Documentación Swagger:"
echo "  auth    → http://localhost:3001/docs"
echo "  events  → http://localhost:3002/docs"
echo "  alerts  → http://localhost:3003/docs"
echo "  history → http://localhost:3004/docs"
echo ""
echo "Frontend: abre frontend/pages/login.html con Live Server (VSCode)"
echo ""
echo "Presiona Ctrl+C para detener todo"
echo ""

# Esperar y matar todo al salir
trap "echo ''; echo 'Deteniendo...'; kill $PID_GW $PID_AUTH $PID_EVT $PID_ALR $PID_HST 2>/dev/null; exit" INT TERM
wait
