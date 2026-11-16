-- =============================================================================
-- DATOS DE PRUEBA Y SEMILLAS: SERVICIO TÉCNICO J&P
-- Archivo: base_de_datos/data_pruebas.sql
-- Base de datos: servicio_tecnico
-- =============================================================================

USE `servicio_tecnico`;

SET FOREIGN_KEY_CHECKS = 0;
SET SQL_SAFE_UPDATES = 0;
-- -----------------------------------------------------------------------------
-- 1. CATEGORÍAS DE SERVICIOS TÉCNICOS
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `Categoria`;
INSERT INTO `Categoria` (`id`, `nombre`, `descripcion`, `precio_base`, `icono`, `estado`) VALUES
(1, 'Mantenimiento Preventivo', 'Limpieza profunda, cambio de pasta térmica y optimización de software', 45.00, 'wrench', 1),
(2, 'Reparación de Laptops', 'Cambio de pantallas, teclados, baterías y microsoldadura de placa', 65.00, 'laptop', 1),
(3, 'Soporte PC Desktop y Gaming', 'Diagnóstico de hardware, armado de computadoras y fuentes de poder', 55.00, 'monitor', 1),
(4, 'Redes y Conectividad', 'Cableado estructurado Cat6, switches, routers WiFi 6 y repetidores', 80.00, 'wifi', 1),
(5, 'Instalación de CCTV y Seguridad', 'Configuración de cámaras IP, DVR, NVR y visualización remota', 100.00, 'camera', 1),
(6, 'Recuperación de Datos', 'Rescate forense de discos duros HDD, SSD y memorias flash dañadas', 130.00, 'database', 1);

-- -----------------------------------------------------------------------------
-- 2. ESPECIALIDADES POR CATEGORÍA
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `Especialidad`;
INSERT INTO `Especialidad` (`id`, `Categoria_id`, `nombre`, `descripcion`, `precio_referencial_mercado`, `tiempo_estimado_minutos`, `estado`) VALUES
(1, 1, 'Limpieza Interna y Pasta Térmica', 'Limpieza de disipador y pasta térmica Arctic MX-4', 45.00, 45, 1),
(2, 1, 'Optimización de Sistema Operativo', 'Eliminación de malware, inicio limpio y licencias', 40.00, 40, 1),
(3, 2, 'Cambio de Pantalla Laptop', 'Instalación de panel IPS / FHD para laptops', 75.00, 60, 1),
(4, 2, 'Reparación de Placa y Reballing', 'Microsoldadura SMD y reparación de circuito de carga', 120.00, 120, 1),
(5, 3, 'Diagnóstico y Armado de PC Gaming', 'Ensamble completo, gestión de cables y benchmarks', 80.00, 90, 1),
(6, 4, 'Configuración Router / Switch Gigabit', 'Segmentación VLAN, QoS y balanceo de carga', 85.00, 60, 1),
(7, 4, 'Puntos de Red Cat6 y Canaletas', 'Tendido de cable por punto con conector RJ45 blindado', 50.00, 45, 1),
(8, 5, 'Instalación Kit Cámaras Seguridad IP', 'Fijación, cableado y enlace a app móvil P2P', 110.00, 120, 1),
(9, 6, 'Rescate Lógico de Disco Duro / SSD', 'Recuperación de particiones y archivos borrados', 130.00, 90, 1);

-- -----------------------------------------------------------------------------
-- 3. REFERENCIAS DE PRECIO DE MERCADO
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `ReferenciaPrecioMercado`;
INSERT INTO `ReferenciaPrecioMercado` (`id`, `Especialidad_id`, `precio_promedio_mercado`, `fuente_referencia`) VALUES
(1, 1, 48.00, 'ESTUDIO_MERCADO_LIMA_CENTRO'),
(2, 2, 42.00, 'ESTUDIO_MERCADO_LIMA_CENTRO'),
(3, 3, 78.00, 'BENCHMARK_WILSON_COMPUPLAZA'),
(4, 4, 125.00, 'BENCHMARK_WILSON_COMPUPLAZA'),
(5, 5, 85.00, 'PROMEDIO_HISTORICO_JYP'),
(6, 6, 90.00, 'BENCHMARK_PROVEEDORES_REDES'),
(7, 7, 55.00, 'ESTUDIO_MERCADO_LIMA_SUR'),
(8, 8, 115.00, 'ESTUDIO_MERCADO_LIMA_NORTE'),
(9, 9, 140.00, 'BENCHMARK_LABORATORIO_RECUPERACION');

