import mysql from 'mysql2/promise';

const config = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'servicio_tecnico',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

export const pool = mysql.createPool(config);

export async function connectDB(): Promise<void> {
  try {
    await pool.getConnection();
    console.log('Conexión a la base de datos establecida');
  } catch {
    console.warn('Sin conexión a la base de datos — los endpoints usarán datos de ejemplo.');
  }
}
