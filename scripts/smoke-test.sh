#!/usr/bin/env bash
# Prueba de humo de la API: estado, sesión, permisos, productos y una venta completa.
#
# Escribe datos (crea un producto y una venta y luego borra el producto), así que es para
# local o staging, nunca para producción.
#
#   BASE_URL=http://localhost:8080 ADMIN_PASSWORD=... ./scripts/smoke-test.sh
#
# Si la cuenta admin aún tiene la contraseña inicial, define NEW_ADMIN_PASSWORD y el script
# hace el cambio obligatorio antes de seguir.
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:8080}"
ADMIN_USER="${ADMIN_USER:-admin}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:?Define ADMIN_PASSWORD}"
NEW_ADMIN_PASSWORD="${NEW_ADMIN_PASSWORD:-}"

failures=0
body_file="$(mktemp)"
trap 'rm -f "$body_file"' EXIT

pass() { printf '  \033[32mOK\033[0m   %s\n' "$1"; }
fail() { printf '  \033[31mFALLA\033[0m %s\n' "$1"; failures=$((failures + 1)); }

# request MÉTODO RUTA [TOKEN] [JSON] → deja el cuerpo en $body_file e imprime el código HTTP.
request() {
  local method="$1" path="$2" token="${3:-}" data="${4:-}"
  local args=(-sS -o "$body_file" -w '%{http_code}' -X "$method" "$BASE_URL$path")
  [[ -n "$token" ]] && args+=(-H "Authorization: Bearer $token")
  [[ -n "$data" ]] && args+=(-H 'Content-Type: application/json' --data "$data")
  curl "${args[@]}"
}

# field NOMBRE → valor de un campo simple del último cuerpo (texto, número o booleano).
field() {
  grep -o "\"$1\":\(\"[^\"]*\"\|[^,}]*\)" "$body_file" | head -1 | cut -d: -f2- | tr -d '"'
}

expect() {
  local description="$1" expected="$2" actual="$3"
  if [[ "$actual" == "$expected" ]]; then pass "$description"; else fail "$description (esperado $expected, llegó $actual)"; fi
}

echo "Prueba de humo contra $BASE_URL"

echo "Estado"
expect "GET /api/health responde" 200 "$(request GET /api/health)"
expect "la base de datos está conectada" connected "$(field database)"

echo "Seguridad"
expect "sin token, /api/products pide autenticación" 401 "$(request GET /api/products)"
expect "credenciales falsas se rechazan" 401 \
  "$(request POST /api/auth/login '' '{"username":"no-existe","password":"incorrecta"}')" # secret-scan:allow (credenciales falsas a propósito)

echo "Sesión"
expect "el administrador ingresa" 200 \
  "$(request POST /api/auth/login '' "{\"username\":\"$ADMIN_USER\",\"password\":\"$ADMIN_PASSWORD\"}")"
token="$(field token)"
if [[ "$(field mustChangePassword)" == "true" ]]; then
  if [[ -z "$NEW_ADMIN_PASSWORD" ]]; then
    fail "la cuenta debe cambiar su contraseña: define NEW_ADMIN_PASSWORD"
    exit 1
  fi
  expect "con la contraseña inicial, la API exige cambiarla" 403 "$(request GET /api/products "$token")"
  expect "cambio de contraseña obligatorio" 200 "$(request PUT /api/auth/password "$token" \
    "{\"currentPassword\":\"$ADMIN_PASSWORD\",\"newPassword\":\"$NEW_ADMIN_PASSWORD\"}")"
  token="$(field token)"
fi

echo "Productos y ventas"
expect "lista de productos" 200 "$(request GET /api/products "$token")"
expect "crear producto" 201 "$(request POST /api/products "$token" \
  "{\"name\":\"Smoke $(date +%s)\",\"price\":1000,\"stock\":5,\"minStock\":1,\"category\":\"Pruebas\"}")"
product_id="$(field id)"
expect "registrar venta de 2 unidades" 201 "$(request POST /api/sales "$token" \
  "{\"items\":[{\"productId\":$product_id,\"quantity\":2}]}")"
expect "el total lo calcula el servidor" 2000 "$(field total)"
expect "consultar producto" 200 "$(request GET "/api/products/$product_id" "$token")"
expect "el stock bajó a 3" 3 "$(field stock)"
expect "la sobreventa se rechaza" 409 "$(request POST /api/sales "$token" \
  "{\"items\":[{\"productId\":$product_id,\"quantity\":10}]}")"
expect "historial de ventas" 200 "$(request GET '/api/sales?limit=5' "$token")"
expect "datos del negocio" 200 "$(request GET /api/business "$token")"
expect "borrar el producto de prueba" 204 "$(request DELETE "/api/products/$product_id" "$token")"

echo
if (( failures > 0 )); then
  echo "Resultado: $failures verificación(es) fallaron"
  exit 1
fi
echo "Resultado: todo en orden"
