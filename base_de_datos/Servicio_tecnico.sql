-- =============================================================================
-- BASE DE DATOS: SERVICIO TÉCNICO J&P (Schema: servicio_tecnico)
-- Proyecto de Tesis: Sistema Multiplataforma para Intermediación de Soporte IT
-- Arquitectura de Datos DDL (Estructura de Tablas, Índices y Restricciones)
-- NOTA: Este archivo contiene ÚNICAMENTE la definición del esquema DDL.
--       Los datos de prueba y semillas se encuentran en: data_pruebas.sql
-- VERSIÓN: v2 (Octubre 2026) — incorpora las extensiones auditadas en
--          docs/database/04_AUDITORIA_UI_VS_BD.md:
--            · Notificaciones, billetera del técnico, retiros y comprobantes.
--            · Chat cliente ↔ sucursal, chat por pedido, adjuntos y lecturas.
--            · Catálogo normalizado (CategoriaProducto) y metadatos de producto.
--            · Etiquetas de reseña, reseñas de sucursal/producto y unicidad.
--            · Franja horaria, modalidad, distrito y motivo de cancelación.
--            · Configuración Culqi/delivery por sucursal y métricas del técnico.
--          Total: 30 tablas + 6 vistas analíticas.
-- =============================================================================

SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0;
SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0;
SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

-- -----------------------------------------------------
-- Schema servicio_tecnico
-- -----------------------------------------------------
DROP SCHEMA IF EXISTS `servicio_tecnico`;
CREATE SCHEMA IF NOT EXISTS `servicio_tecnico` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `servicio_tecnico`;

