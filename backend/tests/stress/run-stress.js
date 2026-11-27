'use strict';

/**
 * Pruebas de estrés rápidas (autocannon) para el backend J&P Technical Service.
 *
 * Endpoints evaluados:
 *   1. POST /api/auth/login
 *   2. GET  /api/services/mis-solicitudes
 *   3. POST /api/services
 *
 * Niveles: 50 / 150 / 300 conexiones, 15 s por nivel.
 *
 * Uso:
 *   cd backend
 *   npm run test:stress
 *
 * Variables opcionales:
 *   BASE_URL=http://127.0.0.1:3000
 *   STRESS_EMAIL=stress.qa@jyp.local
 *   STRESS_PASSWORD=StressTest123
 *   STRESS_SECONDS=15
 *   STRESS_LEVELS=50,150,300
 *   KEEP_STRESS_DATA=1   (conserva las solicitudes creadas; por defecto se limpian)
 *
 * Solo se ejecuta si NODE_ENV !== 'production': el script crea/actualiza un
 * usuario QA en la BD local para no tocar cuentas reales de desarrollo.
 */

const path = require('node:path');
const autocannon = require('autocannon');
const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const BASE_URL = (process.env.BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
const DURATION = Number(process.env.STRESS_SECONDS || 15);
const LEVELS = (process.env.STRESS_LEVELS || '50,150,300')
  .split(',')
  .map((n) => Number(n.trim()))
  .filter((n) => Number.isInteger(n) && n > 0);
const STRESS_EMAIL = process.env.STRESS_EMAIL || 'stress.qa@jyp.local';
const STRESS_PASSWORD = process.env.STRESS_PASSWORD || 'StressTest123';
const KEEP_DATA = process.env.KEEP_STRESS_DATA === '1';
/** Pausa entre escenarios para que el backlog de bcrypt no contamine el siguiente. */
const COOLDOWN_MS = Number(process.env.STRESS_COOLDOWN_MS || 5000);

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'servicio_tecnico',
};

if (process.env.NODE_ENV === 'production') {
  console.error('❌ Este script solo puede ejecutarse contra una BD de desarrollo/pruebas (NODE_ENV != production).');
  process.exit(1);
}

/** Contador global para simular IPs distintas y no disparar el rate limiter del login. */
let ipCounter = 0;
function nextClientIp() {
  const n = ++ipCounter;
  const b = (n >>> 16) & 255;
  const c = (n >>> 8) & 255;
  const d = (n & 255) + 1; // 1..256; 256 se clamp a 254 para evitar IP inválida
  return `10.${b}.${c}.${d > 255 ? 254 : d}`;
}

function percentile(sortedSamples, p) {
  if (!sortedSamples.length) return 0;
  const index = Math.min(sortedSamples.length - 1, Math.ceil(p * sortedSamples.length) - 1);
  return Number(sortedSamples[index].toFixed(2));
}

function countStatuses(stats) {
  const result = { ok: 0, four: 0, five: 0, other: 0 };
  for (const [code, value] of Object.entries(stats || {})) {
    const count = Number(value && value.count) || 0;
    const status = Number(code);
    if (status >= 200 && status < 300) result.ok += count;
    else if (status >= 400 && status < 500) result.four += count;
    else if (status >= 500) result.five += count;
    else result.other += count;
  }
  return result;
}

async function ensureStressUser() {
  const connection = await mysql.createConnection(dbConfig);
  try {
    const hash = bcrypt.hashSync(STRESS_PASSWORD, 10);

    await connection.query(
      `INSERT INTO Usuario
         (correo, clave, rol, nombre_completo, f_nacimiento, telefono, tipo_di,
          documento_entidad, es_verificado, estado_revision_admin, estado, latitud, longitud)
       VALUES (?, ?, 'cliente', 'QA Stress Test', '1995-01-01', '+51 900000000', 'DNI',
               '99999999', 1, 'APROBADO', 1, -12.12350000, -77.03120000)
       ON DUPLICATE KEY UPDATE
         clave = VALUES(clave), es_verificado = 1, estado_revision_admin = 'APROBADO', estado = 1`,
      [STRESS_EMAIL, hash]
    );

    const [users] = await connection.query('SELECT id FROM Usuario WHERE correo = ?', [STRESS_EMAIL]);
    const userId = users[0].id;

    await connection.query('INSERT IGNORE INTO Cliente (Usuario_id) VALUES (?)', [userId]);
    const [clients] = await connection.query('SELECT id FROM Cliente WHERE Usuario_id = ?', [userId]);
    const clienteId = clients[0].id;

    // El listado mis-solicitudes se prueba con datos reales, no con una lista vacía.
    const [countRows] = await connection.query(
      'SELECT COUNT(*) AS total FROM SolicitudServicio WHERE Cliente_id = ?',
      [clienteId]
    );
    const faltan = Math.max(0, 10 - Number(countRows[0].total));
    for (let i = 0; i < faltan; i += 1) {
      await connection.query(
        `INSERT INTO SolicitudServicio
           (Cliente_id, Categoria_id, titulo, descripcion, fecha_solicitud, prioridad)
         VALUES (?, 1, ?, ?, CURDATE(), 'NORMAL')`,
        [clienteId, `Solicitud QA inicial ${i + 1}`, 'Solicitud semilla para la prueba de estrés del listado.']
      );
    }

    return { userId, clienteId };
  } finally {
    await connection.end();
  }
}