-- -----------------------------------------------------------------------------
-- 4. USUARIOS DEL SISTEMA
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `Usuario`;
INSERT INTO `Usuario` (`id`, `correo`, `clave`, `rol`, `nombre_completo`, `f_nacimiento`, `telefono`, `tipo_di`, `documento_entidad`, `avatar_url`, `modo_oscuro`, `calificacion_promedio`, `total_calificaciones`, `total_cancelaciones`, `latitud`, `longitud`, `es_verificado`, `estado_revision_admin`, `estado`) VALUES
(1, 'admin@jyp.com', '$2b$10$Y5JUEEvHkdWEHgBl6orV..f.zz.z3EnZDVwJXMGTECM8fYLyL7/iK', 'admin', 'Alexander Administrador J&P', '1995-04-12', '+51 987 654 001', 'DNI', '48712390', 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80', 1, 5.00, 0, 0, -12.12210000, -77.02980000, 1, 'APROBADO', 1),
(2, 'carlos.mendoza@gmail.com', '$2b$10$Y5JUEEvHkdWEHgBl6orV..f.zz.z3EnZDVwJXMGTECM8fYLyL7/iK', 'cliente', 'Carlos Mendoza Alarcón', '1996-08-15', '+51 912 345 678', 'DNI', '70891234', 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80', 0, 4.90, 8, 0, -12.12350000, -77.03120000, 1, 'APROBADO', 1),
(3, 'mariana.quispe@gmail.com', '$2b$10$Y5JUEEvHkdWEHgBl6orV..f.zz.z3EnZDVwJXMGTECM8fYLyL7/iK', 'cliente', 'Mariana Quispe Valdivia', '1998-11-20', '+51 923 456 789', 'DNI', '72345678', 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80', 0, 4.70, 5, 1, -12.09800000, -77.03500000, 1, 'APROBADO', 1),
(4, 'roberto.senati@gmail.com', '$2b$10$Y5JUEEvHkdWEHgBl6orV..f.zz.z3EnZDVwJXMGTECM8fYLyL7/iK', 'tecnico', 'Roberto Senati Ramos', '1992-03-10', '+51 945 678 123', 'DNI', '45892014', 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80', 1, 4.95, 24, 0, -12.11500000, -77.02800000, 1, 'APROBADO', 1),
(5, 'diego.instituto@gmail.com', '$2b$10$Y5JUEEvHkdWEHgBl6orV..f.zz.z3EnZDVwJXMGTECM8fYLyL7/iK', 'tecnico', 'Diego Instituto Flores', '1997-07-25', '+51 956 789 234', 'DNI', '47891203', 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80', 0, 4.60, 12, 1, -12.12800000, -77.02500000, 1, 'APROBADO', 1),
(6, 'juan.empirico@gmail.com', '$2b$10$Y5JUEEvHkdWEHgBl6orV..f.zz.z3EnZDVwJXMGTECM8fYLyL7/iK', 'tecnico', 'Juan Empírico Delgado', '1990-01-18', '+51 967 890 345', 'DNI', '43901823', 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=200&q=80', 0, 4.80, 15, 0, -12.09500000, -77.02600000, 1, 'PENDIENTE', 1),
(7, 'sucursal.miraflores@jyp.com', '$2b$10$Y5JUEEvHkdWEHgBl6orV..f.zz.z3EnZDVwJXMGTECM8fYLyL7/iK', 'sucursal', 'Gerencia J&P Miraflores', '1988-06-30', '+51 987 654 321', 'RUC', '20601234567', 'https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=200&q=80', 1, 4.95, 45, 0, -12.12210000, -77.02980000, 1, 'APROBADO', 1),
(8, 'contacto@compuprime.pe', '$2b$10$Y5JUEEvHkdWEHgBl6orV..f.zz.z3EnZDVwJXMGTECM8fYLyL7/iK', 'sucursal', 'CompuPrime San Isidro SAC', '1985-09-14', '+51 987 654 322', 'RUC', '20559876543', 'https://images.unsplash.com/photo-1568992687947-868a62a9f521?auto=format&fit=crop&w=200&q=80', 0, 4.88, 30, 0, -12.09650000, -77.02750000, 1, 'APROBADO', 1),
(9, 'tecnico1.tienda@jyp.com', '$2b$10$Y5JUEEvHkdWEHgBl6orV..f.zz.z3EnZDVwJXMGTECM8fYLyL7/iK', 'tecnico', 'Miguel Asignado Tienda', '1994-05-18', '+51 978 901 456', 'DNI', '46781290', 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80', 0, 4.90, 18, 0, -12.12210000, -77.02980000, 1, 'APROBADO', 1);

-- -----------------------------------------------------------------------------
-- 5. CLIENTES
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `Cliente`;
INSERT INTO `Cliente` (`id`, `Usuario_id`) VALUES
(1, 2),
(2, 3);

-- -----------------------------------------------------------------------------
-- 6. SUCURSALES
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `Sucursal`;
INSERT INTO `Sucursal` (`id`, `Usuario_id`, `nombre`, `tipo_sucursal`, `ruc`, `direccion`, `distrito`, `telefono`, `horario_atencion`, `latitud`, `longitud`, `calificacion`, `imagen_url`, `foto_fachada_url`, `estado_aprobacion`, `acepta_culqi_online`, `acepta_contraentrega`, `acepta_recojo_tienda`, `esta_abierta`) VALUES
(1, 7, 'JyP Sede Central Miraflores', 'PROPIA_JYP', '20601234567', 'Av. José Larco 812', 'Miraflores', '+51 987 654 321', 'Lun - Sáb: 8:00 AM - 7:00 PM', -12.12210000, -77.02980000, 4.95, 'https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=800&q=80', 'https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=800&q=80', 'APROBADO', 1, 1, 1, 1),
(2, 8, 'CompuPrime San Isidro', 'EXTERNA', '20559876543', 'Av. Rivera Navarrete 450', 'San Isidro', '+51 987 654 322', 'Lun - Sáb: 9:00 AM - 6:30 PM', -12.09650000, -77.02750000, 4.90, 'https://images.unsplash.com/photo-1568992687947-868a62a9f521?auto=format&fit=crop&w=800&q=80', 'https://images.unsplash.com/photo-1568992687947-868a62a9f521?auto=format&fit=crop&w=800&q=80', 'APROBADO', 1, 1, 1, 1),
(3, NULL, 'JyP Sede Los Olivos Norte', 'PROPIA_JYP', '20601234567', 'Av. Carlos Izaguirre 780', 'Los Olivos', '+51 987 654 323', 'Lun - Sáb: 8:30 AM - 6:30 PM', -11.99320000, -77.07150000, 4.88, 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80', NULL, 'APROBADO', 1, 1, 1, 1);

-- -----------------------------------------------------------------------------
-- 7. TÉCNICOS
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `Tecnico`;
INSERT INTO `Tecnico` (`id`, `Usuario_id`, `Sucursal_id`, `tipo_vinculo`, `nivel_prestigio_academico`, `explicacion_experiencia`, `disponible`, `radio_cobertura_km`, `saldo_billetera`, `comision_pendiente`) VALUES
(1, 4, NULL, 'INDEPENDIENTE', 'ALTO_PRESTIGIO', 'Egresado de SENATI en Electrónica y Soporte Informático con 8 años de experiencia.', 1, 15, 340.00, 45.00),
(2, 5, NULL, 'INDEPENDIENTE', 'OTRO_INSTITUTO', 'Certificado por Instituto Superior IDAT en Redes y Telecomunicaciones.', 1, 10, 180.00, 20.00),
(3, 6, NULL, 'INDEPENDIENTE', 'EMPIRICO_SIN_CERTIFICADO', 'Técnico de computadoras desde los 17 años en Wilson CompuPlaza, especialista en microsoldadura.', 1, 12, 95.00, 0.00),
(4, 9, 1, 'EMPLEADO_SUCURSAL', 'ALTO_PRESTIGIO', 'Técnico senior de planta adscrito exclusivamente a J&P Miraflores.', 1, 20, 0.00, 0.00);

-- -----------------------------------------------------------------------------
-- 8. CERTIFICADOS DE TÉCNICOS
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `CertificadoTecnico`;
INSERT INTO `CertificadoTecnico` (`id`, `Tecnico_id`, `titulo`, `institucion`, `nivel_prestigio`, `es_institucion_reconocida`, `documento_url`, `fecha_emision`, `estado_revision`, `revisado_por_admin_id`) VALUES
(1, 1, 'Profesional Técnico en Soporte y Redes', 'SENATI', 'ALTO_PRESTIGIO', 1, 'https://cdn.jyp.pe/certs/roberto_senati.pdf', '2019-12-15', 'APROBADO', 1),
(2, 1, 'CCNA Routing & Switching', 'Cisco Academy - UNMSM', 'ALTO_PRESTIGIO', 1, 'https://cdn.jyp.pe/certs/roberto_ccna.pdf', '2021-06-20', 'APROBADO', 1),
(3, 2, 'Técnico en Reparación de Placas Madre', 'Instituto Metropolitano IT', 'OTRO_INSTITUTO', 0, 'https://cdn.jyp.pe/certs/diego_reparacion.pdf', '2022-04-10', 'APROBADO', 1),
(4, 2, 'Actualización en Fuentes Conmutadas', 'Centro de Capacitación Tecnológica Sur', 'OTRO_INSTITUTO', 0, 'https://cdn.jyp.pe/certs/diego_fuentes.pdf', '2024-01-18', 'PENDIENTE', NULL);

-- -----------------------------------------------------------------------------
-- 9. TARIFAS DECLARADAS POR TÉCNICOS
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `TarifaTecnicoServicio`;
INSERT INTO `TarifaTecnicoServicio` (`id`, `Tecnico_id`, `Especialidad_id`, `precio_base_tecnico`, `tiempo_estimado_minutos`, `anios_experiencia`) VALUES
(1, 1, 1, 45.00, 40, 8),
(2, 1, 3, 75.00, 60, 6),
(3, 1, 5, 80.00, 90, 8),
(4, 2, 1, 40.00, 50, 4),
(5, 2, 4, 110.00, 120, 5),
(6, 3, 1, 38.00, 45, 10),
(7, 3, 5, 70.00, 80, 10);

-- -----------------------------------------------------------------------------
-- 10. UBICACIONES GUARDADAS DE CLIENTES
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `Ubicaciones`;
INSERT INTO `Ubicaciones` (`id`, `Cliente_id`, `etiqueta`, `direccion`, `distrito`, `referencia`, `latitud`, `longitud`, `es_principal`) VALUES
(1, 1, 'Departamento', 'Calle Alcanfores 450, Dpto 502', 'Miraflores', 'A media cuadra de Vivanda Benavides', -12.12350000, -77.03120000, 1),
(2, 1, 'Oficina Coworking', 'Av. José Pardo 601', 'Miraflores', 'Edificio Smart Plaza piso 8', -12.11900000, -77.03300000, 0),
(3, 2, 'Casa Familiar', 'Av. Javier Prado Este 2450', 'San Isidro', 'Frente al parque Blume', -12.09800000, -77.03500000, 1);

-- -----------------------------------------------------------------------------
-- 11. SOLICITUDES DE SERVICIO
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `SolicitudServicio`;
INSERT INTO `SolicitudServicio` (`id`, `Cliente_id`, `Categoria_id`, `Especialidad_id`, `tipo_solicitud`, `Sucursal_id`, `Tecnico_id`, `Ubicacion_id`, `titulo`, `descripcion`, `dispositivo_tipo`, `dispositivo_marca_modelo`, `prioridad`, `latitud`, `longitud`, `direccion_texto`, `precio_estimado_sistema`, `precio_minimo_permitido`, `precio_maximo_permitido`, `presupuesto_inicial_cliente`, `precio_final_acordado`, `estado`, `fecha_solicitud`, `turno_hora_solicitud`, `chat_habilitado`, `metodo_pago_servicio`) VALUES
(1, 1, 1, 1, 'MARKETPLACE_ABIERTO', NULL, NULL, 1, 'Mantenimiento y cambio de pasta térmica laptop gamer', 'Mi laptop Lenovo Legion levanta 92 grados jugando, ventiladores ruidosos.', 'Laptop Gamer', 'Lenovo Legion 5 Pro 16ACH6H', 'NORMAL', -12.12350000, -77.03120000, 'Calle Alcanfores 450, Miraflores', 48.00, 36.00, 68.00, 50.00, NULL, 'PENDIENTE', '2026-10-13', 'TARDE', 0, 'EFECTIVO_DIRECTO'),
(2, 1, 3, 5, 'MARKETPLACE_ABIERTO', NULL, 1, 1, 'Ensamble de PC Gamer y Cable Management', 'Tengo todas las partes compradas (Ryzen 7 7800X3D + RTX 4070 Ti Super), requiero armado profesional.', 'PC Desktop', 'Gabinete Lian Li O11 Dynamic', 'ALTA', -12.12350000, -77.03120000, 'Calle Alcanfores 450, Miraflores', 80.00, 60.00, 112.00, 80.00, 85.00, 'ASIGNADO', '2026-10-13', 'TARDE', 1, 'YAPE_PLIN_DIRECTO'),
(3, 2, 2, 3, 'DIRECTA_SUCURSAL', 1, 4, 3, 'Cambio de pantalla rota HP Pavilion', 'Se cayó la laptop y la pantalla presenta líneas verticales moradas.', 'Laptop', 'HP Pavilion 15-eg0025nr', 'URGENTE', -12.09800000, -77.03500000, 'Av. Javier Prado Este 2450, San Isidro', 75.00, 56.25, 105.00, 75.00, 75.00, 'EN_CAMINO', '2026-10-13', 'TEMPRANO', 1, 'EFECTIVO_DIRECTO');

-- -----------------------------------------------------------------------------
-- 12. OFERTAS Y CONTRAPROPUESTAS
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `OfertasTecnico`;
INSERT INTO `OfertasTecnico` (`id`, `SolicitudServicio_id`, `ofertado_por_tipo`, `Tecnico_id`, `Sucursal_id`, `descripcion_oferta`, `precio_oferta`, `es_contrapropuesta`, `tiempo_estimado_llegada`, `estado`) VALUES
(1, 1, 'TECNICO_INDEPENDIENTE', 1, NULL, 'Llevo pasta térmica Arctic MX-4 sellada y compresor portátil. Llego en 30 min.', 50.00, 0, 'En 30 minutos', 'PENDIENTE'),
(2, 1, 'TECNICO_INDEPENDIENTE', 3, NULL, 'Puedo realizar el servicio hoy mismo a precio accesible con garantía de 3 meses.', 42.00, 1, 'En 45 minutos', 'PENDIENTE'),
(3, 1, 'SUCURSAL', NULL, 1, 'Propuesta oficial J&P Miraflores con boleta/factura y revisión adicional de software.', 55.00, 1, 'En 40 minutos', 'PENDIENTE'),
(4, 2, 'TECNICO_INDEPENDIENTE', 1, NULL, 'Cuento con herramientas antiestáticas, pasta Thermal Grizzly y experiencia en gabinetes Lian Li.', 85.00, 1, 'A las 4:00 PM programado', 'ACEPTADA');

-- -----------------------------------------------------------------------------
-- 13. CHAT Y MENSAJERÍA
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `ChatSala`;
INSERT INTO `ChatSala` (`id`, `SolicitudServicio_id`, `Cliente_id`, `Tecnico_id`, `esta_activa`) VALUES
(1, 2, 1, 1, 1);

TRUNCATE TABLE `MensajeChat`;
INSERT INTO `MensajeChat` (`id`, `ChatSala_id`, `remitente_id`, `contenido`, `tipo`, `leido`) VALUES
(1, 1, 1, 'Sistema: ¡Propuesta aceptada! El chat se ha desbloqueado para coordinar detalles de llegada.', 'SISTEMA', 1),
(2, 1, 4, 'Buenas tardes estimado Carlos, ya tengo mi kit de herramientas listo. Estaré llegando a las 4:00 PM.', 'TEXTO', 1),
(3, 1, 2, 'Excelente Roberto, te espero en el departamento 502, avísame en recepción para autorizar el ingreso.', 'TEXTO', 1);

-- -----------------------------------------------------------------------------
-- 14. CATÁLOGO DE PRODUCTOS
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `Producto`;
INSERT INTO `Producto` (`id`, `Sucursal_id`, `nombre`, `categoria`, `precio`, `precio_costo`, `stock`, `alerta_stock_min`, `sku`, `imagen_url`, `descripcion`, `marca`, `garantia_meses`, `estado`) VALUES
(1, 1, 'SSD Kingston NV2 1TB NVMe M.2 PCIe 4.0', 'Almacenamiento', 285.00, 210.00, 35, 5, 'SSD-KNG-1TB-NV2', 'https://images.unsplash.com/photo-1597872200969-2b65d56bd16b?auto=format&fit=crop&w=400&q=80', 'Velocidad de lectura hasta 3500 MB/s, ideal para laptops y PCs modernas.', 'Kingston', 36, 1),
(2, 1, 'Memoria RAM Corsair Vengeance RGB DDR4 16GB 3200MHz', 'Memorias RAM', 195.00, 145.00, 20, 4, 'RAM-COR-16G-3200', 'https://images.unsplash.com/photo-1541029071515-84cc54f84dc5?auto=format&fit=crop&w=400&q=80', 'Módulo de 16GB de alto rendimiento con iluminación RGB dinámica.', 'Corsair', 24, 1),
(3, 1, 'Pasta Térmica Arctic MX-4 4g con Espátula', 'Refrigeración', 38.00, 22.00, 50, 10, 'PST-ARC-MX4-4G', 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=400&q=80', 'Conductividad térmica de 8.5 W/(m·K), no conductora de electricidad.', 'Arctic', 12, 1),
(4, 2, 'Router TP-Link Archer AX12 Wi-Fi 6 Doble Banda', 'Redes', 179.00, 130.00, 15, 3, 'RTR-TPL-AX12-W6', 'https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=400&q=80', 'Velocidad de hasta 1.5 Gbps, tecnología OFDMA y 4 antenas de alta ganancia.', 'TP-Link', 24, 1),
(5, 2, 'Fuente de Poder EVGA 600W 80 Plus Bronze', 'Fuentes', 240.00, 180.00, 12, 3, 'PSU-EVG-600W-BRZ', 'https://images.unsplash.com/photo-1587202372634-32705e3bf49c?auto=format&fit=crop&w=400&q=80', 'Certificación 80+ Bronze, ventilador silencioso de 120mm y protecciones OVP/OPP.', 'EVGA', 36, 1);

-- -----------------------------------------------------------------------------
-- 15. PEDIDOS E-COMMERCE CON CULQI
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `Pedido`;
INSERT INTO `Pedido` (`id`, `numero_pedido`, `comprador_id`, `Sucursal_id`, `subtotal`, `igv`, `costo_envio`, `total`, `tipo_entrega`, `direccion_entrega`, `distrito_entrega`, `referencia_entrega`, `latitud_entrega`, `longitud_entrega`, `metodo_pago`, `culqi_charge_id`, `culqi_status`, `estado`) VALUES
(1, 'ORD-20261013-001', 2, 1, 273.73, 49.27, 0.00, 323.00, 'RECOJO_TIENDA', 'Av. José Larco 812 (Sede Miraflores)', 'Miraflores', 'Recojo en mostrador por Carlos Mendoza', -12.12210000, -77.02980000, 'CULQI_ONLINE', 'chr_live_98a7sd8f7a6s5df', 'successful', 'PAGADO'),
(2, 'ORD-20261013-002', 3, 2, 151.69, 27.31, 10.00, 189.00, 'DELIVERY_EXPRESS', 'Av. Javier Prado Este 2450', 'San Isidro', 'Dpto 301, dejar en portería', -12.09800000, -77.03500000, 'CULQI_QR', 'chr_live_76b5vc4x3z2a1s', 'successful', 'EN_CAMINO');

-- -----------------------------------------------------------------------------
-- 16. DETALLES DE PEDIDOS
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `DetallePedido`;
INSERT INTO `DetallePedido` (`id`, `Pedido_id`, `Producto_id`, `cantidad`, `precio_unitario`, `subtotal`) VALUES
(1, 1, 1, 1, 285.00, 285.00),
(2, 1, 3, 1, 38.00, 38.00),
(3, 2, 4, 1, 179.00, 179.00);

-- -----------------------------------------------------------------------------
-- 17. RESEÑAS BIDIRECCIONALES
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `Resena`;
INSERT INTO `Resena` (`id`, `SolicitudServicio_id`, `de_usuario_id`, `para_usuario_id`, `puntuacion`, `comentario`) VALUES
(1, 2, 2, 4, 5, 'Excelente técnico, llegó puntual, trajo todas sus herramientas y armó la PC sin un solo rasguño.'),
(2, 2, 4, 2, 5, 'Cliente muy atento y respetuoso, todo el espacio de trabajo estaba listo para comenzar.');

-- -----------------------------------------------------------------------------
-- 18. PENALIZACIÓN POR CANCELACIÓN
-- -----------------------------------------------------------------------------
TRUNCATE TABLE `PenalizacionCancelacion`;
INSERT INTO `PenalizacionCancelacion` (`id`, `Usuario_id`, `SolicitudServicio_id`, `motivo`, `penalizacion_puntos`) VALUES
(1, 3, 3, 'Cancelación tardía de cita técnica tras 25 minutos de espera del especialista.', 0.20);

-- -----------------------------------------------------------------------------
-- 19. EXTENSIONES v2: CATÁLOGOS DE LA UI
-- -----------------------------------------------------------------------------
INSERT INTO `ResenaEtiqueta` (`id`, `nombre`) VALUES
(1, 'Puntualidad'),
(2, 'Buen Diagnóstico'),
(3, 'Precio Justo'),
(4, 'Limpieza'),
(5, 'Amabilidad'),
(6, 'Conocimiento Técnico');

INSERT INTO `ResenaEtiquetaDetalle` (`Resena_id`, `ResenaEtiqueta_id`) VALUES
(1, 1), (1, 2), (2, 5);

INSERT INTO `CategoriaProducto` (`id`, `codigo`, `nombre`, `icono`) VALUES
(1, 'storage', 'Almacenamiento', 'hard-drive'),
(2, 'ram', 'Memorias RAM', 'memory-stick'),
(3, 'gpu', 'Tarjetas Gráficas', 'gpu'),
(4, 'power_supply', 'Fuentes de Poder', 'plug'),
(5, 'thermal_paste', 'Refrigeración', 'thermometer'),
(6, 'networking', 'Redes', 'wifi'),
(7, 'tools', 'Herramientas', 'wrench');

UPDATE `Producto` p
JOIN `CategoriaProducto` c
  ON c.`codigo` = CASE p.`categoria`
    WHEN 'Almacenamiento' THEN 'storage'
    WHEN 'Memorias RAM'    THEN 'ram'
    WHEN 'Refrigeración'    THEN 'thermal_paste'
    WHEN 'Redes'            THEN 'networking'
    WHEN 'Fuentes'          THEN 'power_supply'
    WHEN 'Tarjetas Gráficas' THEN 'gpu'
    WHEN 'Herramientas'     THEN 'tools'
  END
SET p.`CategoriaProducto_id` = c.`id`;

UPDATE `Producto` SET `precio_original` = 320.00, `destacado` = 1,
  `especificaciones` = '{"Capacidad":"1TB","Formato":"M.2 2280","Interfaz":"PCIe 4.0 NVMe","Garantía":"36 meses"}'
  WHERE `id` = 1;
UPDATE `Producto` SET `precio_original` = 230.00,
  `especificaciones` = '{"Capacidad":"16GB","Velocidad":"3200MHz","Tipo":"DDR4","Garantía":"24 meses"}'
  WHERE `id` = 2;
UPDATE `Producto` SET `precio_original` = 265.00, `destacado` = 1 WHERE `id` = 5;

-- -----------------------------------------------------------------------------
-- 20. NOTIFICACIONES DEL CLIENTE
-- -----------------------------------------------------------------------------
INSERT INTO `Notificacion` (`id`, `Usuario_id`, `titulo`, `mensaje`, `tipo`, `referencia_tipo`, `referencia_id`, `url_accion`, `leido`) VALUES
(1, 2, '¡Técnico en camino!', 'Carlos Mendoza se dirige a tu domicilio. Tiempo aprox: 18 min.', 'SERVICIO_EN_CAMINO', 'SOLICITUD', 2, '/client/appointment/2', 0),
(2, 2, 'Nueva contrapropuesta recibida', 'Un técnico postuló con S/ 42.00 a tu solicitud de mantenimiento.', 'SERVICIO_NUEVA_OFERTA', 'SOLICITUD', 1, '/client/searching-technician/1', 0),
(3, 2, 'Pedido pagado', 'Tu pedido ORD-20261013-001 fue confirmado con Culqi.', 'PEDIDO_ESTADO', 'PEDIDO', 1, '/client/order/1', 1);

-- -----------------------------------------------------------------------------
-- 21. BILLETERA DEL TÉCNICO Y COMPROBANTE DE PEDIDO
-- -----------------------------------------------------------------------------
INSERT INTO `MovimientoBilletera` (`id`, `Tecnico_id`, `SolicitudServicio_id`, `Pedido_id`, `tipo_movimiento`, `monto`, `saldo_resultante`, `metodo_pago`, `estado`, `descripcion`) VALUES
(1, 1, 2, NULL, 'INGRESO_SERVICIO',    250.00, 250.00, 'YAPE',            'CONFIRMADO', 'Pago del servicio de ensamble de PC Gamer'),
(2, 1, 2, NULL, 'COMISION_PLATAFORMA',  -37.50, 212.50, 'SALDO_BILLETERA',  'CONFIRMADO', 'Comisión J&P 15% sobre el servicio'),
(3, 1, NULL, NULL, 'RECARGA_SALDO',     145.00, 357.50, 'TARJETA_CULQI',    'CONFIRMADO', 'Recarga de saldo para comisiones pendientes'),
(4, 1, NULL, NULL, 'COMISION_PLATAFORMA', -17.50, 340.00, 'SALDO_BILLETERA', 'CONFIRMADO', 'Ajuste de comisión de servicios previos');

UPDATE `Tecnico` t
SET t.`saldo_billetera`   = (SELECT COALESCE(SUM(m.`monto`), 0) FROM `MovimientoBilletera` m WHERE m.`Tecnico_id` = t.`id` AND m.`estado` = 'CONFIRMADO'),
    t.`ganancias_totales` = (SELECT COALESCE(SUM(m.`monto`), 0) FROM `MovimientoBilletera` m WHERE m.`Tecnico_id` = t.`id` AND m.`tipo_movimiento` = 'INGRESO_SERVICIO'),
    t.`total_ofertas_enviadas`  = (SELECT COUNT(*) FROM `OfertasTecnico` o WHERE o.`Tecnico_id` = t.`id`),
    t.`total_ofertas_aceptadas` = (SELECT COUNT(*) FROM `OfertasTecnico` o WHERE o.`Tecnico_id` = t.`id` AND o.`estado` = 'ACEPTADA');

INSERT INTO `Comprobante` (`id`, `Pedido_id`, `tipo`, `serie`, `numero`, `ruc_cliente`, `razon_social`, `monto_total`, `igv`, `url_pdf`, `estado_sunat`) VALUES
(1, 1, 'BOLETA', 'B001', '00000123', '72849102', 'Alex Castillo', 323.00, 49.27, 'https://storage.jyp.pe/comprobantes/B001-00000123.pdf', 'ACEPTADO');

-- -----------------------------------------------------------------------------
-- 22. AGENDA DEMO
-- -----------------------------------------------------------------------------
UPDATE `SolicitudServicio` SET `distrito` = 'Miraflores', `modalidad` = 'DOMICILIO',
  `franja_horaria` = '05:00 PM - 07:00 PM', `notas_tecnicas` = 'Tocar el timbre del Dpto 402; hay mascota.'
  WHERE `id` = 1;
UPDATE `SolicitudServicio` SET `distrito` = 'Miraflores', `modalidad` = 'DOMICILIO',
  `franja_horaria` = '02:30 PM - 04:30 PM', `notas_tecnicas` = 'Mesa de trabajo amplia y tomacorriente disponible.'
  WHERE `id` = 2;
UPDATE `SolicitudServicio` SET `distrito` = 'San Isidro', `modalidad` = 'TALLER_SUCURSAL',
  `franja_horaria` = '09:00 AM - 11:00 AM', `notas_tecnicas` = 'El cliente dejará el equipo en el mostrador de J&P Miraflores.'
  WHERE `id` = 3;

SET SQL_SAFE_UPDATES = 1;
SET FOREIGN_KEY_CHECKS = 1;