-- =============================================================================
-- 1. TABLA: Usuario
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`Usuario`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Usuario` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `correo` VARCHAR(100) NOT NULL,
  `clave` VARCHAR(255) NOT NULL,
  `rol` ENUM('cliente', 'tecnico', 'sucursal', 'admin') NOT NULL,
  `nombre_completo` VARCHAR(120) NOT NULL,
  `f_nacimiento` DATE NOT NULL,
  `telefono` VARCHAR(20) NOT NULL,
  `direccion` VARCHAR(255) NULL COMMENT 'Dirección principal mostrada en el perfil (usuario)',
  `distrito` VARCHAR(100) NULL COMMENT 'Distrito de residencia, usado para filtros y métricas',
  `tipo_di` ENUM('DNI', 'CE', 'PASAPORTE', 'RUC') NOT NULL DEFAULT 'DNI',
  `documento_entidad` VARCHAR(20) NOT NULL,
  `foto_di_frontal_url` VARCHAR(255) NULL COMMENT 'Foto frontal DNI para verificación de identidad y mayoría de edad',
  `foto_di_dorsal_url` VARCHAR(255) NULL COMMENT 'Foto dorsal DNI',
  `avatar_url` VARCHAR(255) NULL,
  `modo_oscuro` TINYINT(1) NOT NULL DEFAULT 0,
  `calificacion_promedio` DECIMAL(3,2) NOT NULL DEFAULT 5.00,
  `total_calificaciones` INT NOT NULL DEFAULT 0,
  `total_cancelaciones` INT NOT NULL DEFAULT 0,
  `puntos_penalizacion` DECIMAL(5,2) NOT NULL DEFAULT 0.00 COMMENT 'Se restan a la calificación sin destruir el promedio de reseñas',
  `calificacion_efectiva` DECIMAL(3,2) AS (GREATEST(1.00, `calificacion_promedio` - `puntos_penalizacion`)) STORED COMMENT 'Reputación final: promedio de reseñas menos penalizaciones',
  `latitud` DECIMAL(10,8) NULL,
  `longitud` DECIMAL(11,8) NULL,
  `es_verificado` TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 si validó su código de correo Gmail',
  `estado_revision_admin` ENUM('PENDIENTE', 'APROBADO', 'RECHAZADO') NOT NULL DEFAULT 'APROBADO' COMMENT 'Admin en Web aprueba técnicos externos y sucursales externas',
  `motivo_rechazo_admin` TEXT NULL,
  `revisado_por_admin_id` INT NULL,
  `estado` TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1 = Activo, 0 = Inactivo o bloqueado',
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_usuario_correo` (`correo` ASC),
  INDEX `idx_usuario_rol_estado` (`rol` ASC, `estado` ASC),
  INDEX `idx_usuario_revisado_admin` (`revisado_por_admin_id` ASC),
  CONSTRAINT `fk_Usuario_AdminRevisor`
    FOREIGN KEY (`revisado_por_admin_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 2. TABLA: Cliente
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`Cliente`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Cliente` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Usuario_id` INT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_cliente_usuario` (`Usuario_id` ASC),
  CONSTRAINT `fk_Cliente_Usuario`
    FOREIGN KEY (`Usuario_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 3. TABLA: CodigoValidacion
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`CodigoValidacion`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`CodigoValidacion` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Usuario_id` INT NOT NULL,
  `codigo` VARCHAR(6) NOT NULL,
  `tipo` ENUM('REGISTRO', 'RECUPERAR_CLAVE') NOT NULL DEFAULT 'REGISTRO',
  `expiracion` DATETIME NOT NULL,
  `es_valido` TINYINT(1) NOT NULL DEFAULT 1,
  `intentos` INT NOT NULL DEFAULT 0 COMMENT 'Control anti fuerza bruta',
  `reenviado_en` DATETIME NULL,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_codigo_usuario` (`Usuario_id` ASC, `es_valido` ASC),
  CONSTRAINT `fk_CodigoValidacion_Usuario`
    FOREIGN KEY (`Usuario_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- SELECT * FROM CodigoValidacion;

-- =============================================================================
-- 4. TABLA: Sucursal (Tiendas Físicas: J&P y Externas)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`Sucursal`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Sucursal` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Usuario_id` INT NULL COMMENT 'Usuario administrador o gestor de la sucursal',
  `nombre` VARCHAR(120) NOT NULL,
  `tipo_sucursal` ENUM('PROPIA_JYP', 'EXTERNA') NOT NULL DEFAULT 'PROPIA_JYP' COMMENT 'PROPIA_JYP creada directo por admin; EXTERNA solicita registro',
  `ruc` VARCHAR(20) NULL,
  `direccion` VARCHAR(255) NOT NULL,
  `distrito` VARCHAR(100) NOT NULL,
  `telefono` VARCHAR(25) NOT NULL,
  `horario_atencion` VARCHAR(120) NOT NULL DEFAULT 'Lun - Sáb: 8:00 AM - 7:00 PM',
  `latitud` DECIMAL(10,8) NOT NULL,
  `longitud` DECIMAL(11,8) NOT NULL,
  `calificacion` DECIMAL(3,2) NOT NULL DEFAULT 5.00,
  `imagen_url` VARCHAR(255) NULL,
  `foto_fachada_url` VARCHAR(255) NULL COMMENT 'Foto de tienda física para verificación',
  `licencia_funcionamiento_url` VARCHAR(255) NULL,
  `estado_aprobacion` ENUM('PENDIENTE', 'APROBADO', 'RECHAZADO') NOT NULL DEFAULT 'APROBADO' COMMENT 'EXTERNA inicia en PENDIENTE hasta validación en Web Admin',
  `revisado_por_admin_id` INT NULL,
  `motivo_rechazo` TEXT NULL,
  `acepta_culqi_online` TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'Método de pago online con Culqi para sus productos',
  `acepta_contraentrega` TINYINT(1) NOT NULL DEFAULT 1,
  `acepta_recojo_tienda` TINYINT(1) NOT NULL DEFAULT 1,
  `costo_envio_base` DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT 'Tarifa base de delivery configurada por la sucursal',
  `culqi_public_key` VARCHAR(100) NULL COMMENT 'Llave pública Culqi de la tienda (nunca la llave secreta)',
  `culqi_merchant_code` VARCHAR(100) NULL,
  `culqi_habilitado` TINYINT(1) NOT NULL DEFAULT 0,
  `qr_url` VARCHAR(255) NULL COMMENT 'QR de pago de la sucursal mostrado en checkout',
  `total_resenas` INT NOT NULL DEFAULT 0,
  `esta_abierta` TINYINT(1) NOT NULL DEFAULT 1,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_sucursal_usuario` (`Usuario_id` ASC),
  INDEX `idx_sucursal_revisor_admin` (`revisado_por_admin_id` ASC),
  CONSTRAINT `fk_Sucursal_Usuario`
    FOREIGN KEY (`Usuario_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Sucursal_AdminRevisor`
    FOREIGN KEY (`revisado_por_admin_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 5. TABLA: Tecnico (Independientes y de Sucursal)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`Tecnico`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Tecnico` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Usuario_id` INT NOT NULL,
  `Sucursal_id` INT NULL COMMENT 'Si pertenece a una tienda, la sucursal es dueña de su asignación',
  `tipo_vinculo` ENUM('INDEPENDIENTE', 'EMPLEADO_SUCURSAL') NOT NULL DEFAULT 'INDEPENDIENTE' COMMENT 'EMPLEADO_SUCURSAL solo atiende asignaciones de su tienda',
  `nivel_prestigio_academico` ENUM('ALTO_PRESTIGIO', 'OTRO_INSTITUTO', 'EMPIRICO_SIN_CERTIFICADO') NOT NULL DEFAULT 'EMPIRICO_SIN_CERTIFICADO',
  `explicacion_experiencia` MEDIUMTEXT NULL COMMENT 'Justificación obligatoria si es empírico o sin certificados',
  `disponible` TINYINT(1) NOT NULL DEFAULT 1,
  `radio_cobertura_km` INT NOT NULL DEFAULT 15,
  `saldo_billetera` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `comision_pendiente` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `ganancias_totales` DECIMAL(12,2) NOT NULL DEFAULT 0.00 COMMENT 'Acumulado histórico mostrado en la billetera',
  `total_servicios_completados` INT NOT NULL DEFAULT 0,
  `total_ofertas_enviadas` INT NOT NULL DEFAULT 0,
  `total_ofertas_aceptadas` INT NOT NULL DEFAULT 0,
  `total_entregas_a_tiempo` INT NOT NULL DEFAULT 0,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_tecnico_usuario` (`Usuario_id` ASC),
  INDEX `idx_tecnico_sucursal` (`Sucursal_id` ASC),
  CONSTRAINT `fk_Tecnico_Usuario`
    FOREIGN KEY (`Usuario_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Tecnico_Sucursal`
    FOREIGN KEY (`Sucursal_id`)
    REFERENCES `servicio_tecnico`.`Sucursal` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 6. TABLA: CertificadoTecnico (Acreditaciones Académicas)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`CertificadoTecnico`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`CertificadoTecnico` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Tecnico_id` INT NOT NULL,
  `titulo` VARCHAR(150) NOT NULL COMMENT 'Ej: Certificación en Mantenimiento de Hardware y Redes',
  `institucion` VARCHAR(150) NOT NULL COMMENT 'Ej: SENATI, UNMSM, UNI, CIBERTEC, TECSUP u otros institutos',
  `nivel_prestigio` ENUM('ALTO_PRESTIGIO', 'OTRO_INSTITUTO') NOT NULL DEFAULT 'ALTO_PRESTIGIO',
  `es_institucion_reconocida` TINYINT(1) NOT NULL DEFAULT 1,
  `documento_url` VARCHAR(255) NOT NULL COMMENT 'Foto o PDF del certificado emitido',
  `fecha_emision` DATE NULL,
  `estado_revision` ENUM('PENDIENTE', 'APROBADO', 'RECHAZADO') NOT NULL DEFAULT 'PENDIENTE' COMMENT 'Admin en Web valida autenticidad',
  `revisado_por_admin_id` INT NULL,
  `motivo_rechazo` TEXT NULL,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_certificado_tecnico` (`Tecnico_id` ASC),
  INDEX `idx_certificado_revisor_admin` (`revisado_por_admin_id` ASC),
  CONSTRAINT `fk_Certificado_Tecnico`
    FOREIGN KEY (`Tecnico_id`)
    REFERENCES `servicio_tecnico`.`Tecnico` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Certificado_AdminRevisor`
    FOREIGN KEY (`revisado_por_admin_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 7. TABLA: Categoria (Rubros de Servicios Técnicos)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`Categoria`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Categoria` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nombre` VARCHAR(60) NOT NULL,
  `descripcion` VARCHAR(255) NULL,
  `precio_base` DECIMAL(10,2) NOT NULL DEFAULT 50.00,
  `icono` VARCHAR(50) NULL,
  `estado` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 8. TABLA: Especialidad (Servicios Técnicos Específicos)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`Especialidad`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Especialidad` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Categoria_id` INT NOT NULL,
  `nombre` VARCHAR(100) NOT NULL,
  `descripcion` VARCHAR(255) NULL,
  `precio_referencial_mercado` DECIMAL(10,2) NOT NULL DEFAULT 60.00 COMMENT 'Benchmark de referencia para el algoritmo',
  `tiempo_estimado_minutos` INT NOT NULL DEFAULT 60,
  `estado` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  INDEX `idx_especialidad_categoria` (`Categoria_id` ASC),
  CONSTRAINT `fk_Especialidad_Categoria`
    FOREIGN KEY (`Categoria_id`)
    REFERENCES `servicio_tecnico`.`Categoria` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 9. TABLA: TarifaTecnicoServicio (Precios Declarados por Técnicos para el Algoritmo)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`TarifaTecnicoServicio`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`TarifaTecnicoServicio` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Tecnico_id` INT NOT NULL,
  `Especialidad_id` INT NOT NULL,
  `precio_base_tecnico` DECIMAL(10,2) NOT NULL COMMENT 'Tarifa base que el técnico declara cobrar por este servicio',
  `tiempo_estimado_minutos` INT NOT NULL DEFAULT 60,
  `anios_experiencia` INT NOT NULL DEFAULT 1,
  `activo` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_tecnico_especialidad` (`Tecnico_id` ASC, `Especialidad_id` ASC),
  INDEX `idx_tarifa_especialidad` (`Especialidad_id` ASC),
  CONSTRAINT `fk_Tarifa_Tecnico`
    FOREIGN KEY (`Tecnico_id`)
    REFERENCES `servicio_tecnico`.`Tecnico` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Tarifa_Especialidad`
    FOREIGN KEY (`Especialidad_id`)
    REFERENCES `servicio_tecnico`.`Especialidad` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 10. TABLA: ReferenciaPrecioMercado (Datos Benchmark para el Algoritmo)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`ReferenciaPrecioMercado`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`ReferenciaPrecioMercado` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Especialidad_id` INT NOT NULL,
  `precio_promedio_mercado` DECIMAL(10,2) NOT NULL,
  `fuente_referencia` VARCHAR(100) NOT NULL DEFAULT 'ESTUDIO_MERCADO_LIMA',
  `fecha_actualizacion` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_referencia_especialidad` (`Especialidad_id` ASC),
  CONSTRAINT `fk_Referencia_Especialidad`
    FOREIGN KEY (`Especialidad_id`)
    REFERENCES `servicio_tecnico`.`Especialidad` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 11. TABLA: Ubicaciones (Direcciones Guardadas de Clientes)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`Ubicaciones`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Ubicaciones` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Cliente_id` INT NOT NULL,
  `etiqueta` VARCHAR(60) NOT NULL COMMENT 'Ej: Mi Casa, Oficina Miraflores',
  `direccion` VARCHAR(255) NOT NULL,
  `distrito` VARCHAR(100) NULL,
  `referencia` VARCHAR(255) NULL,
  `latitud` DECIMAL(10,8) NULL,
  `longitud` DECIMAL(11,8) NULL,
  `es_principal` TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  INDEX `idx_ubicaciones_cliente` (`Cliente_id` ASC),
  CONSTRAINT `fk_Ubicaciones_Cliente`
    FOREIGN KEY (`Cliente_id`)
    REFERENCES `servicio_tecnico`.`Cliente` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 12. TABLA: SolicitudServicio (Flujo Central inDrive)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`SolicitudServicio`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`SolicitudServicio` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Cliente_id` INT NOT NULL,
  `Categoria_id` INT NOT NULL,
  `Especialidad_id` INT NULL,
  `tipo_solicitud` ENUM('MARKETPLACE_ABIERTO', 'DIRECTA_SUCURSAL') NOT NULL DEFAULT 'MARKETPLACE_ABIERTO' COMMENT 'MARKETPLACE: para técnicos/tiendas cercanos; DIRECTA: exclusiva a una sucursal',
  `Sucursal_id` INT NULL COMMENT 'Sucursal receptora en solicitud directa o asignada',
  `Tecnico_id` INT NULL COMMENT 'Técnico asignado al aceptar propuesta o asignado por sucursal',
  `Ubicacion_id` INT NULL,
  `titulo` VARCHAR(150) NOT NULL,
  `descripcion` MEDIUMTEXT NOT NULL,
  `dispositivo_tipo` VARCHAR(60) NULL,
  `dispositivo_marca_modelo` VARCHAR(100) NULL,
  `prioridad` ENUM('BAJA', 'NORMAL', 'ALTA', 'URGENTE') NOT NULL DEFAULT 'NORMAL',
  `latitud` DECIMAL(10,8) NULL,
  `longitud` DECIMAL(11,8) NULL,
  `direccion_texto` VARCHAR(255) NULL,
  `distrito` VARCHAR(100) NULL COMMENT 'Distrito del servicio: alimenta la demanda por distrito del admin',
  `modalidad` ENUM('DOMICILIO', 'TALLER_SUCURSAL') NOT NULL DEFAULT 'DOMICILIO' COMMENT 'La agenda web distingue A Domicilio / En Taller',
  `franja_horaria` VARCHAR(30) NULL COMMENT 'Franja exacta elegida en la agenda. Ej: 09:00 AM - 11:00 AM',
  `notas_tecnicas` TEXT NULL COMMENT 'Indicaciones adicionales del cliente al agendar',
  -- Precios calculados por el Algoritmo y límites anti-fraude:
  `precio_estimado_sistema` DECIMAL(10,2) NOT NULL DEFAULT 50.00 COMMENT 'Resultado del algoritmo de cotización',
  `precio_minimo_permitido` DECIMAL(10,2) NOT NULL DEFAULT 35.00 COMMENT 'Límite inferior (-25% anti 1 sol)',
  `precio_maximo_permitido` DECIMAL(10,2) NOT NULL DEFAULT 100.00 COMMENT 'Límite superior (+40%)',
  `presupuesto_inicial_cliente` DECIMAL(10,2) NOT NULL DEFAULT 50.00 COMMENT 'Monto ofertado inicialmente por el cliente',
  `precio_final_acordado` DECIMAL(10,2) NULL COMMENT 'Monto acordado al aceptar propuesta de técnico/tienda',
  -- Estados del Ciclo de Vida inDrive:
  `estado` ENUM('PENDIENTE', 'OFERTADO', 'ASIGNADO', 'EN_CAMINO', 'EN_PUNTO', 'EN_DIAGNOSTICO', 'EN_PROGRESO', 'CONFIRMADO', 'COMPLETADO', 'CANCELADO', 'ANULADO') NOT NULL DEFAULT 'PENDIENTE',
  `fecha_solicitud` DATE NOT NULL,
  `turno_hora_solicitud` ENUM('TEMPRANO', 'TARDE', 'NOCHE') NOT NULL DEFAULT 'TEMPRANO',
  `fecha_programada` DATETIME NULL,
  `hora_en_camino` DATETIME NULL,
  `hora_llegada_punto` DATETIME NULL,
  `tiempo_espera_minutos` INT NOT NULL DEFAULT 10 COMMENT 'Cuenta regresiva al llegar al punto de encuentro',
  `hora_inicio_trabajo` DATETIME NULL COMMENT 'Momento en que el cliente o técnico marcan inicio de servicio',
  `confirmaciones_inicio` JSON NULL COMMENT 'Confirmaciones cliente/técnico para pasar a EN_PROGRESO',
  `recordatorio_enviado` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Evita duplicar el recordatorio 45 min previo a la cita',
  `recordatorio_24h_enviado` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Evita duplicar el recordatorio 24 h previo a la cita',
  `fecha_completada` DATETIME NULL,
  `duracion_real_min` INT NULL COMMENT 'Duración efectiva del trabajo, para métricas del técnico',
  `chat_habilitado` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Candado estricto: 0 mientras negocia; 1 al aceptar propuesta',
  `metodo_pago_servicio` ENUM('EFECTIVO_DIRECTO', 'YAPE_PLIN_DIRECTO', 'TRANSFERENCIA_DIRECTA') NOT NULL DEFAULT 'EFECTIVO_DIRECTO' COMMENT 'Pago directo entre partes fuera de la app (sin Culqi)',
  `motivo_cancelacion` MEDIUMTEXT NULL,
  `motivo_cancelacion_codigo` ENUM('DEMORA_TECNICO', 'CANCELACION_CLIENTE', 'PRECIO_NO_RESPETADO', 'NO_SE_PRESENTO', 'PROBLEMA_TECNICO', 'OTRO') NULL COMMENT 'Motivo normalizado para el reporte de cancelaciones del admin',
  `cancelado_por_rol` VARCHAR(45) NULL,
  `cancelado_por_usuario_id` INT NULL,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_solicitud_cliente` (`Cliente_id` ASC),
  INDEX `idx_solicitud_categoria` (`Categoria_id` ASC),
  INDEX `idx_solicitud_especialidad` (`Especialidad_id` ASC),
  INDEX `idx_solicitud_sucursal` (`Sucursal_id` ASC),
  INDEX `idx_solicitud_tecnico` (`Tecnico_id` ASC),
  INDEX `idx_solicitud_estado` (`estado` ASC),
  INDEX `idx_solicitud_fecha` (`creado_en` DESC),
  INDEX `idx_solicitud_distrito_estado` (`distrito` ASC, `estado` ASC),
  INDEX `idx_solicitud_cancelado_usuario` (`cancelado_por_usuario_id` ASC),
  CONSTRAINT `fk_Solicitud_Cliente`
    FOREIGN KEY (`Cliente_id`)
    REFERENCES `servicio_tecnico`.`Cliente` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Solicitud_Categoria`
    FOREIGN KEY (`Categoria_id`)
    REFERENCES `servicio_tecnico`.`Categoria` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Solicitud_Especialidad`
    FOREIGN KEY (`Especialidad_id`)
    REFERENCES `servicio_tecnico`.`Especialidad` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Solicitud_Sucursal`
    FOREIGN KEY (`Sucursal_id`)
    REFERENCES `servicio_tecnico`.`Sucursal` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Solicitud_Tecnico`
    FOREIGN KEY (`Tecnico_id`)
    REFERENCES `servicio_tecnico`.`Tecnico` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Solicitud_Ubicacion`
    FOREIGN KEY (`Ubicacion_id`)
    REFERENCES `servicio_tecnico`.`Ubicaciones` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Solicitud_CanceladoUsuario`
    FOREIGN KEY (`cancelado_por_usuario_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 13. TABLA: Imagen_Solicitud
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`Imagen_Solicitud`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Imagen_Solicitud` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `SolicitudServicio_id` INT NOT NULL,
  `url_imagen` VARCHAR(255) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_img_solicitud` (`SolicitudServicio_id` ASC),
  CONSTRAINT `fk_Imagen_Solicitud`
    FOREIGN KEY (`SolicitudServicio_id`)
    REFERENCES `servicio_tecnico`.`SolicitudServicio` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 14. TABLA: OfertasTecnico (Propuestas y Contrapropuestas inDrive)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`OfertasTecnico`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`OfertasTecnico` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `SolicitudServicio_id` INT NOT NULL,
  `ofertado_por_tipo` ENUM('TECNICO_INDEPENDIENTE', 'SUCURSAL') NOT NULL DEFAULT 'TECNICO_INDEPENDIENTE',
  `Tecnico_id` INT NULL COMMENT 'Obligatorio si oferta un técnico independiente',
  `Sucursal_id` INT NULL COMMENT 'Obligatorio si oferta una tienda/sucursal',
  `descripcion_oferta` MEDIUMTEXT NOT NULL,
  `precio_oferta` DECIMAL(10,2) NOT NULL,
  `es_contrapropuesta` TINYINT(1) NOT NULL DEFAULT 0,
  `tiempo_estimado_llegada` VARCHAR(60) NULL COMMENT 'Ej: En 30 minutos',
  `estado` ENUM('PENDIENTE', 'ACEPTADA', 'RECHAZADA') NOT NULL DEFAULT 'PENDIENTE',
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_ofertas_solicitud` (`SolicitudServicio_id` ASC),
  INDEX `idx_ofertas_tecnico` (`Tecnico_id` ASC),
  INDEX `idx_ofertas_sucursal` (`Sucursal_id` ASC),
  CONSTRAINT `fk_Ofertas_Solicitud`
    FOREIGN KEY (`SolicitudServicio_id`)
    REFERENCES `servicio_tecnico`.`SolicitudServicio` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Ofertas_Tecnico`
    FOREIGN KEY (`Tecnico_id`)
    REFERENCES `servicio_tecnico`.`Tecnico` (`id`)
    ON DELETE CASCADE
    ON UPDATE RESTRICT,
  CONSTRAINT `fk_Ofertas_Sucursal`
    FOREIGN KEY (`Sucursal_id`)
    REFERENCES `servicio_tecnico`.`Sucursal` (`id`)
    ON DELETE CASCADE
    ON UPDATE RESTRICT,
  CONSTRAINT `chk_oferta_un_oferente`
    CHECK (
      (`Tecnico_id` IS NOT NULL AND `Sucursal_id` IS NULL)
      OR (`Tecnico_id` IS NULL AND `Sucursal_id` IS NOT NULL)
    )
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 15. TABLA: ChatSala (Salas de Mensajería Protegidas)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`ChatSala`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`ChatSala` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `SolicitudServicio_id` INT NULL COMMENT 'NULL cuando la sala nace de un pedido de tienda',
  `Cliente_id` INT NOT NULL,
  `Tecnico_id` INT NULL COMMENT 'NULL en salas cliente ↔ sucursal',
  `Sucursal_id` INT NULL COMMENT 'Sala de atención de una tienda',
  `Pedido_id` INT NULL COMMENT 'Sala ligada al seguimiento de un pedido',
  `esta_activa` TINYINT(1) NOT NULL DEFAULT 1,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_chat_solicitud` (`SolicitudServicio_id` ASC),
  UNIQUE INDEX `uq_chat_pedido` (`Pedido_id` ASC),
  INDEX `idx_chat_cliente` (`Cliente_id` ASC),
  INDEX `idx_chat_tecnico` (`Tecnico_id` ASC),
  INDEX `idx_chat_sucursal` (`Sucursal_id` ASC),
  CONSTRAINT `fk_ChatSala_Solicitud`
    FOREIGN KEY (`SolicitudServicio_id`)
    REFERENCES `servicio_tecnico`.`SolicitudServicio` (`id`)
    ON DELETE CASCADE
    ON UPDATE RESTRICT,
  CONSTRAINT `fk_ChatSala_Cliente`
    FOREIGN KEY (`Cliente_id`)
    REFERENCES `servicio_tecnico`.`Cliente` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_ChatSala_Tecnico`
    FOREIGN KEY (`Tecnico_id`)
    REFERENCES `servicio_tecnico`.`Tecnico` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_ChatSala_Sucursal`
    FOREIGN KEY (`Sucursal_id`)
    REFERENCES `servicio_tecnico`.`Sucursal` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `chk_chat_origen`
    CHECK (`SolicitudServicio_id` IS NOT NULL OR `Pedido_id` IS NOT NULL)
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;
-- NOTA: fk_ChatSala_Pedido se declara al final (referencia hacia adelante a Pedido).

-- =============================================================================
-- 16. TABLA: MensajeChat
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`MensajeChat`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`MensajeChat` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `ChatSala_id` INT NOT NULL,
  `remitente_id` INT NOT NULL,
  `contenido` TEXT NOT NULL,
  `adjunto_url` VARCHAR(255) NULL COMMENT 'Imagen o PDF de diagnóstico adjunto',
  `latitud` DECIMAL(10,8) NULL COMMENT 'Ubicación compartida en el chat',
  `longitud` DECIMAL(11,8) NULL,
  `tipo` ENUM('TEXTO', 'IMAGEN', 'UBICACION', 'SISTEMA') NOT NULL DEFAULT 'TEXTO',
  `leido` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Marcador global; el detalle por usuario vive en MensajeChatLectura',
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_mensaje_chat_sala` (`ChatSala_id` ASC, `creado_en` ASC),
  INDEX `idx_mensaje_remitente` (`remitente_id` ASC),
  CONSTRAINT `fk_Mensaje_ChatSala`
    FOREIGN KEY (`ChatSala_id`)
    REFERENCES `servicio_tecnico`.`ChatSala` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Mensaje_Remitente`
    FOREIGN KEY (`remitente_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 16.1 TABLA: MensajeChatLectura (Estado de lectura por usuario)
--     Permite representar "leído por el cliente pero no por el técnico",
--     que es lo que consume el contador `unreadCount` de la UI.
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`MensajeChatLectura`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`MensajeChatLectura` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `MensajeChat_id` INT NOT NULL,
  `Usuario_id` INT NOT NULL,
  `leido_en` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_lectura_mensaje_usuario` (`MensajeChat_id` ASC, `Usuario_id` ASC),
  INDEX `idx_lectura_usuario` (`Usuario_id` ASC),
  CONSTRAINT `fk_Lectura_Mensaje`
    FOREIGN KEY (`MensajeChat_id`)
    REFERENCES `servicio_tecnico`.`MensajeChat` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Lectura_Usuario`
    FOREIGN KEY (`Usuario_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 17. TABLA: Resena (Calificaciones Mutuas)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`Resena`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Resena` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `tipo_resena` ENUM('SERVICIO', 'PRODUCTO', 'SUCURSAL') NOT NULL DEFAULT 'SERVICIO',
  `SolicitudServicio_id` INT NULL COMMENT 'Obligatorio solo si tipo_resena = SERVICIO',
  `Sucursal_id` INT NULL COMMENT 'Obligatorio solo si tipo_resena = SUCURSAL',
  `Producto_id` INT NULL COMMENT 'Obligatorio solo si tipo_resena = PRODUCTO',
  `de_usuario_id` INT NOT NULL,
  `para_usuario_id` INT NULL COMMENT 'NULL en reseñas de sucursal o producto',
  `puntuacion` INT NOT NULL DEFAULT 5,
  `comentario` TEXT NULL,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_resena_servicio_autor` (`SolicitudServicio_id` ASC, `de_usuario_id` ASC),
  UNIQUE INDEX `uq_resena_sucursal_autor` (`Sucursal_id` ASC, `de_usuario_id` ASC),
  UNIQUE INDEX `uq_resena_producto_autor` (`Producto_id` ASC, `de_usuario_id` ASC),
  INDEX `idx_resena_solicitud` (`SolicitudServicio_id` ASC),
  INDEX `idx_resena_de_usuario` (`de_usuario_id` ASC),
  INDEX `idx_resena_para_usuario` (`para_usuario_id` ASC, `creado_en` DESC),
  INDEX `idx_resena_sucursal` (`Sucursal_id` ASC),
  INDEX `idx_resena_producto` (`Producto_id` ASC),
  CONSTRAINT `fk_Resena_Solicitud`
    FOREIGN KEY (`SolicitudServicio_id`)
    REFERENCES `servicio_tecnico`.`SolicitudServicio` (`id`)
    ON DELETE CASCADE
    ON UPDATE RESTRICT,
  CONSTRAINT `fk_Resena_DeUsuario`
    FOREIGN KEY (`de_usuario_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Resena_ParaUsuario`
    FOREIGN KEY (`para_usuario_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Resena_Sucursal`
    FOREIGN KEY (`Sucursal_id`)
    REFERENCES `servicio_tecnico`.`Sucursal` (`id`)
    ON DELETE CASCADE
    ON UPDATE RESTRICT,
  CONSTRAINT `chk_resena_puntuacion`
    CHECK (`puntuacion` BETWEEN 1 AND 5),
  CONSTRAINT `chk_resena_destino`
    CHECK (
      (`tipo_resena` = 'SERVICIO' AND `SolicitudServicio_id` IS NOT NULL)
      OR (`tipo_resena` = 'SUCURSAL' AND `Sucursal_id` IS NOT NULL)
      OR (`tipo_resena` = 'PRODUCTO' AND `Producto_id` IS NOT NULL)
    )
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;
-- NOTA: fk_Resena_Producto se declara al final (referencia hacia adelante a Producto).

-- =============================================================================
-- 18. TABLA: PenalizacionCancelacion (Control de Cancelaciones inDrive)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`PenalizacionCancelacion`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`PenalizacionCancelacion` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Usuario_id` INT NOT NULL,
  `SolicitudServicio_id` INT NOT NULL,
  `motivo` TEXT NOT NULL,
  `penalizacion_puntos` DECIMAL(3,2) NOT NULL DEFAULT 0.20 COMMENT 'Resta en calificacion_promedio (-0.20)',
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_penalizacion_usuario` (`Usuario_id` ASC),
  INDEX `idx_penalizacion_solicitud` (`SolicitudServicio_id` ASC),
  CONSTRAINT `fk_Penalizacion_Usuario`
    FOREIGN KEY (`Usuario_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Penalizacion_Solicitud`
    FOREIGN KEY (`SolicitudServicio_id`)
    REFERENCES `servicio_tecnico`.`SolicitudServicio` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 19. TABLA: ReporteIncidencia (Seguridad, Prevención y Acoso)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`ReporteIncidencia`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`ReporteIncidencia` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `denunciante_id` INT NOT NULL,
  `denunciado_id` INT NOT NULL,
  `SolicitudServicio_id` INT NULL,
  `tipo_incidencia` ENUM('ACOSO', 'PRECIO_ABUSIVO', 'NO_SE_PRESENTO', 'DANOS_EQUIPO', 'LENGUAJE_INAPROPIADO', 'OTRO') NOT NULL DEFAULT 'OTRO',
  `descripcion` MEDIUMTEXT NOT NULL,
  `evidencia_url` VARCHAR(255) NULL,
  `estado_resolucion` ENUM('PENDIENTE', 'EN_REVISION', 'RESUELTO', 'SANCIONADO', 'DESESTIMADO') NOT NULL DEFAULT 'PENDIENTE',
  `resolucion_admin` TEXT NULL,
  `revisado_por_admin_id` INT NULL,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_reporte_denunciante` (`denunciante_id` ASC),
  INDEX `idx_reporte_denunciado` (`denunciado_id` ASC),
  INDEX `idx_reporte_solicitud` (`SolicitudServicio_id` ASC),
  INDEX `idx_reporte_revisor_admin` (`revisado_por_admin_id` ASC),
  CONSTRAINT `fk_Reporte_Denunciante`
    FOREIGN KEY (`denunciante_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Reporte_Denunciado`
    FOREIGN KEY (`denunciado_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Reporte_Solicitud`
    FOREIGN KEY (`SolicitudServicio_id`)
    REFERENCES `servicio_tecnico`.`SolicitudServicio` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Reporte_AdminRevisor`
    FOREIGN KEY (`revisado_por_admin_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 20. TABLA: Producto (Catálogo E-Commerce por Tienda)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`Producto`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Producto` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Sucursal_id` INT NOT NULL,
  `CategoriaProducto_id` INT NULL COMMENT 'Categoría normalizada (ram, storage, gpu, ...)',
  `nombre` VARCHAR(150) NOT NULL,
  `categoria` VARCHAR(60) NOT NULL COMMENT 'Etiqueta heredada en texto libre; la UI filtra por CategoriaProducto_id',
  `precio` DECIMAL(10,2) NOT NULL,
  `precio_original` DECIMAL(10,2) NULL COMMENT 'Precio tachado en el catálogo',
  `precio_costo` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `stock` INT NOT NULL DEFAULT 0,
  `alerta_stock_min` INT NOT NULL DEFAULT 5,
  `sku` VARCHAR(60) NOT NULL,
  `imagen_url` VARCHAR(255) NULL,
  `descripcion` TEXT NULL,
  `especificaciones` JSON NULL COMMENT 'Ficha técnica: capacidad, velocidad, garantía, etc.',
  `marca` VARCHAR(60) NULL,
  `garantia_meses` INT NOT NULL DEFAULT 12,
  `destacado` TINYINT(1) NOT NULL DEFAULT 0,
  `calificacion_promedio` DECIMAL(3,2) NOT NULL DEFAULT 0.00,
  `total_valoraciones` INT NOT NULL DEFAULT 0,
  `estado` TINYINT(1) NOT NULL DEFAULT 1,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_producto_sku_sucursal` (`sku` ASC, `Sucursal_id` ASC),
  INDEX `idx_producto_sucursal` (`Sucursal_id` ASC),
  INDEX `idx_producto_categoria` (`CategoriaProducto_id` ASC),
  CONSTRAINT `fk_Producto_Sucursal`
    FOREIGN KEY (`Sucursal_id`)
    REFERENCES `servicio_tecnico`.`Sucursal` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;
-- NOTA: fk_Producto_CategoriaProducto se declara al final (referencia hacia adelante).

-- =============================================================================
-- 21. TABLA: Pedido (E-Commerce con Pasarela Culqi por Tienda)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`Pedido`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Pedido` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `numero_pedido` VARCHAR(50) NOT NULL,
  `comprador_id` INT NOT NULL,
  `Sucursal_id` INT NOT NULL COMMENT 'Cada pedido pertenece estrictamente a una sucursal',
  `subtotal` DECIMAL(10,2) NOT NULL,
  `igv` DECIMAL(10,2) NOT NULL,
  `costo_envio` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `descuento` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `total` DECIMAL(10,2) NOT NULL,
  `moneda` CHAR(3) NOT NULL DEFAULT 'PEN',
  `tipo_entrega` ENUM('RECOJO_TIENDA', 'DELIVERY_EXPRESS') NOT NULL DEFAULT 'RECOJO_TIENDA',
  `direccion_entrega` VARCHAR(255) NULL,
  `distrito_entrega` VARCHAR(100) NULL,
  `referencia_entrega` VARCHAR(255) NULL,
  `latitud_entrega` DECIMAL(10,8) NULL,
  `longitud_entrega` DECIMAL(11,8) NULL,
  `metodo_pago` ENUM('CULQI_ONLINE', 'CULQI_QR', 'CONTRAENTREGA_EFECTIVO', 'CONTRAENTREGA_POS') NOT NULL DEFAULT 'CULQI_ONLINE',
  `culqi_charge_id` VARCHAR(100) NULL,
  `culqi_status` VARCHAR(50) NULL,
  `qr_data` TEXT NULL COMMENT 'Payload del QR de Culqi para volver a mostrarlo al cliente',
  -- Ciclo de vida y despacho administrado por la tienda:
  `estado` ENUM('PENDIENTE_PAGO', 'PAGADO', 'EN_PREPARACION', 'LISTO_PARA_RECOJO', 'EN_CAMINO', 'EN_PUNTO_ENTREGA', 'ENTREGADO', 'CANCELADO') NOT NULL DEFAULT 'PENDIENTE_PAGO',
  `hora_pago` DATETIME NULL COMMENT 'Confirmación del pago en Culqi',
  `hora_preparacion` DATETIME NULL COMMENT 'La tienda empieza a alistar el pedido',
  `hora_listo_recojo` DATETIME NULL COMMENT 'Pedido listo para recojo en tienda',
  `hora_despacho_camino` DATETIME NULL COMMENT 'Momento en que la tienda entrega al motorizado y marca En Camino',
  `hora_llegada_punto_entrega` DATETIME NULL COMMENT 'Momento en que el motorizado avisa llegada al punto y se espera al cliente',
  `hora_confirmacion_entrega` DATETIME NULL COMMENT 'Confirmación final de entrega',
  `motivo_cancelacion` TEXT NULL,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_pedido_numero` (`numero_pedido` ASC),
  INDEX `idx_pedido_comprador` (`comprador_id` ASC),
  INDEX `idx_pedido_sucursal` (`Sucursal_id` ASC),
  INDEX `idx_pedido_estado` (`estado` ASC),
  INDEX `idx_pedido_fecha` (`creado_en` DESC),
  CONSTRAINT `fk_Pedido_Comprador`
    FOREIGN KEY (`comprador_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Pedido_Sucursal`
    FOREIGN KEY (`Sucursal_id`)
    REFERENCES `servicio_tecnico`.`Sucursal` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 21.1 TABLA: payment_logs (auditoría de respuestas de Culqi)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`payment_logs`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`payment_logs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Pedido_id` INT NULL,
  `numero_pedido` VARCHAR(50) NULL,
  `payment_method` VARCHAR(50) NOT NULL DEFAULT 'CULQI_ONLINE',
  `culqi_charge_id` VARCHAR(100) NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `currency` CHAR(3) NOT NULL DEFAULT 'PEN',
  `status` VARCHAR(30) NOT NULL COMMENT 'success | pending | rejected | failed | refunded',
  `error_message` TEXT NULL,
  `raw_response` JSON NULL COMMENT 'Respuesta completa de Culqi para auditoría',
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_payment_log_pedido` (`Pedido_id` ASC),
  INDEX `idx_payment_log_numero` (`numero_pedido` ASC),
  INDEX `idx_payment_log_estado` (`status` ASC)
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 22. TABLA: DetallePedido
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`DetallePedido`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`DetallePedido` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Pedido_id` INT NOT NULL,
  `Producto_id` INT NOT NULL,
  `cantidad` INT NOT NULL,
  `precio_unitario` DECIMAL(10,2) NOT NULL,
  `subtotal` DECIMAL(10,2) NOT NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_detalle_pedido` (`Pedido_id` ASC),
  INDEX `idx_detalle_producto` (`Producto_id` ASC),
  CONSTRAINT `fk_Detalle_Pedido`
    FOREIGN KEY (`Pedido_id`)
    REFERENCES `servicio_tecnico`.`Pedido` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Detalle_Producto`
    FOREIGN KEY (`Producto_id`)
    REFERENCES `servicio_tecnico`.`Producto` (`id`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 23. TABLA: Notificacion (Centro de Notificaciones Multiplataforma)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`Notificacion`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Notificacion` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Usuario_id` INT NOT NULL,
  `titulo` VARCHAR(120) NOT NULL,
  `mensaje` TEXT NOT NULL,
  `tipo` ENUM(
    'SERVICIO_NUEVA_OFERTA', 'SERVICIO_OFERTA_ACEPTADA', 'SERVICIO_EN_CAMINO',
    'SERVICIO_EN_PUNTO', 'SERVICIO_EN_PROGRESO', 'SERVICIO_FINALIZADO',
    'PEDIDO_NUEVO', 'PEDIDO_ESTADO', 'CHAT_NUEVO_MENSAJE', 'SISTEMA'
  ) NOT NULL DEFAULT 'SISTEMA',
  `referencia_tipo` ENUM('SOLICITUD', 'PEDIDO', 'CHAT', 'USUARIO') NULL COMMENT 'Evita confundir SolicitudServicio.id con Pedido.id',
  `referencia_id` INT NULL,
  `url_accion` VARCHAR(255) NULL COMMENT 'Ruta interna que abre la campana. Ej: /client/appointment/12',
  `leido` TINYINT(1) NOT NULL DEFAULT 0,
  `leido_en` DATETIME NULL,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_notif_usuario_leido` (`Usuario_id` ASC, `leido` ASC, `creado_en` DESC),
  CONSTRAINT `fk_Notificacion_Usuario`
    FOREIGN KEY (`Usuario_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 24. TABLA: MovimientoBilletera (Libro diario de la billetera del técnico)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`MovimientoBilletera`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`MovimientoBilletera` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Tecnico_id` INT NOT NULL,
  `SolicitudServicio_id` INT NULL,
  `Pedido_id` INT NULL,
  `tipo_movimiento` ENUM(
    'INGRESO_SERVICIO', 'COMISION_PLATAFORMA', 'RECARGA_SALDO',
    'RETIRO_BANCARIO', 'AJUSTE_ADMIN'
  ) NOT NULL,
  `monto` DECIMAL(10,2) NOT NULL COMMENT 'Negativo para débitos',
  `saldo_resultante` DECIMAL(10,2) NOT NULL,
  `metodo_pago` ENUM('EFECTIVO', 'YAPE', 'PLIN', 'TARJETA_CULQI', 'SALDO_BILLETERA', 'TRANSFERENCIA') NULL,
  `estado` ENUM('PENDIENTE', 'CONFIRMADO', 'RECHAZADO') NOT NULL DEFAULT 'CONFIRMADO',
  `descripcion` VARCHAR(255) NOT NULL,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_mov_tecnico_fecha` (`Tecnico_id` ASC, `creado_en` DESC),
  CONSTRAINT `fk_Movimiento_Tecnico`
    FOREIGN KEY (`Tecnico_id`)
    REFERENCES `servicio_tecnico`.`Tecnico` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Movimiento_Solicitud`
    FOREIGN KEY (`SolicitudServicio_id`)
    REFERENCES `servicio_tecnico`.`SolicitudServicio` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Movimiento_Pedido`
    FOREIGN KEY (`Pedido_id`)
    REFERENCES `servicio_tecnico`.`Pedido` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 25. TABLA: SolicitudRetiro (Payout de ganancias del técnico)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`SolicitudRetiro`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`SolicitudRetiro` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Tecnico_id` INT NOT NULL,
  `monto` DECIMAL(10,2) NOT NULL,
  `metodo_retiro` ENUM('TRANSFERENCIA_BANCARIA', 'YAPE', 'PLIN') NOT NULL,
  `cuenta_destino` VARCHAR(60) NOT NULL,
  `titular_cuenta` VARCHAR(120) NOT NULL,
  `estado` ENUM('PENDIENTE', 'APROBADO', 'RECHAZADO', 'PAGADO') NOT NULL DEFAULT 'PENDIENTE',
  `motivo_rechazo` TEXT NULL,
  `revisado_por_admin_id` INT NULL,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `procesado_en` DATETIME NULL,
  PRIMARY KEY (`id`),
  INDEX `idx_retiro_tecnico` (`Tecnico_id` ASC, `estado` ASC),
  INDEX `idx_retiro_revisor_admin` (`revisado_por_admin_id` ASC),
  CONSTRAINT `fk_Retiro_Tecnico`
    FOREIGN KEY (`Tecnico_id`)
    REFERENCES `servicio_tecnico`.`Tecnico` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Retiro_Admin`
    FOREIGN KEY (`revisado_por_admin_id`)
    REFERENCES `servicio_tecnico`.`Usuario` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 26. TABLA: Comprobante (Boleta / Factura electrónica del pedido)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`Comprobante`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`Comprobante` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Pedido_id` INT NOT NULL,
  `tipo` ENUM('BOLETA', 'FACTURA', 'NOTA_VENTA') NOT NULL DEFAULT 'BOLETA',
  `serie` VARCHAR(10) NOT NULL,
  `numero` VARCHAR(20) NOT NULL,
  `ruc_cliente` VARCHAR(20) NULL,
  `razon_social` VARCHAR(150) NULL,
  `monto_total` DECIMAL(10,2) NOT NULL,
  `igv` DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  `moneda` CHAR(3) NOT NULL DEFAULT 'PEN',
  `url_pdf` VARCHAR(255) NULL,
  `url_xml` VARCHAR(255) NULL,
  `estado_sunat` ENUM('PENDIENTE', 'ACEPTADO', 'RECHAZADO', 'ANULADO') NOT NULL DEFAULT 'PENDIENTE',
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_comprobante_pedido` (`Pedido_id` ASC),
  UNIQUE INDEX `uq_comprobante_serie_numero` (`serie` ASC, `numero` ASC),
  CONSTRAINT `fk_Comprobante_Pedido`
    FOREIGN KEY (`Pedido_id`)
    REFERENCES `servicio_tecnico`.`Pedido` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 27. TABLA: CategoriaProducto (Normaliza el filtro del catálogo)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`CategoriaProducto`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`CategoriaProducto` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `codigo` VARCHAR(30) NOT NULL COMMENT 'storage, ram, gpu, power_supply, thermal_paste, networking, tools',
  `nombre` VARCHAR(80) NOT NULL,
  `icono` VARCHAR(50) NULL,
  `estado` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_categoria_producto_codigo` (`codigo` ASC)
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 28. TABLA: ResenaEtiqueta (Catálogo de etiquetas de la UI)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`ResenaEtiqueta`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`ResenaEtiqueta` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `nombre` VARCHAR(60) NOT NULL,
  `estado` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uq_resena_etiqueta_nombre` (`nombre` ASC)
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- 29. TABLA: ResenaEtiquetaDetalle (N:M reseña ↔ etiqueta)
-- =============================================================================
DROP TABLE IF EXISTS `servicio_tecnico`.`ResenaEtiquetaDetalle`;
CREATE TABLE IF NOT EXISTS `servicio_tecnico`.`ResenaEtiquetaDetalle` (
  `Resena_id` INT NOT NULL,
  `ResenaEtiqueta_id` INT NOT NULL,
  PRIMARY KEY (`Resena_id`, `ResenaEtiqueta_id`),
  INDEX `idx_red_etiqueta` (`ResenaEtiqueta_id` ASC),
  CONSTRAINT `fk_Red_Resena`
    FOREIGN KEY (`Resena_id`)
    REFERENCES `servicio_tecnico`.`Resena` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_Red_Etiqueta`
    FOREIGN KEY (`ResenaEtiqueta_id`)
    REFERENCES `servicio_tecnico`.`ResenaEtiqueta` (`id`)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;

-- =============================================================================
-- RESTRICCIONES DIFERIDAS
-- Referencias "hacia adelante" que no pueden declararse inline sin reordenar
-- las tablas. Se aplican aquí, una vez que todos los destinos existen.
-- NOTA MySQL 8: las columnas usadas en un CHECK (chk_chat_origen,
-- chk_resena_destino) no admiten ON UPDATE CASCADE; se usa RESTRICT, que es
-- correcto porque todas las PK referenciadas son AUTO_INCREMENT y nunca cambian.
-- =============================================================================
ALTER TABLE `servicio_tecnico`.`ChatSala`
  ADD CONSTRAINT `fk_ChatSala_Pedido`
    FOREIGN KEY (`Pedido_id`)
    REFERENCES `servicio_tecnico`.`Pedido` (`id`)
    ON DELETE CASCADE
    ON UPDATE RESTRICT;

ALTER TABLE `servicio_tecnico`.`Producto`
  ADD CONSTRAINT `fk_Producto_CategoriaProducto`
    FOREIGN KEY (`CategoriaProducto_id`)
    REFERENCES `servicio_tecnico`.`CategoriaProducto` (`id`)
    ON DELETE SET NULL
    ON UPDATE CASCADE;

ALTER TABLE `servicio_tecnico`.`Resena`
  ADD CONSTRAINT `fk_Resena_Producto`
    FOREIGN KEY (`Producto_id`)
    REFERENCES `servicio_tecnico`.`Producto` (`id`)
    ON DELETE CASCADE
    ON UPDATE RESTRICT;

-- =============================================================================
-- VISTAS ANALÍTICAS PARA EL PANEL WEB DEL ADMINISTRADOR
-- =============================================================================

-- Vista: Resumen de técnicos con métricas de desempeño y verificación
CREATE OR REPLACE VIEW `vw_admin_resumen_tecnicos` AS
SELECT 
  t.id AS tecnico_id,
  u.id AS usuario_id,
  u.nombre_completo,
  u.correo,
  u.telefono,
  u.documento_entidad,
  t.tipo_vinculo,
  t.nivel_prestigio_academico,
  u.es_verificado,
  u.estado_revision_admin,
  u.calificacion_promedio,
  u.total_calificaciones,
  u.total_cancelaciones,
  t.saldo_billetera,
  t.comision_pendiente,
  s.nombre AS nombre_sucursal_adscrita,
  (SELECT COUNT(*) FROM `CertificadoTecnico` c WHERE c.Tecnico_id = t.id AND c.estado_revision = 'APROBADO') AS total_certificados_aprobados,
  (SELECT COUNT(*) FROM `CertificadoTecnico` c WHERE c.Tecnico_id = t.id AND c.estado_revision = 'PENDIENTE') AS certificados_por_revisar
FROM `Tecnico` t
INNER JOIN `Usuario` u ON t.Usuario_id = u.id
LEFT JOIN `Sucursal` s ON t.Sucursal_id = s.id;

-- Vista: Solicitudes de servicio más demandadas y tasas de cancelación
CREATE OR REPLACE VIEW `vw_admin_metricas_servicios` AS
SELECT 
  c.nombre AS categoria,
  COUNT(s.id) AS total_solicitudes,
  SUM(CASE WHEN s.estado = 'COMPLETADO' THEN 1 ELSE 0 END) AS completados,
  SUM(CASE WHEN s.estado = 'CANCELADO' THEN 1 ELSE 0 END) AS cancelados,
  ROUND(AVG(s.precio_final_acordado), 2) AS precio_promedio_acordado
FROM `Categoria` c
LEFT JOIN `SolicitudServicio` s ON c.id = s.Categoria_id
GROUP BY c.id, c.nombre;

-- Vista: Métricas de desempeño del técnico consumidas por mobile y web
CREATE OR REPLACE VIEW `vw_tecnico_stats` AS
SELECT
  t.id AS tecnico_id,
  u.id AS usuario_id,
  u.nombre_completo,
  COALESCE(ss.servicios_completados, 0) AS servicios_completados,
  COALESCE(rv.calificacion_promedio, u.calificacion_promedio) AS calificacion_promedio,
  COALESCE(rv.total_resenas, 0) AS total_resenas,
  u.puntos_penalizacion,
  u.calificacion_efectiva,
  COALESCE(ofe.ofertas_enviadas, 0) AS ofertas_enviadas,
  COALESCE(ofe.ofertas_aceptadas, 0) AS ofertas_aceptadas,
  ROUND(100 * COALESCE(ofe.ofertas_aceptadas, 0) / NULLIF(ofe.ofertas_enviadas, 0), 1) AS tasa_aceptacion
FROM `Tecnico` t
INNER JOIN `Usuario` u ON u.id = t.Usuario_id
LEFT JOIN (
  SELECT `Tecnico_id`, COUNT(*) AS servicios_completados
  FROM `SolicitudServicio`
  WHERE `estado` = 'COMPLETADO'
  GROUP BY `Tecnico_id`
) ss ON ss.Tecnico_id = t.id
LEFT JOIN (
  SELECT `para_usuario_id`,
         ROUND(AVG(`puntuacion`), 2) AS calificacion_promedio,
         COUNT(*) AS total_resenas
  FROM `Resena`
  WHERE `tipo_resena` = 'SERVICIO'
  GROUP BY `para_usuario_id`
) rv ON rv.para_usuario_id = t.Usuario_id
LEFT JOIN (
  SELECT `Tecnico_id`,
         COUNT(*) AS ofertas_enviadas,
         SUM(CASE WHEN `estado` = 'ACEPTADA' THEN 1 ELSE 0 END) AS ofertas_aceptadas
  FROM `OfertasTecnico`
  GROUP BY `Tecnico_id`
) ofe ON ofe.Tecnico_id = t.id;

-- Vista: Resumen de sucursales (técnicos adscritos y reputación)
CREATE OR REPLACE VIEW `vw_sucursal_resumen` AS
SELECT
  s.id AS sucursal_id,
  s.nombre,
  s.tipo_sucursal,
  s.estado_aprobacion,
  s.calificacion AS calificacion_promedio,
  s.total_resenas,
  COUNT(DISTINCT t.id) AS tecnicos_adscritos,
  COALESCE(SUM(CASE WHEN t.disponible = 1 THEN 1 ELSE 0 END), 0) AS tecnicos_disponibles
FROM `Sucursal` s
LEFT JOIN `Tecnico` t ON t.Sucursal_id = s.id
GROUP BY s.id, s.nombre, s.tipo_sucursal, s.estado_aprobacion, s.calificacion, s.total_resenas;

-- Vista: Demanda y cancelaciones por distrito (Business Intelligence del admin)
CREATE OR REPLACE VIEW `vw_admin_demanda_distrito` AS
SELECT
  COALESCE(s.`distrito`, 'SIN DISTRITO') AS distrito,
  COUNT(*) AS total_solicitudes,
  SUM(CASE WHEN s.`estado` = 'COMPLETADO' THEN 1 ELSE 0 END) AS completadas,
  SUM(CASE WHEN s.`estado` = 'CANCELADO' THEN 1 ELSE 0 END) AS canceladas,
  ROUND(AVG(s.`precio_final_acordado`), 2) AS ticket_promedio
FROM `SolicitudServicio` s
GROUP BY COALESCE(s.`distrito`, 'SIN DISTRITO');

-- Vista: Consolidado de la billetera del técnico
CREATE OR REPLACE VIEW `vw_wallet_resumen` AS
SELECT
  t.id AS tecnico_id,
  u.nombre_completo,
  t.saldo_billetera AS saldo_disponible,
  t.comision_pendiente AS comision_pendiente,
  t.ganancias_totales,
  COALESCE(SUM(CASE WHEN m.tipo_movimiento = 'INGRESO_SERVICIO' THEN m.monto ELSE 0 END), 0) AS ingresos_historicos,
  COALESCE(SUM(CASE WHEN m.tipo_movimiento = 'RETIRO_BANCARIO' THEN -m.monto ELSE 0 END), 0) AS total_retirado,
  COUNT(m.id) AS total_movimientos
FROM `Tecnico` t
INNER JOIN `Usuario` u ON u.id = t.Usuario_id
LEFT JOIN `MovimientoBilletera` m ON m.Tecnico_id = t.id
GROUP BY t.id, u.nombre_completo, t.saldo_billetera, t.comision_pendiente, t.ganancias_totales;

SET SQL_MODE=@OLD_SQL_MODE;
SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS;