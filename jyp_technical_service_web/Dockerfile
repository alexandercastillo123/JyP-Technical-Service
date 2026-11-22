# ============================================================================
# J&P Technical Service — Web (React + Vite)
# Multi-stage: build con Node -> servido como estático con Nginx
# ============================================================================

# ---------- Etapa 1: build ----------
FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# URL del API que se incrusta en el bundle (Vite la resuelve en build-time).
# "/" = mismo origen: Nginx hace proxy de /api, /uploads y /socket.io al backend.
# Para apuntar a un API externo: --build-arg VITE_API_URL=https://api.midominio.com
ARG VITE_API_URL=/
ENV VITE_API_URL=${VITE_API_URL}

RUN npm run build

# ---------- Etapa 2: runtime ----------
FROM nginx:1.27-alpine AS production

RUN rm -f /etc/nginx/conf.d/default.conf

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]
