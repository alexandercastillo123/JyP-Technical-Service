-- =============================================================================
-- Migración: auditoría Culqi + persistencia del QR del pedido
-- Aplicar sobre una BD ya instalada con Servicio_tecnico.sql
-- Idempotente: se puede ejecutar más de una vez.
-- =============================================================================

-- 1) Columna para volver a mostrar el QR generado por Culqi Orders.
SET @existe_qr_data := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'Pedido'
    AND COLUMN_NAME = 'qr_data'
);
SET @sql_qr_data := IF(
  @existe_qr_data = 0,
  'ALTER TABLE `Pedido` ADD COLUMN `qr_data` TEXT NULL AFTER `culqi_status`',
  'SELECT 1'
);
PREPARE stmt_qr_data FROM @sql_qr_data;
EXECUTE stmt_qr_data;
DEALLOCATE PREPARE stmt_qr_data;

-- 2) Tabla de auditoría de respuestas Culqi.
CREATE TABLE IF NOT EXISTS `payment_logs` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `Pedido_id` INT NULL,
  `numero_pedido` VARCHAR(50) NULL,
  `payment_method` VARCHAR(50) NOT NULL DEFAULT 'CULQI_ONLINE',
  `culqi_charge_id` VARCHAR(100) NULL,
  `amount` DECIMAL(10,2) NOT NULL,
  `currency` CHAR(3) NOT NULL DEFAULT 'PEN',
  `status` VARCHAR(30) NOT NULL COMMENT 'success | pending | rejected | failed | refunded',
  `error_message` TEXT NULL,
  `raw_response` JSON NULL,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  INDEX `idx_payment_log_pedido` (`Pedido_id` ASC),
  INDEX `idx_payment_log_numero` (`numero_pedido` ASC),
  INDEX `idx_payment_log_estado` (`status` ASC)
) ENGINE = InnoDB DEFAULT CHARACTER SET = utf8mb4;
