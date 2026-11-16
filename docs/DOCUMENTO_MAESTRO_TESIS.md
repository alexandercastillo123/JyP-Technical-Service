# Documento Maestro de Tesis y Especificación del Sistema
## Servicio Técnico J&P — Plataforma Multiplataforma para Intermediación de Soporte IT y E-Commerce

**Versión:** 2.0 (Reestructuración Integral)  
**Fecha de Actualización:** Octubre 2026  
**Empresa Beneficiaria:** Servicio Técnico J&P  
**Proyecto de Tesis:** Optimización del Sistema GIS Móvil para Intermediación Segura de Soporte Técnico Informático mediante Modelo de Negociación Colaborativa (Tipo inDrive), Cotizador Algorítmico y E-Commerce de Sucursales con Pasarela Culqi.

---

## 1. Resumen Ejecutivo y Justificación de la Tesis

### 1.1 Contexto y Limitaciones del Sistema Previo
El sistema móvil GIS previo (*Dimitrijevich, 2025*) introdujo la geolocalización de técnicos y la asignación básica de órdenes de trabajo. Sin embargo, presentó cuellos de botella operativos que limitaron su adopción:
1. **Asignación Rígida:** El sistema asignaba automáticamente al técnico más cercano sin permitir negociación de tarifas, generando rechazos frecuentes tanto de clientes como de técnicos.
2. **Falta de un Cotizador Inteligente:** Los precios no tenían sustento algorítmico, provocando solicitudes con montos inviables (ej. "S/ 1.00") o sobreprecios abusivos.
3. **Ausencia de Catálogo de Productos para Sucursales:** Las tiendas físicas de J&P y asociadas no disponían de un canal virtual para comercializar partes, piezas y repuestos.
4. **Vulnerabilidades en Privacidad:** Comunicación abierta previa a la aceptación que generaba spam o acoso.
5. **Opacidad en la Trazabilidad:** Ausencia de estados intermedios confiables entre la salida del técnico y el inicio real de la reparación a domicilio.

### 1.2 La Solución Optimizada
El presente proyecto soluciona estas limitaciones mediante una plataforma integral con:
- **Flujo de Intermediación tipo inDrive para Servicios Técnicos:** Publicación con presupuesto sugerido por algoritmo, postulación abierta de técnicos y tiendas con ofertas/contrapropuestas, candado estricto de chat hasta aceptación, seguimiento GPS de estados en vivo (`EN_CAMINO` $\rightarrow$ `EN_PUNTO` con cuenta regresiva $\rightarrow$ `EN_PROGRESO` $\rightarrow$ `COMPLETADO`), calificaciones bidireccionales y penalización estricta por cancelaciones injustificadas.
- **Pago de Servicios Fuera de la App:** Para los servicios técnicos, el pago se efectúa directamente entre cliente y especialista (efectivo, Yape/Plin directo al finalizar), eliminando fricción financiera en la plataforma.
- **Módulo E-Commerce con Pasarela Culqi Exclusivo para Productos:** Carritos de compra independientes por tienda física, con cobro seguro mediante tarjeta y código QR de Culqi o contraentrega, con trazabilidad de despacho a cargo de la tienda.
- **Arquitectura de Roles Diferenciada:** Panel de Administración exclusivo en entorno Web (debido a la alta densidad de datos analíticos, padrón de técnicos y auditorías), mientras que Clientes, Sucursales y Técnicos disponen de acceso multiplataforma (Web y Móvil).

---

## 2. Arquitectura del Monorepo y Convenciones Técnicas

```
JyP-Technical-Service/
├── base_de_datos/
│   ├── Servicio_tecnico.sql        # DDL consolidado (Tablas, Índices, FKs, Vistas)
│   └── data_pruebas.sql            # Semillas y datos de prueba realistas (Lima, Perú)
├── docs/                           # Documentación técnica centralizada
│   ├── DOCUMENTO_MAESTRO_TESIS.md  # [ESTE ARCHIVO] Especificación definitiva
│   ├── ARQUITECTURA.md             # Clean Architecture + DDD-lite
│   ├── FLUJOS.md                   # Diagramas y estados
│   ├── ESTADO.md                   # Gestión de estado (Riverpod / React)
│   ├── SOCKET_IO.md                # Eventos WebSocket en tiempo real
│   └── DATOS_MOCK.md               # Especificación de MockDatabases
├── jyp_technical_service_mobile/   # Flutter 3.x (Riverpod + GoRouter)
├── jyp_technical_service_web/      # React 18 + TypeScript + Vite
└── backend/                        # Node.js + Express + Socket.IO + MySQL
```

