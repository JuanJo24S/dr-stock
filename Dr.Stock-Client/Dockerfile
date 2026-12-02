# Frontend de Dr.Stock para docker compose: se compila con Node y lo sirve nginx,
# que además reenvía /api y /ws al servicio `backend` (ver nginx/nginx.conf).
#
# La configuración "docker" de Angular usa environment.docker.ts (apiUrl: '/api'),
# así que la imagen no depende de la URL pública del backend.

# ---------- Compilación ----------
FROM node:20-alpine AS build
WORKDIR /app
ENV NG_CLI_ANALYTICS=false

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npx ng build --configuration docker

# ---------- Servidor ----------
FROM nginx:1.27-alpine

COPY nginx/nginx.conf /etc/nginx/conf.d/default.conf
COPY nginx/security-headers.conf /etc/nginx/snippets/security-headers.conf
COPY --from=build /app/dist/dr.stock-client/browser /usr/share/nginx/html

EXPOSE 80
