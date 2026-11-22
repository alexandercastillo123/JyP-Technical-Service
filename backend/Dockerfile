# ============================================================================
# J&P Technical Service — Backend (Node.js + Express + TypeScript)
# Multi-stage: dependencias -> compilación -> imagen de producción
# ============================================================================

# ---------- Etapa 1: dependencias ----------
FROM node:24-alpine AS deps
WORKDIR /app

# Se copian solo los manifiestos para aprovechar la caché de capas
COPY package.json package-lock.json ./
RUN npm ci

# ---------- Etapa 2: compilación ----------
FROM deps AS build
WORKDIR /app

COPY tsconfig.json ./
COPY src ./src

# tsc + tsc-alias -> genera /app/dist
RUN npm run build

# ---------- Etapa 3: runtime ----------
FROM node:24-alpine AS production
WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000 \
    UPLOAD_DIR=public/uploads

# Solo dependencias de producción
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Artefactos compilados
COPY --from=build --chown=node:node /app/dist ./dist

# Directorio de uploads (se respalda con un volumen en docker-compose)
RUN mkdir -p /app/public/uploads && chown -R node:node /app/public

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health >/dev/null 2>&1 || exit 1

CMD ["node", "dist/index.js"]