### 2.1 Principio de Desarrollo Desacoplado con Mocks
Para permitir iteración ágil y validación visual del flujo sin depender de la conectividad en vivo de una base de datos en desarrollo:
- **Mobile:** La capa `lib/data/mock/mock_database.dart` actúa como *Single Source of Truth* en memoria para todos los repositorios de Flutter.
- **Web:** La clase `src/data/mock/mockDatabase.ts` implementa un patrón observador reactivo con métodos de mutación tipados que notifican a los componentes React.
- **Backend:** Desarrollado en módulos desacoplados bajo Clean Architecture, facilitando la transición final de Mock a API REST/Socket.IO sin alterar la UI.

---

## 3. Matriz de Roles y Reglas de Negocio

| Rol | Plataformas | Propósito Principal |
| :--- | :--- | :--- |
| **Administrador** | **Exclusivo Web** | Auditoría integral, verificación de perfiles y certificados, aprobación de tiendas externas, creación directa de sedes J&P, análisis de cancelaciones e incidencias. |
| **Cliente** | Móvil + Web | Solicitud de servicios con cotizador inDrive, negociación de ofertas, chat seguro, seguimiento en vivo, compras en tienda virtual con Culqi. |
| **Técnico Independiente** | Móvil + Web | Gestión de perfil y certificados, configuración de tarifas base, recepción de solicitudes geográficas, postulación con contrapropuestas, chat y ejecución de órdenes. |
| **Sucursal / Tienda** | Móvil + Web | Publicación de catálogo de productos, gestión de pedidos Culqi, atención de solicitudes directas o del marketplace mediante asignación a sus técnicos internos. |
| **Técnico de Sucursal** | Móvil | Personal adscrito a una tienda específica. Solo recibe órdenes delegadas por su sucursal (no concursa libremente en el marketplace). |

> [!IMPORTANT]
> **Justificación Académica del Administrador Solo en Web:**
> Los módulos de administración involucran inspección detallada de imágenes de DNI y certificados académicos, revisión de expedientes con visores PDF/imagen, cuadros de mando con métricas agregadas, análisis multidimensional de cancelaciones y gestión de inventarios masivos. Implementar esto en una aplicación móvil degradaría la ergonomía y usabilidad requerida para tareas administrativas pesadas.

---

## 4. Flujo de Autenticación, Registro y Verificación

### 4.1 Registro de Clientes
1. Ingreso de nombres, apellidos, teléfono, fecha de nacimiento (validación de mayoría de edad $>18$ años).
2. Número de DNI y subida obligatoria de fotografía frontal y dorsal del documento para control de seguridad.
3. Envío de código de validación de 6 dígitos al correo Gmail.
4. Al ingresar el código correcto, la cuenta se activa automáticamente con estado `es_verificado = 1`.

### 4.2 Registro y Acreditación de Técnicos
El formulario de técnico contempla tres categorías de acreditación:
1. **Certificados de Mayor Prestigio:**
   - Instituciones reconocidas: **SENATI, UNMSM, UNI, CIBERTEC, TECSUP**.
   - Subida de documento probatorio (PDF / imagen).
   - *Proceso:* Cola de revisión prioritaria y rápida en el panel Web del Administrador.
2. **Otros Certificados:**
   - Institutos técnicos locales, centros ocupacionales o cursos independientes.
   - *Proceso:* Cola de revisión extendida; el Administrador dispone de herramientas para corroborar autenticidad antes de autorizar el perfil.
3. **Sin Certificado (Técnico Empírico / Por Oficio):**
   - No adjunta certificado, pero debe completar obligatoriamente un campo de texto con su biografía y experiencia (ej. *"Técnico en Wilson CompuPlaza desde los 18 años, especialista en microsoldadura SMD"*).
   - *Proceso:* Evaluación manual por el Administrador en la Web, quien puede requerir referencias adicionales antes de aprobar o denegar la solicitud.
4. **Mejora Continua del Perfil:**
   - Un técnico activo puede subir nuevos certificados en cualquier momento para aumentar su nivel de acreditación; cada nueva subida queda en estado `PENDIENTE` hasta que el Admin la apruebe en la Web.

### 4.3 Registro de Sucursales y Tiendas
Existen dos vías de alta de sucursales:
1. **Sedes Propias de Servicio Técnico J&P:**
   - Creadas **directamente** por el Administrador desde la interfaz Web sin requerir proceso de solicitud ni aprobación previa.
2. **Tiendas y Talleres Externos:**
   - Realizan el flujo de registro ingresando RUC, razón social, dirección, coordenadas GPS, horario, foto de fachada y licencia de funcionamiento.
   - La cuenta permanece en estado `PENDIENTE` hasta que el Administrador en la Web verifique la documentación física y apruebe el acceso.

