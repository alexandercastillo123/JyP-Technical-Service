import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { pool } from '@shared/infrastructure/database';
import { IStoreRepository, CheckoutParams } from '../../domain/interfaces/store-repository.interface';
import { Sucursal } from '../../domain/entities/branch.entity';
import { Producto } from '../../domain/entities/product.entity';
import { Pedido, EstadoPedido, Comprobante } from '../../domain/entities/order.entity';
import { notifyBranchNewOrder, notifyOrderStatus } from '@config/socket';
import { crearNotificacion } from '@shared/infrastructure/notification.service';
import { CulqiService } from '@shared/infrastructure/culqi.service';
import { PaymentLogService } from '@shared/infrastructure/payment-log.service';
import { EmailService } from '@shared/infrastructure/email.service';

function mapSucursal(r: any): Sucursal {
  return {
    id: r.id,
    usuario_id: r.Usuario_id ?? null,
    nombre: r.nombre,
    direccion: r.direccion,
    distrito: r.distrito,
    telefono: r.telefono,
    horario_atencion: r.horario_atencion,
    latitud: Number(r.latitud),
    longitud: Number(r.longitud),
    calificacion: Number(r.calificacion || 5),
    imagen_url: r.imagen_url,
    esta_abierta: Boolean(r.esta_abierta),
    creado_en: r.creado_en,
    // Configuración pública de pagos (nunca expone la llave secreta).
    acepta_culqi_online: Boolean(r.acepta_culqi_online),
    acepta_contraentrega: Boolean(r.acepta_contraentrega),
    acepta_recojo_tienda: Boolean(r.acepta_recojo_tienda),
    costo_envio_base: Number(r.costo_envio_base || 0),
    culqi_public_key: r.culqi_public_key ?? null,
    culqi_merchant_code: r.culqi_merchant_code ?? null,
    culqi_habilitado: Boolean(r.culqi_habilitado),
    qr_url: r.qr_url ?? null,
  };
}

function mapProducto(r: any): Producto {
  return {
    id: r.id,
    sucursal_id: r.Sucursal_id,
    nombre: r.nombre,
    categoria: r.categoria,
    precio: Number(r.precio),
    precio_costo: Number(r.precio_costo),
    stock: r.stock,
    alerta_stock_min: r.alerta_stock_min,
    sku: r.sku,
    imagen_url: r.imagen_url,
    descripcion: r.descripcion,
    marca: r.marca,
    garantia_meses: r.garantia_meses,
    estado: Boolean(r.estado),
    creado_en: r.creado_en,
  };
}

function mapComprobante(r: any): Comprobante {
  return {
    id: r.id,
    pedido_id: r.Pedido_id,
    tipo: r.tipo,
    serie: r.serie,
    numero: r.numero,
    ruc_cliente: r.ruc_cliente ?? null,
    razon_social: r.razon_social ?? null,
    monto_total: Number(r.monto_total),
    igv: Number(r.igv),
    estado_sunat: r.estado_sunat,
  };
}

