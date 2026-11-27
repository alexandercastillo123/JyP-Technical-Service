# Documentación de Base de Datos — Servicio Técnico J&P
> **Sistema Multiplataforma para Intermediación de Soporte IT y E-Commerce**  
> **Schema:** `servicio_tecnico` (MySQL 8.0+) | **Motor:** InnoDB | **Collation:** `utf8mb4_unicode_ci`

---

## 🗺️ Índice de la Sección de Base de Datos

Esta sección desglosa minuciosamente el modelo de datos relacional que da soporte tanto a la aplicación móvil (Flutter) como a la plataforma web (React) y al backend (Node.js/Express).

| Documento | Descripción | Enlace |
| :--- | :--- | :--- |
| **01. Estructura y Tablas** | Análisis seccionado de las 30 tablas y 6 vistas analíticas organizadas por dominio. | [Ver Documento →](./01_ESTRUCTURA_Y_TABLAS.md) |
| **02. Diccionario de Datos** | Especificación técnica campo por campo: tipos de datos, nulabilidad, llaves, valores ENUM y propósito. | [Ver Documento →](./02_DICCIONARIO_DE_DATOS.md) |
| **03. Gaps, Correcciones y Nuevas Tablas** | Diagnóstico de discrepancias con el Backend/Frontend y especificación de nuevas tablas indispensables (`Notificacion`, `MovimientoBilletera`, etc.). | [Ver Documento →](./03_ANALISIS_GAPS_Y_MEJORAS.md) |
| **04. Auditoría UI ↔ Base de Datos** | Cruce de todas las pantallas móviles/web contra el esquema. **Estado: DDL v2 aplicado** — las 8 tablas y los campos faltantes ya están en `Servicio_tecnico.sql`. | [Ver Documento →](./04_AUDITORIA_UI_VS_BD.md) |
| **05. Diagrama ER** | Diagrama Entidad-Relación completo: 31 entidades, 60 FK con cardinalidad, matriz de relaciones, diagramas por dominio y casos especiales. | [Ver Documento →](./05_DIAGRAMA_ER.md) · [Fuente `.mmd` →](./diagrama_er.mmd) |

---

## 🏛️ Mapa Relacional por Dominios de Negocio

El esquema se organiza en **6 Dominios Funcionales**. Este mapa es una vista simplificada;
la versión completa con cardinalidad, claves y atributos está en
[**05. Diagrama ER**](./05_DIAGRAMA_ER.md).

```mermaid
graph TD
    subgraph DOMINIO_USUARIOS["1. Usuarios, Roles y Acreditación"]
        U[Usuario]
        CL[Cliente]
        CV[CodigoValidacion]
        T[Tecnico]
        CT[CertificadoTecnico]
    end

    subgraph DOMINIO_SUCURSALES["2. Sucursales y Tiendas Físicas"]
        S[Sucursal]
    end

    subgraph DOMINIO_CATALOGO["3. Catálogo Técnico y Algoritmo"]
        CAT[Categoria]
        ESP[Especialidad]
        TAR[TarifaTecnicoServicio]
        REF[ReferenciaPrecioMercado]
    end

    subgraph DOMINIO_SERVICIOS["4. Servicios y Negociación inDrive"]
        UB[Ubicaciones]
        SS[SolicitudServicio]
        IMG[Imagen_Solicitud]
        OFT[OfertasTecnico]
    end

    subgraph DOMINIO_INTERACCION["5. Comunicación, Calidad y Seguridad"]
        CS[ChatSala]
        MC[MensajeChat]
        RES[Resena]
        PEN[PenalizacionCancelacion]
        REP[ReporteIncidencia]
    end

    subgraph DOMINIO_ECOMMERCE["6. E-Commerce y Pasarela Culqi"]
        PROD[Producto]
        PED[Pedido]
        DP[DetallePedido]
    end

    %% Relaciones principales
    U --> CL
    U --> T
    U --> S
    U --> CV
    T --> CT
    T --> TAR
    ESP --> TAR
    CAT --> ESP
    ESP --> REF
    CL --> UB
    CL --> SS
    CAT --> SS
    ESP --> SS
    S --> SS
    T --> SS
    SS --> IMG
    SS --> OFT
    T --> OFT
    S --> OFT
    SS --> CS
    CS --> MC
    SS --> RES
    U --> RES
    SS --> PEN
    U --> PEN
    U --> REP
    SS --> REP
    S --> PROD
    U --> PED
    S --> PED
    PED --> DP
    PROD --> DP
```

---

## 🧭 Integración con Frontend y Backend

- **Frontend Mobile (`jyp_technical_service_mobile`):** Consume principalmente los dominios de *Servicios inDrive*, *Ofertas*, *Chat*, *Catálogo de Tienda*, *Checkout Culqi* y *Billetera Técnica*.
- **Frontend Web (`jyp_technical_service_web`):** Consume todos los dominios y tiene uso exclusivo del módulo de *Acreditación de Certificados*, *Aprobación de Tiendas*, *Gestión de Categorías Maestro* y *Auditoría de Incidencias/Cancelaciones*.
- **Backend (`backend/src/`):** Implementado con pool de conexiones `mysql2` bajo Clean Architecture (`src/modules/*`), ejecutando transacciones seguras con `ACID` para pagos y asignaciones.

---

[Ir a: 01. Estructura y Tablas →](./01_ESTRUCTURA_Y_TABLAS.md)