---

## 5. El Flujo Central de Servicios: Modelo inDrive

```mermaid
sequenceDiagram
    autonumber
    actor C as Cliente
    participant S as Servidor / Algoritmo
    actor T as Técnicos / Tiendas
    actor Admin as Admin Web

    C->>S: Solicita servicio (categoría, avería, fotos, GPS)
    S-->>C: Cotización sugerida (S/ 50.00 [rango: S/ 36 - S/ 70])
    C->>S: Publica solicitud con presupuesto ajustado (S/ 48.00)
    S->>T: Notificación WebSocket (service:new_request a radio <= 15km)
    T-->>S: Envía Propuesta / Contrapropuesta (S/ 45.00 con tiempo: 30 min)
    S-->>C: Notificación en tiempo real de propuesta (service:new_offer)
    C->>S: Acepta propuesta de Técnico seleccionado
    Note over C,T: ¡CANDADO DE CHAT SE DESBLOQUEA!
    S->>T: Notificación de aceptación (service:assigned)
    C->>T: Chat coordinatorio activado
    T->>S: Estado: EN_CAMINO (GPS activo)
    T->>S: Estado: EN_PUNTO (Llegó a ubicación)
    Note over C,T: Cuenta regresiva de espera (10 min)
    C->>S: Confirma INICIO_TRABAJO
    T->>S: Marca TRABAJO_FINALIZADO
    C->>T: Pago directo fuera de app (Efectivo / Yape personal)
    C->>S: Califica al Técnico (1-5 estrellas + reseña)
    T->>S: Califica al Cliente (1-5 estrellas + reseña)
```

### 5.1 Algoritmo Inteligente de Estimación de Precios
Para proteger el ecosistema contra precios inviables o abusivos:
1. **Cálculo Base Multivariable:**
   El sistema toma:
   - El promedio de tarifas base declaradas por los técnicos de la zona para esa especialidad ($\bar{P}_{\text{técnicos}}$).
   - El precio de referencia de mercado registrado en la base de datos ($P_{\text{mercado}}$).
   - La distancia calculada mediante la fórmula de Haversine desde el punto del servicio hasta las bases técnicas más cercanas.
   - El multiplicador de urgencia (Baja/Normal: 1.0x, Alta: 1.25x, Urgente: 1.50x).
2. **Regla de Márgenes Estrictos (Anti-1 Sol):**
   $$\text{Margen Mínimo} = \max(\text{Precio Estimado} \times 0.75, 35.00 \text{ PEN})$$
   $$\text{Margen Máximo} = \text{Precio Estimado} \times 1.40$$
   - Ni el cliente puede ofertar por debajo de este margen ni ningún técnico puede ofertar por encima de la tolerancia máxima.

### 5.2 Propuestas y Contrapropuestas
- Técnicos independientes y tiendas cercanas pueden postular a la solicitud.
- Cada postulante envía su precio propuesto (igual al cliente o una contrapropuesta dentro del margen), tiempo estimado de llegada y descripción de herramientas que llevará.
- El cliente analiza en tiempo real las fichas de los postulantes (estrellas, servicios completados, certificados validados) y elige con total autonomía.

### 5.3 Candado de Privacidad y Chat Seguro
- **Antes de aceptar una propuesta:** No existe canal de comunicación privado ni intercambio de teléfonos, protegiendo a ambas partes contra acoso y spam.
- **Tras aceptar:** Se desbloquea de inmediato la sala de chat (`ChatSala`) asociada a la orden de servicio.

### 5.4 Estados Operativos en Domicilio
1. `ASIGNADO`: Cita programada y chat desbloqueado.
2. `EN_CAMINO`: Técnico o tienda notifica que salió al domicilio con visualización en mapa.
3. `EN_PUNTO`: El técnico llega a la puerta del cliente. Se activa una **cuenta regresiva visible de espera (10 minutos)** para evitar tiempos muertos.
4. `EN_PROGRESO`: Ambas partes validan el inicio efectivo de la labor técnica en el equipo.
5. `CONFIRMADO` / `COMPLETADO`: Trabajo concluido a satisfacción.
6. **Pago Directo (Sin Culqi en Servicios):** El cliente abona el importe acordado directamente al técnico (efectivo, Yape/Plin personal).
7. **Calificación Mutua:** Cliente califica al técnico y técnico califica al cliente, retroalimentando la reputación comunitaria.

