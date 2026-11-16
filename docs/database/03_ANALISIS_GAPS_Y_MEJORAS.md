# 03. Análisis de Gaps, Correcciones y Nuevas Tablas
> [← Diccionario de Datos](./02_DICCIONARIO_DE_DATOS.md) | [Índice de Base de Datos](./README.md) | [Ir al Plan del Backend →](../backend/README.md)

---

## 🔍 1. Diagnóstico de Discrepancias (SQL vs Backend vs Frontends)

Durante la auditoría integral cruzada entre `base_de_datos/Servicio_tecnico.sql`, `backend/src/modules/*`, `jyp_technical_service_mobile` y `jyp_technical_service_web`, se detectaron **4 inconsistencias de nomenclatura** que causan errores en tiempo de ejecución:

| Inconsistencia | En `Servicio_tecnico.sql` | En Repositorios Backend | Archivo Afectado | Solución Recomendada |
| :--- | :--- | :--- | :--- | :--- |
| **Fotos DNI** | `foto_di_frontal_url`<br>`foto_di_dorsal_url` | `foto_dni_frontal_url`<br>`foto_dni_reverso_url` | `admin.repository.ts:24` | Homologar el backend para usar los nombres de `Servicio_tecnico.sql` (`foto_di_frontal_url` y `foto_di_dorsal_url`). |
| **Precios de Servicio**| `precio_estimado_sistema`<br>`precio_final_acordado` | `precio_estimado`<br>`precio_final` | `service.repository.ts:70` | Ajustar queries del backend a los campos exactos de `Servicio_tecnico.sql`. |
| **Usuario Cancelador**| `cancelado_por_usuario_id`| `cancelado_por_id` | `service.repository.ts:130` | Ajustar columna en query de cancelación. |
| **Chat con Sucursal** | `ChatSala.Tecnico_id INT NOT NULL` | Mobile y Web permiten chat directo con Tiendas | `ChatSala` en SQL | Hacer `Tecnico_id INT NULL` y agregar `Sucursal_id INT NULL` para soportar chats cliente $\leftrightarrow$ tienda. |

---

## 🚀 2. Nuevas Tablas Requeridas para Completar Mobile y Web

Para que las pantallas ya construidas en Flutter y las vistas en React funcionen al 100% con persistencia real en MySQL, se deben incorporar las siguientes 3 tablas:

---

### A. Tabla: `Notificacion` (Para `notifications_screen.dart` en Mobile y Campana Web)

```sql
DROP TABLE IF EXISTS `servicio_tecnico`.`Notificacion`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Notificacion` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Usuario_id` INT NOT NULL,
  `titulo` VARCHAR(120) NOT NULL,
  `mensaje` TEXT NOT NULL,
  `tipo` ENUM('SERVICIO_NUEVA_OFERTA', 'SERVICIO_EN_CAMINO', 'SERVICIO_EN_PUNTO', 'SERVICIO_FINALIZADO', 'PEDIDO_ESTADO', 'SISTEMA') NOT NULL DEFAULT 'SISTEMA',
  `referencia_id` INT NULL COMMENT 'ID de SolicitudServicio o Pedido relacionado',
  `leido` TINYINT(1) NOT NULL DEFAULT 0,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_notificacion_usuario` (`Usuario_id` ASC, `leido` ASC) VISIBLE,
  CONSTRAINT `fk_Notificacion_Usuario`
    FOREIGN KEY (`Usuario_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;
```

---

### B. Tabla: `MovimientoBilletera` (Para `tech_wallet_screen.dart` en Mobile y Dashboard Técnico Web)

Actualmente la tabla `Tecnico` tiene `saldo_billetera` pero no existe historial de transacciones. Esta tabla registra el libro diario:

```sql
DROP TABLE IF EXISTS `servicio_tecnico`.`MovimientoBilletera`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`MovimientoBilletera` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Tecnico_id` INT NOT NULL,
  `SolicitudServicio_id` INT NULL COMMENT 'Servicio que originó el ingreso o comisión',
  `tipo_movimiento` ENUM('INGRESO_SERVICIO', 'COMISION_PLATAFORMA', 'RECARGA_SALDO', 'RETIRO_BANCARIO') NOT NULL,
  `monto` DECIMAL(10,2) NOT NULL,
  `saldo_resultante` DECIMAL(10,2) NOT NULL,
  `descripcion` VARCHAR(255) NOT NULL,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_movimiento_tecnico` (`Tecnico_id` ASC) VISIBLE,
  CONSTRAINT `fk_Movimiento_Tecnico`
    FOREIGN KEY (`Tecnico_id`)
    REFERENCES `servicio_tecnico`.`Tecnico` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Movimiento_Solicitud`
    FOREIGN KEY (`SolicitudServicio_id`)
    REFERENCES `servicio_tecnico`.`SolicitudServicio` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;
```

---

### C. Ajuste en `ChatSala` (Soporte de Chats con Tiendas / Sucursales)

```sql
ALTER TABLE `servicio_tecnico`.`ChatSala` 
  MODIFY COLUMN `Tecnico_id` INT NULL,
  ADD COLUMN `Sucursal_id` INT NULL AFTER `Tecnico_id`,
  ADD INDEX `idx_chat_sucursal` (`Sucursal_id` ASC) VISIBLE,
  ADD CONSTRAINT `fk_ChatSala_Sucursal`
    FOREIGN KEY (`Sucursal_id`)
    REFERENCES `servicio_tecnico`.`Sucursal` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE;
```

---

## 🛠️ 3. Plan de Consolidación en `Servicio_tecnico.sql`

Siguiendo la **regla de oro del proyecto** (no crear migraciones fragmentadas, sino mantener `Servicio_tecnico.sql` como la única fuente de verdad limpia):

1. Los DDL de `Notificacion` y `MovimientoBilletera` se insertarán como las tablas 23 y 24 en `base_de_datos/Servicio_tecnico.sql`.
2. Se actualizarán las semillas en `base_de_datos/data_pruebas.sql` para tener notificaciones realistas y movimientos de billetera para los técnicos de prueba.
3. Se corregirán los nombres en los repositorios de `backend/src/modules/` para garantizar coincidencia al 100%.

---

[← Diccionario de Datos](./02_DICCIONARIO_DE_DATOS.md) | [Índice de Base de Datos](./README.md) | [Ir al Plan del Backend →](../backend/README.md)
