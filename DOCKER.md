# Despliegue con Docker — Web + Backend

Este repositorio incluye dos imágenes independientes:

| Servicio | Imagen | Contenido | Puerto |
|----------|--------|-----------|--------|
| `backend` | `jyp-technical-service-backend` | API REST + Socket.IO (Node.js/Express compilado) | `3000` |
| `web` | `jyp-technical-service-web` | React/Vite compilado, servido por Nginx + proxy inverso | `8080` |

La app móvil (Flutter) **no** se containeriza.

```
Navegador ──▶ web:80 (Nginx) ──▶ /api, /uploads, /socket.io ──▶ backend:3000 ──▶ MySQL (host)
```

El frontend se compila con `VITE_API_URL=/`, por lo que llama al **mismo origen** y Nginx
reenvía las peticiones al backend. Así no hay problemas de CORS en el navegador.

---

## 1. Requisitos

- Docker Desktop / Docker Engine con Compose v2
- MySQL accesible (local o remoto) con la base `servicio_tecnico` importada:

```bash
mysql -u root -p < base_de_datos/Servicio_tecnico.sql
mysql -u root -p < base_de_datos/data_pruebas.sql
```

---

## 2. Configurar variables de entorno

```bash
cp .env.example .env
```

Edita `.env` y ajusta al menos:

- `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`
- `JWT_SECRET`
- `CORS_ORIGIN` (debe coincidir con el puerto web, por defecto `http://localhost:8080`)
- `GMAIL_USER` / `GMAIL_APP_PASSWORD` si quieres OTP por correo
- `CULQI_*` si vas a usar pagos reales

> El backend lee `DB_PASS`. Compose lo rellena desde `DB_PASSWORD` (o `DB_PASS` si lo defines).

---

## 3. Levantar los contenedores

```bash
docker compose up -d --build
```

Servicios disponibles:

- Web: <http://localhost:8080>
- API: <http://localhost:3000/api>
- Swagger: <http://localhost:3000/api-docs>
- Health check: <http://localhost:3000/health>

Ver logs:

```bash
docker compose logs -f backend
docker compose logs -f web
```

Detener:

```bash
docker compose down
```

Detener y borrar los uploads persistidos:

```bash
docker compose down -v
```

---

## 4. Producción

1. Cambia `NODE_ENV=production`.
2. Define `CULQI_SECRET_KEY` y `CULQI_WEBHOOK_SECRET` (el backend no inicia sin ellas).
3. Usa un `JWT_SECRET` largo y aleatorio.
4. Ajusta `CORS_ORIGIN` al dominio real (ej. `https://app.midominio.com`).
5. Coloca un proxy TLS (Caddy, Traefik, Nginx externo o el balanceador del proveedor)
   delante del puerto `8080`.

Para apuntar el frontend a un API en otro dominio, define en `.env`:

```env
VITE_API_URL=https://api.midominio.com
```

Y reconstruye solo el frontend:

```bash
docker compose build web
docker compose up -d
```

> `VITE_API_URL` se incrusta en el bundle al **construir**; cambiarlo requiere rebuild.

---

## 5. Notas

- **Uploads**: el volumen nombrado `jyp_uploads` persiste en `/app/public/uploads`
  (fotos DNI, certificados, evidencias, avatares, productos).
- **MySQL en el host**: `DB_HOST=host.docker.internal` funciona en Windows/macOS y,
  gracias a `extra_hosts`, también en Linux.
- **MySQL en Docker**: si agregas un servicio `mysql` a Compose, usa su nombre como
  `DB_HOST` y asegúrate de que el backend dependa de él.
- **Socket.IO**: Nginx reenvía `/socket.io/` con cabeceras de upgrade y timeout largo.
- **Tamaño de subida**: Nginx acepta hasta 10 MB por petición; el backend limita cada
  archivo a 5 MB.

---

## Archivos agregados

```
docker-compose.yml
.env.example
backend/Dockerfile
backend/.dockerignore
jyp_technical_service_web/Dockerfile
jyp_technical_service_web/.dockerignore
jyp_technical_service_web/nginx.conf
```