### 5.5 Penalización por Cancelación Abusiva
- Si un usuario cancela después de haberse asignado la cita:
  - Debe ingresar obligatoriamente un motivo detallado ($\ge 10$ caracteres).
  - Se le advierte que la cancelación resta **-0.20 estrellas** en su calificación promedio y suma a su contador histórico de cancelaciones.
  - La penalización se registra formalmente en `PenalizacionCancelacion`.

---

## 6. Módulo E-Commerce de Tiendas y Sucursales

### 6.1 Carrito Independiente por Tienda (No Carrito Multitienda Global)
Cada sucursal opera su propio inventario y sus propios términos de despacho:
- El cliente añade productos al carrito de la tienda seleccionada (ej. *JyP Miraflores*). Si intenta añadir un producto de otra sucursal, el sistema alerta que debe procesar carritos independientes para salvaguardar la logística.

### 6.2 Pasarela de Pago Culqi Exclusiva para Productos
- En el checkout del carrito, el cliente selecciona:
  - **Culqi Online / QR:** Procesamiento formal con token seguro contra la API de Culqi.
  - **Contraentrega (Efectivo o POS):** Pago al recibir el producto.
- Al confirmarse el cobro por Culqi:
  - Se genera el registro en la tabla `Pedido` con estado `PAGADO` y su ID de cargo `culqi_charge_id`.
  - Se descuenta el stock en la tabla `Producto`.
  - El cliente recibe su comprobante de pedido al correo.

### 6.3 Trazabilidad del Pedido a Cargo de la Tienda
Para mantener el sistema eficiente sin requerir un rol independiente de repartidor:
- La tienda asume la gestión del despacho:
  1. `EN_PREPARACION`: Empaque y revisión de garantía.
  2. `EN_CAMINO`: La tienda entrega el paquete al motorizado o personal de reparto y marca el avance en su panel (notificando al cliente con push).
  3. `EN_PUNTO_ENTREGA`: El repartidor llega a la dirección de entrega; la tienda actualiza el estado y el cliente es avisado para recibir su paquete.
  4. `ENTREGADO`: Cliente y tienda confirman la recepción conforme.

---

## 7. Módulo de Administración (Panel Web Centralizado)

El Administrador accede únicamente desde la aplicación Web para desempeñar:
1. **Bandeja de Acreditación de Técnicos:**
   - Filtro de solicitudes entrantes ordenadas por prioridad: **Alto Prestigio** (SENATI/UNMSM), **Otros Institutos** y **Empíricos**.
   - Visor de documentos de DNI (frontal/dorsal) y certificados adjuntos.
   - Acciones: Aprobar acreditación, solicitar subsanación o rechazar con motivo justificado.
2. **Bandeja de Sucursales Externas:**
   - Revisión de RUC, fotos de fachada física y licencias de funcionamiento.
   - Activación de pasarela y permisos de venta.
3. **Gestor Directo de Sedes J&P:**
   - Alta inmediata de nuevas sucursales propias de la empresa sin validaciones externas.
4. **Panel de Métricas y Business Intelligence:**
   - Métricas de demanda de soporte por categoría y distrito.
   - Historial de cancelaciones y motivos recurrentes.
   - Supervisión de reportes de incidencia (prevención de acoso y conducta indebida).
   - Mantenimiento del catálogo maestro de categorías y servicios.

---

## 8. Diagnóstico del Estado Actual del Monorepo (Gap Analysis)

### 8.1 Base de Datos (`base_de_datos/`)
| Componente | Estado Previo | Estado Actual | Observación |
| :--- | :---: | :---: | :--- |
| `Servicio_tecnico.sql` | Mezclaba DDL con datos de prueba parciales | **100% Limpio y Consolidado** | Esquema DDL puro, tipos ENUM estrictos, claves foráneas e índices. |
| `data_pruebas.sql` | Inexistente | **Creado y Poblado** | Semillas de Admin, Clientes, Técnicos con certificados, Sucursales y Pedidos. |
| Tabla `CertificadoTecnico` | Inexistente | **Implementada** | Soporta niveles de prestigio y flujo de aprobación por Admin. |
| Tabla `TarifaTecnicoServicio` | Inexistente | **Implementada** | Alimenta las tarifas declaradas para el algoritmo de cotización. |
| Tabla `ReferenciaPrecioMercado`| Inexistente | **Implementada** | Benchmark de precios de mercado. |
| Estados inDrive en `SolicitudServicio` | Incompletos | **100% Mapeados** | `EN_CAMINO`, `EN_PUNTO` con espera, `EN_PROGRESO`, `CONFIRMADO`. |
| Solicitudes Directas a Sucursal | No contemplado | **Implementado** | Columna `tipo_solicitud` y asignación de técnicos internos. |

