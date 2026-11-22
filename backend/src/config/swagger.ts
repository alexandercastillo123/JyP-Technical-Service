import { Express } from 'express';
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'J&P Technical Service API',
      version: '1.0.0',
      description:
        'API REST para la aplicación de servicios técnicos a domicilio. ' +
        'Clientes solicitan soporte IT (PCs, laptops, redes, etc.) y técnicos certificados reciben el trabajo en tiempo real.',
      contact: {
        name: 'J&P Servicios Técnicos',
        url: 'https://github.com/alexandercastillo123/JyP-Technical-Service',
      },
      license: { name: 'ISC' },
    },
    servers: [
      { url: 'http://localhost:3000', description: 'Desarrollo' },
      { url: 'https://api.jptech.pe', description: 'Producción' },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Usuario: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            correo: { type: 'string', format: 'email', example: 'juan.perez@email.com' },
            rol: { type: 'string', enum: ['cliente', 'tecnico'], example: 'cliente' },
            nombre_completo: { type: 'string', example: 'Juan Pérez' },
            telefono: { type: 'string', example: '+51 999 999 999' },
            tipo_di: { type: 'string', example: 'DNI' },
            documento_entidad: { type: 'string', example: '12345678' },
            es_verificado: { type: 'boolean', example: true },
            creado_en: { type: 'string', format: 'date-time', example: '2026-01-01T10:00:00Z' },
            estado: { type: 'boolean', example: true },
          },
          required: ['id', 'correo', 'rol', 'nombre_completo', 'es_verificado', 'estado'],
        },
        Cliente: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            usuario_id: { type: 'integer', example: 1 },
          },
          required: ['id', 'usuario_id'],
        },
        Tecnico: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 5 },
            usuario_id: { type: 'integer', example: 5 },
          },
          required: ['id', 'usuario_id'],
        },
        Categoria: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            nombre: { type: 'string', example: 'Reparación de PC' },
          },
          required: ['id', 'nombre'],
        },
        Especialidad: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            nombre: { type: 'string', example: 'Hardware' },
            categoria_id: { type: 'integer', example: 1 },
          },
          required: ['id', 'nombre', 'categoria_id'],
        },
        Ubicacion: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            direccion: { type: 'string', example: 'Av. Ejemplo 123, Lima, Perú' },
            etiqueta: { type: 'string', example: 'Casa' },
            cliente_id: { type: 'integer', example: 1 },
          },
          required: ['id', 'direccion', 'etiqueta', 'cliente_id'],
        },
        SolicitudServicio: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            cliente_id: { type: 'integer', example: 1 },
            categoria_id: { type: 'integer', example: 2 },
            ubicacion_id: { type: 'integer', example: 1 },
            descripcion: { type: 'string', example: 'Mi laptop no enciende.' },
            prioridad: { type: 'string', example: 'Media' },
            fecha_solicitud: { type: 'string', format: 'date', example: '2026-01-01' },
            turno_hora_solicitud: { type: 'string', enum: ['TEMPRANO', 'TARDE', 'NOCHE'], example: 'TARDE' },
            estado: { type: 'string', enum: ['ANULADO', 'PENDIENTE', 'CANCELADO', 'CONFIRMADO'], example: 'PENDIENTE' },
            creado_en: { type: 'string', format: 'date-time', example: '2026-01-01T10:00:00Z' },
          },
          required: ['id', 'cliente_id', 'categoria_id', 'descripcion', 'prioridad', 'fecha_solicitud', 'turno_hora_solicitud', 'estado', 'creado_en'],
        },
        ImagenSolicitud: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            url_imagen: { type: 'string', format: 'uri', example: 'https://example.com/img.jpg' },
            solicitud_servicio_id: { type: 'integer', example: 1 },
          },
          required: ['id', 'url_imagen', 'solicitud_servicio_id'],
        },
        OfertaTecnico: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            tecnico_id: { type: 'integer', example: 5 },
            solicitud_servicio_id: { type: 'integer', example: 1 },
            descripcion_oferta: { type: 'string', example: 'Puedo atender en 2 horas.' },
            precio_oferta: { type: 'number', format: 'decimal', example: 80.0 },
            creado_en: { type: 'string', format: 'date-time', example: '2026-01-01T10:05:00Z' },
          },
          required: ['id', 'tecnico_id', 'solicitud_servicio_id', 'descripcion_oferta', 'precio_oferta', 'creado_en'],
        },
        Mensaje: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            solicitud_id: { type: 'integer', example: 1 },
            remitente_id: { type: 'integer', example: 1 },
            contenido: { type: 'string', example: 'Hola, ¿cuándo vienes?' },
            created_at: { type: 'string', format: 'date-time', example: '2026-01-01T10:10:00Z' },
          },
          required: ['id', 'solicitud_id', 'remitente_id', 'contenido', 'created_at'],
        },
        Resena: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            solicitud_id: { type: 'integer', example: 1 },
            tecnico_id: { type: 'integer', example: 5 },
            cliente_id: { type: 'integer', example: 1 },
            calificacion: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
            comentario: { type: 'string', example: 'Excelente servicio, muy puntual.' },
            created_at: { type: 'string', format: 'date-time', example: '2026-01-01T12:00:00Z' },
          },
          required: ['id', 'solicitud_id', 'tecnico_id', 'cliente_id', 'calificacion'],
        },
        AuthSuccess: {
          type: 'object',
          properties: {
            token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
            usuario: { $ref: '#/components/schemas/Usuario' },
          },
          required: ['token', 'usuario'],
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string', example: 'Unauthorized' },
            message: { type: 'string', example: 'Token de autenticación inválido.' },
            statusCode: { type: 'integer', example: 401 },
          },
          required: ['error', 'message'],
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  // En desarrollo se leen los .ts; en la imagen Docker solo existe dist/.
  apis: ['./src/modules/**/*.routes.ts', './dist/modules/**/*.routes.js'],
};

export const swaggerSpec = swaggerJsdoc(options);

export function setupSwagger(app: Express): void {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}