async function cleanupStressData(userId) {
  if (KEEP_DATA) return;
  const connection = await mysql.createConnection(dbConfig);
  try {
    await connection.query('DELETE FROM Notificacion WHERE Usuario_id = ?', [userId]);
    await connection.query('DELETE FROM SolicitudServicio WHERE Cliente_id IN (SELECT id FROM Cliente WHERE Usuario_id = ?)', [userId]);
  } catch (error) {
    console.warn(`⚠ No se pudo limpiar la data QA (puedes borrarla manualmente): ${error.message}`);
  } finally {
    await connection.end();
  }
}

async function httpLogin() {
  const response = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ correo: STRESS_EMAIL, clave: STRESS_PASSWORD }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Login de preparación falló (${response.status}): ${JSON.stringify(data)}`);
  }
  return data.token;
}

function buildRequest({ method, path, body, token, rotateIp }) {
  const headers = {};
  if (body) headers['content-type'] = 'application/json';
  if (token) headers.authorization = `Bearer ${token}`;

  // autocannon requiere la ruta en `path` (no en la URL base).
  const request = { method, path, headers };
  if (body) request.body = JSON.stringify(body);
  if (rotateIp) {
    request.setupRequest = (req) => ({
      ...req,
      headers: { ...(req.headers || {}), 'x-forwarded-for': nextClientIp() },
    });
  }
  return request;
}

/**
 * Ejecuta un escenario. El evento `response` se usa solo para calcular un P95
 * exacto (autocannon expone P90 y P97.5, pero no P95).
 */
async function runScenario({ label, endpoint, connections, request }) {
  process.stdout.write(`  ${label} (${connections} conexiones)... `);

  const samples = [];
  const instance = autocannon({
    url: BASE_URL,
    connections,
    duration: DURATION,
    pipelining: 1,
    // Timeout holgado: el login con bcrypt cost=10 puede tardar >15 s a 300 conexiones.
    timeout: Math.max(45, DURATION * 3),
    requests: [request],
  });

  instance.on('response', (_client, _statusCode, _bytes, responseTime) => {
    samples.push(responseTime);
  });

  const result = await instance;
  samples.sort((a, b) => a - b);

  const statuses = countStatuses(result.statusCodeStats);
  process.stdout.write('listo\n');

  return {
    Endpoint: endpoint,
    Conexiones: connections,
    'Promedio (ms)': Number((result.latency.average || 0).toFixed(2)),
    'P95 (ms)': percentile(samples, 0.95),
    RPS: Number((result.requests.average || 0).toFixed(2)),
    '2xx': statuses.ok,
    '4xx/5xx': `${statuses.four}/${statuses.five}`,
    'Err. red': (result.errors || 0) + (result.timeouts || 0),
    _total: result.requests.total || 0,
  };
}

async function main() {
  console.log('=== J&P Technical Service — Prueba de estrés (autocannon) ===');
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`Duración: ${DURATION} s por nivel | Niveles: ${LEVELS.join(' / ')} conexiones`);
  console.log(`Payloads: ${STRESS_EMAIL} / ${STRESS_PASSWORD}\n`);

  // Preflight de disponibilidad.
  const health = await fetch(`${BASE_URL}/health`).catch(() => null);
  if (!health || !health.ok) {
    throw new Error(`El servidor no responde en ${BASE_URL}/health. Arráncalo con: npm run dev`);
  }

  console.log('Preparando usuario QA en la BD local...');
  const { userId } = await ensureStressUser();
  const token = await httpLogin();
  console.log('Login de preparación: OK (JWT obtenido)\n');

  console.log('Nota: en el escenario de login se rota X-Forwarded-For por petición para');
  console.log('      medir la capacidad real del servidor sin disparar el límite de');
  console.log('      10 intentos/IP cada 5 min (rate-limiter.ts). Sin esto habría 429.\n');

  const today = new Date().toISOString().slice(0, 10);
  const createServiceBody = {
    categoria_id: 1,
    especialidad_id: 1,
    titulo: 'Prueba de estrés - mantenimiento preventivo',
    descripcion: 'Solicitud generada por la prueba automatizada de carga.',
    dispositivo_tipo: 'Laptop',
    dispositivo_marca_modelo: 'Lenovo ThinkPad',
    prioridad: 'NORMAL',
    latitud: -12.1235,
    longitud: -77.0312,
    direccion_texto: 'Calle Alcanfores 450, Miraflores',
    distrito: 'Miraflores',
    modalidad: 'DOMICILIO',
    fecha_solicitud: today,
    turno_hora_solicitud: 'TARDE',
  };

  const scenarios = [
    {
      label: 'Login',
      endpoint: 'POST /api/auth/login',
      requestFor: () => buildRequest({
        method: 'POST',
        path: '/api/auth/login',
        body: { correo: STRESS_EMAIL, clave: STRESS_PASSWORD },
        rotateIp: true,
      }),
    },
    {
      label: 'Listado',
      endpoint: 'GET /api/services/mis-solicitudes',
      requestFor: () => buildRequest({ method: 'GET', path: '/api/services/mis-solicitudes', token }),
    },
    {
      label: 'Creación',
      endpoint: 'POST /api/services',
      requestFor: () => buildRequest({ method: 'POST', path: '/api/services', body: createServiceBody, token }),
    },
  ];

  const rows = [];
  for (const [index, scenario] of scenarios.entries()) {
    console.log(`${scenario.label}: ${scenario.endpoint}`);
    for (const connections of LEVELS) {
      rows.push(await runScenario({
        label: scenario.label,
        endpoint: scenario.endpoint,
        connections,
        request: scenario.requestFor(),
      }));
    }
    console.log('');
    if (index < scenarios.length - 1 && COOLDOWN_MS > 0) {
      process.stdout.write(`  Enfriando ${COOLDOWN_MS / 1000} s antes del siguiente endpoint... `);
      await new Promise((resolve) => setTimeout(resolve, COOLDOWN_MS));
      process.stdout.write('listo\n\n');
    }
  }

  const publicRows = rows.map(({ _total, ...row }) => row);
  console.log('=== RESULTADOS ===');
  console.table(publicRows);

  const markdownHeader =
    '| Endpoint | Conexiones | Promedio (ms) | P95 (ms) | RPS | 2xx | 4xx/5xx | Err. red |';
  const markdownDivider =
    '|---|---:|---:|---:|---:|---:|---:|---:|';
  const markdownRows = publicRows.map((row) =>
    `| ${row.Endpoint} | ${row.Conexiones} | ${row['Promedio (ms)']} | ${row['P95 (ms)']} | ${row.RPS} | ${row['2xx']} | ${row['4xx/5xx']} | ${row['Err. red']} |`
  );
  console.log('=== TABLA PARA COPIAR AL DOCUMENTO ===');
  console.log([markdownHeader, markdownDivider, ...markdownRows].join('\n'));

  const lentos = publicRows.filter((row) => row['Promedio (ms)'] > 1000 || row['P95 (ms)'] > 1000);
  if (lentos.length) {
    console.log('\n⚠ Latencia > 1000 ms detectada en:');
    for (const row of lentos) {
      console.log(`  - ${row.Endpoint} @ ${row.Conexiones}: ${row['Promedio (ms)']} ms prom / ${row['P95 (ms)']} ms P95`);
    }
  } else {
    console.log('\n✓ Ningún escenario superó 1000 ms de latencia.');
  }

  const conErrores = publicRows.filter((row) => row['Err. red'] > 0);
  if (conErrores.length) {
    console.log('\n⚠ Errores de conexión/timeout (saturación) en:');
    for (const row of conErrores) {
      console.log(`  - ${row.Endpoint} @ ${row.Conexiones}: ${row['Err. red']} errores, ${row['2xx']} respuestas 2xx`);
    }
  }

  await cleanupStressData(userId);
  if (!KEEP_DATA) console.log('Limpieza de solicitudes/notificaciones QA: OK');
  else console.log('Datos QA conservados (KEEP_STRESS_DATA=1)');

  console.log(`\nPara repetir: cd backend && npm run test:stress`);
}

main().catch((error) => {
  console.error(`\n❌ ${error.message}`);
  process.exitCode = 1;
});