### 8.2 Frontend Móvil (`jyp_technical_service_mobile/`)
| Módulo / Pantalla | Estado | Tareas Pendientes para Alineación Completa |
| :--- | :---: | :--- |
| `auth/register_client_screen.dart` | Avanzado | Integrar carga de foto DNI frontal/dorsal para validación de mayoría de edad. |
| `auth/register_technician_screen.dart` | Avanzado | Incorporar selector de nivel de certificado (Alto prestigio, Otros, Empírico con caja explicativa). |
| `auth/register_branch_screen.dart` | Avanzado | Incorporar subida de foto de fachada y datos comerciales de la tienda. |
| `client/service_request_screen.dart` | Funcional | Conectar con el widget de cotización algorítmica y control de margen anti-1 sol. |
| `client/searching_technician_screen.dart`| Funcional | Mostrar propuestas y contrapropuestas de técnicos y tiendas con candado de chat. |
| `client/appointment_detail_screen.dart` | Funcional | Incorporar cuenta regresiva al llegar al punto y confirmación de inicio de trabajo. |
| `client/branch_catalog_screen.dart` & `cart_screen.dart` | Funcional | Garantizar carrito exclusivo por tienda y pasarela Culqi solo para productos. |
| `technician/client_requests_screen.dart` | Funcional | Permitir enviar propuestas con monto sugerido o contrapropuesta justificada. |
| `technician/tech_appointment_detail_screen.dart` | Funcional | Flujo de estados: Marcar en camino $\rightarrow$ Marcar en punto $\rightarrow$ Finalizar. |
| `branch/branch_home_screen.dart` | Funcional | Asignación de solicitudes directas a técnicos internos de la sucursal. |

### 8.3 Frontend Web (`jyp_technical_service_web/`)
| Vista / Componente | Estado | Tareas Pendientes para Alineación Completa |
| :--- | :---: | :--- |
| `admin/TechnicianManagementView.tsx` | Presentacional | Agregar modal de inspección de certificados (Alto prestigio vs otros vs empírico) con botones Aprobar/Rechazar. |
| `admin/BranchManagementView` | Por Crear | Vista para aprobar tiendas externas y crear directamente sedes J&P. |
| `admin/AdminOverviewView.tsx` | Funcional | Incorporar gráficos de cancelaciones y categorías más solicitadas. |
| `client/` & `branch/` views | Funcional | Consistencia con carrito por tienda y pasarela Culqi para productos. |
| `mockDatabase.ts` | Robusto | Actualizar estructuras de datos para reflejar las nuevas tablas de certificados y tarifas. |

### 8.4 Backend (`backend/`)
| Módulo | Endpoints Clave Requeridos |
| :--- | :--- |
| `auth` | Subida de DNI/certificados con Multer, validación de código Gmail, login con JWT. |
| `services` | `GET /estimate-price` (algoritmo Haversine + tarifas base), `POST /services`, `POST /:id/cancel` con penalización. |
| `technicians` | `POST /offer` (con contrapropuesta), `POST /accept-offer/:id` (desbloquea chat), `PUT /location`. |
| `chat` | Validación estricta de `chat_habilitado` antes de persistir y emitir mensajes por Socket.IO. |
| `store` | `POST /checkout` (integración con API Culqi cargos), tracking de despacho por tienda. |
| `admin` | `GET /pending-technicians`, `PUT /technicians/:id/verify`, `POST /branches` (creación directa J&P). |

---

## 9. Plan de Ejecución Inmediato

1. **Fase 1 (Base de Datos):** ✅ Completada. DDL limpio en `Servicio_tecnico.sql` y semillas en `data_pruebas.sql`.
2. **Fase 2 (Sincronización de Mocks en Frontend):**
   - Reflejar en `mock_database.dart` (Mobile) y `mockDatabase.ts` (Web) los nuevos campos de certificados, tarifas de técnicos, pedidos de tienda y estados inDrive.
3. **Fase 3 (Vistas del Administrador en Web):**
   - Construir en Web el panel de revisión de certificados de técnicos clasificados por prestigio y la gestión de tiendas externas vs J&P.
4. **Fase 4 (Alineación de Flujos Móviles):**
   - Ajustar las pantallas de registro técnico y de cliente en Flutter con las fotos DNI y certificados.
   - Refinar el ciclo de vida del servicio con la cuenta regresiva en punto y el pago directo (sin Culqi en servicios).
5. **Fase 5 (Validación y Pruebas):**
   - Ejecutar `flutter analyze` y pruebas unitarias de los componentes para asegurar compilación sin errores.