export class StoreRepository implements IStoreRepository {
  async getBranches(): Promise<Sucursal[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT * FROM Sucursal WHERE estado_aprobacion = 'APROBADO' ORDER BY id ASC"
    );
    return rows.map(mapSucursal);
  }

  async getCulqiConfig(sucursalId: number): Promise<Sucursal | null> {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM Sucursal WHERE id = ?', [sucursalId]);
    return rows.length > 0 ? mapSucursal(rows[0]) : null;
  }

  private async getSucursalIdByUsuario(usuario_id: number): Promise<number> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Sucursal WHERE Usuario_id = ?',
      [usuario_id]
    );
    if (rows.length === 0) {
      throw { statusCode: 403, message: 'El usuario no tiene una sucursal asignada.' };
    }
    return rows[0].id;
  }

  /** La sucursal crea un producto en su catálogo. */
  async createProduct(usuario_id: number, data: {
    nombre: string; categoria?: string; precio: number; stock: number; sku: string;
    descripcion?: string; marca?: string; imagen_url?: string; garantia_meses?: number;
    precio_costo?: number; sucursal_id?: number;
  }): Promise<Producto> {
    const sucursalId = data.sucursal_id ?? await this.getSucursalIdByUsuario(usuario_id);
    const [result] = await pool.query<ResultSetHeader>(
      `INSERT INTO Producto (Sucursal_id, nombre, categoria, precio, precio_costo, stock, alerta_stock_min, sku, imagen_url, descripcion, marca, garantia_meses, estado)
       VALUES (?, ?, ?, ?, ?, ?, 5, ?, ?, ?, ?, ?, 1)`,
      [
        sucursalId, data.nombre, data.categoria || 'General', data.precio,
        data.precio_costo ?? 0, data.stock, data.sku, data.imagen_url || null,
        data.descripcion || null, data.marca || null, data.garantia_meses ?? 12,
      ]
    );
    return (await this.getProductById(result.insertId))!;
  }

  /** La sucursal actualiza su producto (stock, precio, datos o estado). */
  async updateProduct(usuario_id: number, producto_id: number, data: {
    nombre?: string; categoria?: string; precio?: number; stock?: number;
    descripcion?: string; marca?: string; imagen_url?: string; estado?: boolean;
    precio_costo?: number; sucursal_id?: number;
  }): Promise<Producto> {
    const sucursalId = data.sucursal_id ?? await this.getSucursalIdByUsuario(usuario_id);

    const [prodRows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Producto WHERE id = ? AND Sucursal_id = ?',
      [producto_id, sucursalId]
    );
    if (prodRows.length === 0) {
      throw { statusCode: 404, message: 'Producto no encontrado en tu sucursal.' };
    }

    const campos: Record<string, any> = { ...data };
    const sets: string[] = [];
    const values: any[] = [];
    for (const [k, v] of Object.entries(campos)) {
      if (v !== undefined && k !== 'id' && k !== 'sucursal_id') {
        sets.push(`${k} = ?`);
        values.push(v);
      }
    }
    if (sets.length > 0) {
      values.push(producto_id);
      await pool.query(`UPDATE Producto SET ${sets.join(', ')} WHERE id = ?`, values);
    }
    return (await this.getProductById(producto_id))!;
  }

  /** Quitar producto: borrado lógico para conservar FK e historial de pedidos. */
  async deleteProduct(usuario_id: number, producto_id: number): Promise<Producto> {
    const sucursalId = await this.getSucursalIdByUsuario(usuario_id);
    const [prodRows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Producto WHERE id = ? AND Sucursal_id = ?',
      [producto_id, sucursalId]
    );
    if (prodRows.length === 0) {
      throw { statusCode: 404, message: 'Producto no encontrado en tu sucursal.' };
    }
    await pool.query('UPDATE Producto SET estado = 0 WHERE id = ?', [producto_id]);
    return (await this.getProductById(producto_id))!;
  }

  async getProducts(sucursal_id?: number, categoria?: string): Promise<Producto[]> {
    let query = 'SELECT * FROM Producto WHERE estado = 1';
    const params: any[] = [];
    if (sucursal_id) {
      query += ' AND Sucursal_id = ?';
      params.push(sucursal_id);
    }
    if (categoria) {
      query += ' AND (categoria = ? OR CategoriaProducto_id = (SELECT id FROM CategoriaProducto WHERE codigo = ?))';
      params.push(categoria, categoria);
    }
    query += ' ORDER BY destacado DESC, id ASC';
    const [rows] = await pool.query<RowDataPacket[]>(query, params);
    return rows.map(mapProducto);
  }

  async getProductById(id: number): Promise<Producto | null> {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM Producto WHERE id = ?', [id]);
    return rows.length > 0 ? mapProducto(rows[0]) : null;
  }

  /**
   * Checkout ACID (PROP-03):
   * 1. Todos los items deben pertenecer a la MISMA sucursal (validación en servidor).
   * 2. El costo de envío lo define la TIENDA (Sucursal.costo_envio_base), nunca el cliente.
   * 3. CULQI_ONLINE cobra de inmediato y descuenta stock en la transacción; si la BD
   *    falla después del cargo, se reembolsa en Culqi (compensación).
   * 4. CULQI_QR solo genera la orden: el pedido queda PENDIENTE_PAGO y el stock se
   *    descuenta cuando el webhook confirma el pago (ver confirmarPagoQrDesdeWebhook).
   * 5. Contraentrega queda PENDIENTE_PAGO con stock reservado desde el checkout.
   * 6. El stock se descuenta con SELECT ... FOR UPDATE + UPDATE condicional: dos
   *    compras simultáneas no pueden vender stock que no hay.
   */
  async checkout(params: CheckoutParams): Promise<Pedido> {
    if (!params.items || params.items.length === 0) {
      throw { statusCode: 400, message: 'El carrito de compras no contiene productos.' };
    }

    // 1. Sucursal (debe existir y estar aprobada para vender)
    const [sucRows] = await pool.query<RowDataPacket[]>(
      "SELECT id, Usuario_id, nombre, costo_envio_base FROM Sucursal WHERE id = ? AND estado_aprobacion = 'APROBADO'",
      [params.sucursal_id]
    );
    if (sucRows.length === 0) {
      throw { statusCode: 404, message: 'La tienda seleccionada no existe o no está aprobada.' };
    }

    // 2. Resolver productos y validar sucursal única (el stock autoritativo se
    //    vuelve a verificar bloqueando las filas dentro de la transacción)
    const resolvedItems: { producto: Producto; cantidad: number }[] = [];
    let subtotal = 0;

    for (const item of params.items) {
      const prod = await this.getProductById(item.producto_id);
      if (!prod) {
        throw { statusCode: 404, message: `Producto con ID ${item.producto_id} no encontrado.` };
      }
      if (!prod.estado) {
        throw {
          statusCode: 400,
          message: `El producto "${prod.nombre}" ya no está disponible.`,
        };
      }
      if (prod.sucursal_id !== params.sucursal_id) {
        throw {
          statusCode: 400,
          message: `El carrito solo puede contener productos de una sucursal. "${prod.nombre}" pertenece a otra tienda.`,
        };
      }
      subtotal += prod.precio * item.cantidad;
      resolvedItems.push({ producto: prod, cantidad: item.cantidad });
    }

    // 3. Totales — el envío lo cobra la tienda según su tarifa configurada (F-10)
    const costoEnvio = params.tipo_entrega === 'DELIVERY_EXPRESS'
      ? Number(sucRows[0].costo_envio_base || 0)
      : 0;
    const igv = Math.round(subtotal * 0.18 * 100) / 100;
    const total = Math.round((subtotal + costoEnvio) * 100) / 100;
    const numeroPedido = `JYP-ORD-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 900 + 100)}`;

    // 4. Cobro con Culqi (server-to-server) según método
    const metodoPago = this.normalizarMetodoPago(params.metodo_pago);
    let culqiChargeId: string | null = null;
    let culqiStatus: string | null = null;
    let culqiRaw: any = null;
    let qrData: string | null = null;
    let estadoInicial: EstadoPedido = 'PAGADO';
    let reservarStock = true;

    const comprador = await this.getComprador(params.comprador_id);

    if (metodoPago === 'CULQI_ONLINE') {
      try {
        const cargo = await CulqiService.crearCargo({
          montoSoles: total,
          email: comprador?.correo || 'cliente@jyp.pe',
          token: params.culqi_token,
          descripcion: `Pedido ${numeroPedido} - J&P Technical Service`,
          pedidoRef: numeroPedido,
          idempotencyKey: numeroPedido,
        });
        culqiChargeId = cargo.charge_id;
        culqiStatus = cargo.status;
        culqiRaw = cargo.raw ?? null;
      } catch (error) {
        await PaymentLogService.registrar({
          numeroPedido,
          metodoPago,
          montoSoles: total,
          status: (error as any)?.statusCode === 402 ? 'rejected' : 'failed',
          errorMensaje: (error as any)?.message || 'Error al cobrar con Culqi',
          raw: (error as any)?.culqi,
        });
        throw error;
      }
      // PAGADO: el stock se descuenta en la transacción de abajo
    } else if (metodoPago === 'CULQI_QR') {
      try {
        const ordenQr = await CulqiService.crearCargoQr({
          montoSoles: total,
          email: comprador?.correo || 'cliente@jyp.pe',
          descripcion: `Pedido QR ${numeroPedido} - J&P Technical Service`,
          pedidoRef: numeroPedido,
          idempotencyKey: numeroPedido,
        });
        culqiChargeId = ordenQr.charge_id;
        culqiStatus = ordenQr.status;
        culqiRaw = ordenQr.raw ?? null;
        qrData = ordenQr.qr_data ?? null;
      } catch (error) {
        await PaymentLogService.registrar({
          numeroPedido,
          metodoPago,
          montoSoles: total,
          status: 'failed',
          errorMensaje: (error as any)?.message || 'Error al generar QR de Culqi',
          raw: (error as any)?.culqi,
        });
        throw error;
      }
      // El pedido NO figura pagado ni descuenta stock hasta que el webhook confirme
      estadoInicial = 'PENDIENTE_PAGO';
      reservarStock = false;
    } else {
      // Contraentrega: el pago se cobra al entregar, pero el stock se reserva ya
      estadoInicial = 'PENDIENTE_PAGO';
    }

    // 5. Transacción: pedido + detalle + stock (bloqueado) + comprobante
    const connection = await pool.getConnection();
    let pedidoId: number;
    let cargoACompensar = metodoPago === 'CULQI_ONLINE' ? culqiChargeId : null;
    try {
      await connection.beginTransaction();

      // Stock autoritativo: bloqueo pesimista de las filas de producto
      for (const item of resolvedItems) {
        const [stockRows] = await connection.query<RowDataPacket[]>(
          'SELECT stock, estado FROM Producto WHERE id = ? FOR UPDATE',
          [item.producto.id]
        );
        if (stockRows.length === 0 || !Boolean(Number(stockRows[0].estado))) {
          throw { statusCode: 400, message: `El producto "${item.producto.nombre}" ya no está disponible.` };
        }
        if (stockRows[0].stock < item.cantidad) {
          throw {
            statusCode: 400,
            message: `Stock insuficiente para "${item.producto.nombre}". Disponible: ${stockRows[0].stock}, solicitado: ${item.cantidad}.`,
          };
        }
      }

      const [orderResult] = await connection.query<ResultSetHeader>(
        `INSERT INTO Pedido (
          numero_pedido, comprador_id, Sucursal_id, subtotal, igv, costo_envio, total,
          tipo_entrega, direccion_entrega, distrito_entrega, referencia_entrega,
          latitud_entrega, longitud_entrega, metodo_pago, culqi_charge_id, culqi_status,
          estado, hora_pago, qr_data
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          numeroPedido, params.comprador_id, params.sucursal_id, subtotal, igv, costoEnvio, total,
          params.tipo_entrega, params.direccion_entrega || null, params.distrito_entrega || null,
          params.referencia_entrega || null, params.latitud_entrega || null, params.longitud_entrega || null,
          metodoPago, culqiChargeId, culqiStatus, estadoInicial,
          estadoInicial === 'PAGADO' ? new Date() : null, qrData,
        ]
      );
      pedidoId = orderResult.insertId;

      for (const item of resolvedItems) {
        await connection.query(
          `INSERT INTO DetallePedido (Pedido_id, Producto_id, cantidad, precio_unitario, subtotal)
           VALUES (?, ?, ?, ?, ?)`,
          [pedidoId, item.producto.id, item.cantidad, item.producto.precio, item.producto.precio * item.cantidad]
        );
        if (reservarStock) {
          const [stockUpdate] = await connection.query<ResultSetHeader>(
            'UPDATE Producto SET stock = stock - ? WHERE id = ? AND stock >= ?',
            [item.cantidad, item.producto.id, item.cantidad]
          );
          if (stockUpdate.affectedRows === 0) {
            throw {
              statusCode: 409,
              message: `El stock de "${item.producto.nombre}" se agotó durante el proceso de compra. Intenta nuevamente.`,
            };
          }
        }
      }

      // Comprobante automático (boleta/factura)
      const esFactura = params.tipo_comprobante === 'FACTURA';
      const [serieRows] = await connection.query<RowDataPacket[]>(
        'SELECT numero FROM Comprobante WHERE serie = ? ORDER BY CAST(numero AS UNSIGNED) DESC LIMIT 1',
        [esFactura ? 'F001' : 'B001']
      );
      const siguienteNumero = String((Number(serieRows[0]?.numero || 0) + 1)).padStart(8, '0');
      await connection.query(
        `INSERT INTO Comprobante (Pedido_id, tipo, serie, numero, ruc_cliente, razon_social, monto_total, igv, estado_sunat)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDIENTE')`,
        [
          pedidoId, esFactura ? 'FACTURA' : 'BOLETA', esFactura ? 'F001' : 'B001', siguienteNumero,
          esFactura ? (params.ruc_cliente || null) : null,
          esFactura ? (params.razon_social || null) : (comprador?.nombre_completo || null),
          total, igv,
        ]
      );

      await connection.commit();
      // La transacción confirmó: ya no hace falta compensar el cargo
      cargoACompensar = null;
    } catch (error) {
      await connection.rollback();
      // Compensación: si Culqi ya cobró y la BD falló, se revierte el dinero
      if (cargoACompensar) {
        await CulqiService.reembolsarCargo(cargoACompensar, total, 'fallo_transaccion_pedido');
      }
      throw error;
    } finally {
      connection.release();
    }

    if (culqiChargeId && (metodoPago === 'CULQI_ONLINE' || metodoPago === 'CULQI_QR')) {
      await PaymentLogService.registrar({
        pedidoId,
        numeroPedido,
        metodoPago,
        culqiChargeId,
        montoSoles: total,
        status: metodoPago === 'CULQI_ONLINE' ? 'success' : 'pending',
        raw: culqiRaw,
      });
    }

    const pedido = await this.getOrderById(pedidoId);
    const resultado = { ...(pedido!), qr_data: qrData };

    // 6. Notificaciones: sucursal + comprador
    notifyBranchNewOrder(params.sucursal_id, {
      pedido_id: pedidoId,
      numero_pedido: numeroPedido,
      total,
      estado: estadoInicial,
      tipo_entrega: params.tipo_entrega,
      comprador_id: params.comprador_id,
      items_count: resolvedItems.length,
      creado_en: new Date().toISOString(),
    });

    if (sucRows[0].Usuario_id) {
      await crearNotificacion({
        usuario_id: sucRows[0].Usuario_id,
        titulo: 'Nuevo pedido',
        mensaje: estadoInicial === 'PAGADO'
          ? `Pedido ${numeroPedido} pagado por S/ ${total.toFixed(2)} (${params.tipo_entrega === 'DELIVERY_EXPRESS' ? 'delivery' : 'recojo'}).`
          : `Pedido ${numeroPedido} por S/ ${total.toFixed(2)} pendiente de pago (${params.tipo_entrega === 'DELIVERY_EXPRESS' ? 'delivery' : 'recojo'}).`,
        tipo: 'PEDIDO_NUEVO',
        referencia_tipo: 'PEDIDO',
        referencia_id: pedidoId,
        url_accion: `/branch/orders/${pedidoId}`,
      });
    }

    await crearNotificacion({
      usuario_id: params.comprador_id,
      titulo: estadoInicial === 'PAGADO' ? 'Pedido pagado' : 'Pedido registrado',
      mensaje: estadoInicial === 'PAGADO'
        ? `Tu pedido ${numeroPedido} fue confirmado. Total: S/ ${total.toFixed(2)}.`
        : metodoPago === 'CULQI_QR'
          ? `Tu pedido ${numeroPedido} quedó pendiente: escanea y paga el QR por S/ ${total.toFixed(2)}.`
          : `Tu pedido ${numeroPedido} quedó pendiente de pago (contraentrega). Total: S/ ${total.toFixed(2)}.`,
      tipo: 'PEDIDO_ESTADO',
      referencia_tipo: 'PEDIDO',
      referencia_id: pedidoId,
      url_accion: `/client/order/${pedidoId}`,
    });

    if (comprador && estadoInicial === 'PAGADO') {
      await EmailService.sendOrderConfirmation(comprador.correo, comprador.nombre_completo, numeroPedido, total);
    }

    return resultado as Pedido;
  }

  /**
   * Confirma el pago de un pedido CULQI_QR (llamado por el webhook de Culqi o,
   * en su defecto, por la sucursal que verificó el pago del QR manualmente).
   * Idempotente: solo actúa si el pedido sigue PENDIENTE_PAGO.
   * Descuenta el stock en transacción con bloqueo pesimista; si ya no hay stock,
   * cancela el pedido y compensa el cobro con un reembolso.
   */
  async confirmarPagoQr(numeroPedido: string, culqiStatus: string): Promise<Pedido> {
    const connection = await pool.getConnection();
    let pedidoDbId: number;
    let quedoPagado = false;
    try {
      await connection.beginTransaction();

      const [pedRows] = await connection.query<RowDataPacket[]>(
        'SELECT id, estado, total, culqi_charge_id FROM Pedido WHERE numero_pedido = ? FOR UPDATE',
        [numeroPedido]
      );
      if (pedRows.length === 0) {
        throw { statusCode: 404, message: `Pedido ${numeroPedido} no encontrado.` };
      }
      const pedidoRow = pedRows[0];
      pedidoDbId = pedidoRow.id;

      // Idempotencia: el webhook puede llegar duplicado
      if (pedidoRow.estado !== 'PENDIENTE_PAGO') {
        await connection.commit();
        const actual = await this.getOrderById(pedidoDbId);
        return actual!;
      }

      const [detalles] = await connection.query<RowDataPacket[]>(
        'SELECT Producto_id, cantidad FROM DetallePedido WHERE Pedido_id = ?',
        [pedidoDbId]
      );

      let productoSinStock: string | null = null;
      for (const d of detalles) {
        const [prodRows] = await connection.query<RowDataPacket[]>(
          'SELECT nombre, stock FROM Producto WHERE id = ? FOR UPDATE',
          [d.Producto_id]
        );
        if (prodRows.length === 0 || Number(prodRows[0].stock) < d.cantidad) {
          productoSinStock = prodRows.length > 0 ? prodRows[0].nombre : `Producto ${d.Producto_id}`;
          break;
        }
      }

      if (productoSinStock) {
        // Se recibió el pago pero el stock ya no alcanza: se cancela y reembolsa
        await connection.query(
          "UPDATE Pedido SET estado = 'CANCELADO', motivo_cancelacion = ?, culqi_status = ? WHERE id = ?",
          [`Pago recibido, pero sin stock suficiente de "${productoSinStock}". Se procesa el reembolso.`, culqiStatus, pedidoDbId]
        );
        await connection.commit();
        if (pedidoRow.culqi_charge_id) {
          await CulqiService.reembolsarCargo(pedidoRow.culqi_charge_id, Number(pedidoRow.total), 'sin_stock_tras_pago_qr');
        }
      } else {
        for (const d of detalles) {
          const [upd] = await connection.query<ResultSetHeader>(
            'UPDATE Producto SET stock = stock - ? WHERE id = ? AND stock >= ?',
            [d.cantidad, d.Producto_id, d.cantidad]
          );
          if (upd.affectedRows === 0) {
            throw { statusCode: 409, message: 'Conflicto de stock al confirmar el pago.' };
          }
        }
        await connection.query(
          "UPDATE Pedido SET estado = 'PAGADO', culqi_status = ?, hora_pago = NOW() WHERE id = ? AND estado = 'PENDIENTE_PAGO'",
          [culqiStatus, pedidoDbId]
        );
        await connection.commit();
        quedoPagado = true;
      }
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    const pedido = (await this.getOrderById(pedidoDbId!))!;

    await PaymentLogService.registrar({
      pedidoId: pedidoDbId,
      numeroPedido: pedido.numero_pedido,
      metodoPago: 'CULQI_QR',
      culqiChargeId: pedido.culqi_charge_id,
      montoSoles: Number(pedido.total),
      status: quedoPagado ? 'success' : 'failed',
      errorMensaje: quedoPagado ? null : `Pedido ${pedido.estado} tras confirmación de pago QR`,
      raw: { culqi_status: culqiStatus, pedido_estado: pedido.estado },
    });

    if (quedoPagado) {
      // El pedido pasó a PAGADO: avisar a comprador y sucursal (socket + notificación + correo)
      notifyOrderStatus(pedido.comprador_id, {
        pedido_id: pedido.id,
        numero_pedido: pedido.numero_pedido,
        nuevo_estado: 'PAGADO',
        timestamp: new Date().toISOString(),
      });
      await crearNotificacion({
        usuario_id: pedido.comprador_id,
        titulo: 'Pago confirmado',
        mensaje: `Tu pedido ${pedido.numero_pedido} fue pagado. Total: S/ ${pedido.total.toFixed(2)}.`,
        tipo: 'PEDIDO_ESTADO',
        referencia_tipo: 'PEDIDO',
        referencia_id: pedido.id,
        url_accion: `/client/order/${pedido.id}`,
      });
      const [sucRows] = await pool.query<RowDataPacket[]>(
        'SELECT Usuario_id FROM Sucursal WHERE id = ?',
        [pedido.sucursal_id]
      );
      if (sucRows.length > 0 && sucRows[0].Usuario_id) {
        await crearNotificacion({
          usuario_id: sucRows[0].Usuario_id,
          titulo: 'Pago de pedido confirmado',
          mensaje: `El pedido ${pedido.numero_pedido} fue pagado (S/ ${pedido.total.toFixed(2)}). Ya puedes prepararlo.`,
          tipo: 'PEDIDO_ESTADO',
          referencia_tipo: 'PEDIDO',
          referencia_id: pedido.id,
          url_accion: `/branch/orders/${pedido.id}`,
        });
      }
      if (pedido.comprador) {
        await EmailService.sendOrderConfirmation(pedido.comprador.correo, pedido.comprador.nombre_completo, pedido.numero_pedido, pedido.total);
      }
    } else if (pedido.estado === 'CANCELADO') {
      await crearNotificacion({
        usuario_id: pedido.comprador_id,
        titulo: 'Pedido cancelado por falta de stock',
        mensaje: `Tu pedido ${pedido.numero_pedido} fue cancelado porque un producto se agotó; el pago será reembolsado.`,
        tipo: 'PEDIDO_ESTADO',
        referencia_tipo: 'PEDIDO',
        referencia_id: pedido.id,
        url_accion: `/client/order/${pedido.id}`,
      });
    }

    return pedido;
  }

  private normalizarMetodoPago(metodo: string): string {
    const mapa: Record<string, string> = {
      CULQI: 'CULQI_ONLINE',
      YAPE: 'CONTRAENTREGA_EFECTIVO',
      PLIN: 'CONTRAENTREGA_EFECTIVO',
      EFECTIVO: 'CONTRAENTREGA_EFECTIVO',
    };
    return mapa[metodo] || metodo;
  }

  private async getComprador(usuario_id: number): Promise<{ nombre_completo: string; correo: string } | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT nombre_completo, correo FROM Usuario WHERE id = ?',
      [usuario_id]
    );
    return rows.length > 0 ? rows[0] as any : null;
  }

  async getBranchIdByUserId(usuario_id: number): Promise<number | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Sucursal WHERE Usuario_id = ?',
      [usuario_id]
    );
    return rows.length > 0 ? rows[0].id : null;
  }

  async getOrderById(id: number): Promise<Pedido | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT p.*, s.nombre AS sucursal_nombre,
              u.nombre_completo, u.correo, u.telefono
       FROM Pedido p
       JOIN Sucursal s ON p.Sucursal_id = s.id
       JOIN Usuario u ON p.comprador_id = u.id
       WHERE p.id = ?`,
      [id]
    );
    if (rows.length === 0) return null;
    const r = rows[0];

    const [itemRows] = await pool.query<RowDataPacket[]>(
      `SELECT dp.*, pr.nombre AS producto_nombre, pr.sku, pr.imagen_url
       FROM DetallePedido dp JOIN Producto pr ON dp.Producto_id = pr.id
       WHERE dp.Pedido_id = ?`,
      [id]
    );

    const [compRows] = await pool.query<RowDataPacket[]>(
      'SELECT * FROM Comprobante WHERE Pedido_id = ?',
      [id]
    );

    return {
      id: r.id,
      numero_pedido: r.numero_pedido,
      comprador_id: r.comprador_id,
      sucursal_id: r.Sucursal_id,
      sucursal_nombre: r.sucursal_nombre,
      subtotal: Number(r.subtotal),
      igv: Number(r.igv),
      costo_envio: Number(r.costo_envio),
      descuento: Number(r.descuento || 0),
      total: Number(r.total),
      tipo_entrega: r.tipo_entrega,
      direccion_entrega: r.direccion_entrega,
      distrito_entrega: r.distrito_entrega,
      referencia_entrega: r.referencia_entrega,
      latitud_entrega: r.latitud_entrega ? Number(r.latitud_entrega) : null,
      longitud_entrega: r.longitud_entrega ? Number(r.longitud_entrega) : null,
      metodo_pago: r.metodo_pago,
      culqi_charge_id: r.culqi_charge_id,
      culqi_status: r.culqi_status,
      qr_data: r.qr_data ?? null,
      estado: r.estado,
      motivo_cancelacion: r.motivo_cancelacion ?? null,
      creado_en: r.creado_en,
      comprobante: compRows.length > 0 ? mapComprobante(compRows[0]) : undefined,
      comprador: {
        id: r.comprador_id,
        nombre_completo: r.nombre_completo,
        correo: r.correo,
        telefono: r.telefono,
      },
      items: itemRows.map(it => ({
        id: it.id,
        pedido_id: it.Pedido_id,
        producto_id: it.Producto_id,
        producto_nombre: it.producto_nombre,
        sku: it.sku,
        imagen_url: it.imagen_url,
        cantidad: it.cantidad,
        precio_unitario: Number(it.precio_unitario),
        subtotal: Number(it.subtotal),
      })),
    };
  }

  async getMyOrders(comprador_id: number): Promise<Pedido[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Pedido WHERE comprador_id = ? ORDER BY creado_en DESC',
      [comprador_id]
    );
    const pedidos: Pedido[] = [];
    for (const r of rows) {
      const ord = await this.getOrderById(r.id);
      if (ord) pedidos.push(ord);
    }
    return pedidos;
  }

  async getBranchOrders(sucursal_id: number): Promise<Pedido[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Pedido WHERE Sucursal_id = ? ORDER BY creado_en DESC',
      [sucursal_id]
    );
    const pedidos: Pedido[] = [];
    for (const r of rows) {
      const ord = await this.getOrderById(r.id);
      if (ord) pedidos.push(ord);
    }
    return pedidos;
  }

  async updateOrderStatus(order_id: number, nuevo_estado: EstadoPedido): Promise<Pedido> {
    // Un pedido CULQI_QR pendiente solo puede pasar a PAGADO confirmando el pago
    // (descuenta stock en transacción); no es un simple cambio de estado.
    if (nuevo_estado === 'PAGADO') {
      const actual = await this.getOrderById(order_id);
      if (actual && actual.metodo_pago === 'CULQI_QR' && actual.estado === 'PENDIENTE_PAGO') {
        return this.confirmarPagoQr(actual.numero_pedido, 'confirmed_manual');
      }
    }

    const horaColumnas: Record<string, string> = {
      PAGADO: 'hora_pago',
      EN_PREPARACION: 'hora_preparacion',
      LISTO_PARA_RECOJO: 'hora_listo_recojo',
      EN_CAMINO: 'hora_despacho_camino',
      EN_PUNTO_ENTREGA: 'hora_llegada_punto_entrega',
      ENTREGADO: 'hora_confirmacion_entrega',
    };

    const columnaHora = horaColumnas[nuevo_estado];
    await pool.query(
      `UPDATE Pedido SET estado = ?${columnaHora ? `, ${columnaHora} = NOW()` : ''} WHERE id = ?`,
      [nuevo_estado, order_id]
    );

    const updated = await this.getOrderById(order_id);
    if (!updated) {
      throw { statusCode: 404, message: 'Pedido no encontrado.' };
    }

    notifyOrderStatus(updated.comprador_id, {
      pedido_id: order_id,
      numero_pedido: updated.numero_pedido,
      nuevo_estado,
      timestamp: new Date().toISOString(),
    });

    await crearNotificacion({
      usuario_id: updated.comprador_id,
      titulo: 'Actualización de pedido',
      mensaje: `Tu pedido ${updated.numero_pedido} pasó a estado ${nuevo_estado.replace(/_/g, ' ').toLowerCase()}.`,
      tipo: 'PEDIDO_ESTADO',
      referencia_tipo: 'PEDIDO',
      referencia_id: order_id,
      url_accion: `/client/order/${order_id}`,
    });

    return updated;
  }

  /**
   * Cancelación de pedido con restauración de stock (transacción ACID).
   * Permitida solo antes de que salga en delivery (no EN_CAMINO ni posteriores).
   */
  async cancelOrder(order_id: number, usuario_id: number, motivo: string): Promise<Pedido> {
    const pedido = await this.getOrderById(order_id);
    if (!pedido) {
      throw { statusCode: 404, message: 'Pedido no encontrado.' };
    }

    const cancelables: EstadoPedido[] = ['PENDIENTE_PAGO', 'PAGADO', 'EN_PREPARACION', 'LISTO_PARA_RECOJO'];
    if (!cancelables.includes(pedido.estado)) {
      throw {
        statusCode: 400,
        message: `No se puede cancelar un pedido en estado ${pedido.estado}.`,
      };
    }

    const [sucRows] = await pool.query<RowDataPacket[]>(
      'SELECT Usuario_id FROM Sucursal WHERE id = ?',
      [pedido.sucursal_id]
    );
    const esComprador = pedido.comprador_id === usuario_id;
    const esSucursal = sucRows.length > 0 && sucRows[0].Usuario_id === usuario_id;
    if (!esComprador && !esSucursal) {
      throw { statusCode: 403, message: 'Solo el comprador o la sucursal pueden cancelar el pedido.' };
    }

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      await connection.query(
        "UPDATE Pedido SET estado = 'CANCELADO', motivo_cancelacion = ? WHERE id = ?",
        [motivo, order_id]
      );

      // Restaurar stock de cada detalle. Ojo: los pedidos CULQI_QR nunca
      // descontaron stock (se descuenta al confirmarse el pago), así que al
      // cancelarlos no hay nada que restaurar (PROP-03).
      const stockDescontado = pedido.metodo_pago !== 'CULQI_QR';
      if (stockDescontado) {
        const [detalles] = await connection.query<RowDataPacket[]>(
          'SELECT Producto_id, cantidad FROM DetallePedido WHERE Pedido_id = ?',
          [order_id]
        );
        for (const d of detalles) {
          await connection.query('UPDATE Producto SET stock = stock + ? WHERE id = ?', [d.cantidad, d.Producto_id]);
        }
      }

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    const actualizado = (await this.getOrderById(order_id))!;

    const contraparte = esComprador
      ? (sucRows.length > 0 ? sucRows[0].Usuario_id : null)
      : pedido.comprador_id;
    if (contraparte) {
      await crearNotificacion({
        usuario_id: contraparte,
        titulo: 'Pedido cancelado',
        mensaje: `El pedido ${pedido.numero_pedido} fue cancelado. Motivo: ${motivo}`,
        tipo: 'PEDIDO_ESTADO',
        referencia_tipo: 'PEDIDO',
        referencia_id: order_id,
      });
    }

    return actualizado;
  }

  async updatePaymentConfig(usuario_id: number, data: {
    acepta_culqi_online?: boolean;
    acepta_contraentrega?: boolean;
    acepta_recojo_tienda?: boolean;
    costo_envio_base?: number;
    culqi_public_key?: string;
    culqi_merchant_code?: string;
    culqi_habilitado?: boolean;
    qr_url?: string;
  }): Promise<Sucursal> {
    const [sucRows] = await pool.query<RowDataPacket[]>(
      'SELECT id FROM Sucursal WHERE Usuario_id = ?',
      [usuario_id]
    );
    if (sucRows.length === 0) {
      throw { statusCode: 403, message: 'El usuario no tiene una sucursal asignada.' };
    }
    const sucursalId = sucRows[0].id;

    const campos: Record<string, any> = {
      acepta_culqi_online: data.acepta_culqi_online !== undefined ? (data.acepta_culqi_online ? 1 : 0) : undefined,
      acepta_contraentrega: data.acepta_contraentrega !== undefined ? (data.acepta_contraentrega ? 1 : 0) : undefined,
      acepta_recojo_tienda: data.acepta_recojo_tienda !== undefined ? (data.acepta_recojo_tienda ? 1 : 0) : undefined,
      costo_envio_base: data.costo_envio_base,
      culqi_public_key: data.culqi_public_key,
      culqi_merchant_code: data.culqi_merchant_code,
      culqi_habilitado: data.culqi_habilitado !== undefined ? (data.culqi_habilitado ? 1 : 0) : undefined,
      qr_url: data.qr_url,
    };

    const sets: string[] = [];
    const values: any[] = [];
    for (const [k, v] of Object.entries(campos)) {
      if (v !== undefined) {
        sets.push(`${k} = ?`);
        values.push(v);
      }
    }
    if (sets.length > 0) {
      values.push(sucursalId);
      await pool.query(`UPDATE Sucursal SET ${sets.join(', ')} WHERE id = ?`, values);
    }

    const [rows] = await pool.query<RowDataPacket[]>('SELECT * FROM Sucursal WHERE id = ?', [sucursalId]);
    return mapSucursal(rows[0]);
  }
}
