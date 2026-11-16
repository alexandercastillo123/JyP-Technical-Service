# Backend API — Servicio Técnico J&P
> **Sistema Multiplataforma para Intermediación de Soporte IT y E-Commerce**  
> API REST con Node.js, Express, TypeScript, Socket.IO, MySQL y Pasarela Culqi bajo Clean Architecture (DDD-lite).

---

## 📚 Documentación Técnica Detallada

La documentación arquitectónica y especificación módulo por módulo se encuentra modularizada y clasificada en:

### 1. Base de Datos (`docs/database/`)
- [🗺️ Índice y Mapa de Dominios de la Base de Datos](../docs/database/README.md)
- [📋 01. Estructura y Tablas (22 tablas + 2 vistas)](../docs/database/01_ESTRUCTURA_Y_TABLAS.md)
- [📖 02. Diccionario de Datos Campo por Campo](../docs/database/02_DICCIONARIO_DE_DATOS.md)
- [🛠️ 03. Gaps Detectados, Correcciones y Nuevas Tablas](../docs/database/03_ANALISIS_GAPS_Y_MEJORAS.md)

### 2. Módulos del Backend (`docs/backend/`)
- [🏠 Índice Maestro del Plan Backend y Repartición del Equipo](../docs/backend/README.md)
- [🔐 Módulo 01: Auth, Registro Multi-Rol, Fotos DNI y Códigos Gmail](../docs/backend/01_MODULO_AUTH_USUARIOS.md)
- [🧮 Módulo 02: Servicios, Cotizador Algorítmico y Ciclo inDrive](../docs/backend/02_MODULO_SERVICIOS_COTIZADOR.md)
- [🚗 Módulo 03: Técnicos, Negociación inDrive y Despacho GPS](../docs/backend/03_MODULO_TECNICOS_NEGOCIACION.md)
- [💬 Módulo 04: Chat Seguro en Tiempo Real y WebSockets](../docs/backend/04_MODULO_CHAT_WEBSOCKETS.md)
- [🛒 Módulo 05: Tienda E-Commerce, Sucursales y Pasarela Culqi](../docs/backend/05_MODULO_STORE_CULQI.md)
- [⭐ Módulo 06: Calificaciones, Penalizaciones y Seguridad](../docs/backend/06_MODULO_RATINGS_PENALIZACIONES.md)
- [📊 Módulo 07: Panel de Administración Web y Business Intelligence](../docs/backend/07_MODULO_ADMIN_WEB_BI.md)
- [🔔 Módulo 08: Notificaciones Push/In-App y Billetera Técnica](../docs/backend/08_MODULO_NOTIFICACIONES_WALLET.md)

---

## 📁 Estructura del Código Fuente (`src/`)

```
backend/
├── src/
│   ├── config/              # Swagger, Socket.IO, conexión MySQL
│   ├── shared/              # Middlewares de JWT, manejo central de errores
│   └── modules/             # Módulos bajo Clean Architecture (DDD-lite)
│       ├── auth/            # Módulo 01: Identidad y usuarios
│       ├── services/        # Módulo 02: Solicitudes y algoritmo cotizador
│       ├── technicians/     # Módulo 03: Postulaciones y negociación inDrive
│       ├── chat/            # Módulo 04: Salas y mensajes en vivo
│       ├── store/           # Módulo 05: Productos, órdenes y Culqi
│       ├── ratings/         # Módulo 06: Reseñas y penalizaciones
│       └── admin/           # Módulo 07: Acreditación y métricas Web
├── .env.example
├── package.json
└── tsconfig.json
```

---

## ⚙️ Configuración y Ejecución

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env
# Configurar DB_HOST, DB_USER, DB_PASSWORD, DB_NAME=servicio_tecnico, CULQI_SECRET_KEY, JWT_SECRET

# 3. Poblar base de datos en MySQL
mysql -u root -p < ../base_de_datos/Servicio_tecnico.sql
mysql -u root -p < ../base_de_datos/data_pruebas.sql

# 4. Iniciar en modo desarrollo
npm run dev
```

- **API Base:** `http://localhost:3000/api`
- **Documentación Swagger UI:** `http://localhost:3000/api-docs`
- **Health Check:** `http://localhost:3000/health`
