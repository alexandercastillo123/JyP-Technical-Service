import { Request, Response } from 'express';
import { asyncHandler } from '@shared/presentation/middlewares/async.handler';
import { AuthenticatedRequest } from '@shared/presentation/middlewares/auth.middleware';
import { AdminRepository } from '../../infrastructure/repositories/admin.repository';
import { IncidentRepository } from '@modules/incidents/infrastructure/repositories/incident.repository';
import { EmailService } from '@shared/infrastructure/email.service';
import { RowDataPacket } from 'mysql2';
import { pool } from '@shared/infrastructure/database';

const adminRepository = new AdminRepository();
const incidentRepository = new IncidentRepository();

export const getTechnicians = asyncHandler(async (req: Request, res: Response) => {
  const status = req.query.status as 'PENDIENTE' | 'APROBADO' | 'RECHAZADO' | undefined;
  const technicians = await adminRepository.getTechnicians(status);
  res.json({ technicians });
});

export const getTechnicianDetail = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const technician = await adminRepository.getTechnicianDetail(id);
  if (!technician) {
    res.status(404).json({ error: 'NotFound', message: 'Técnico no encontrado.' });
    return;
  }
  res.json(technician);
});

export const verifyTechnician = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const { decision, motivo } = req.body as { decision: 'APROBADO' | 'RECHAZADO'; motivo?: string };
  const adminId = req.user!.id;

  if (!decision || !['APROBADO', 'RECHAZADO'].includes(decision)) {
    res.status(400).json({ error: 'ValidationError', message: 'Decisión debe ser APROBADO o RECHAZADO.' });
    return;
  }

  const success = await adminRepository.verifyTechnician(id, adminId, decision, motivo);
  if (!success) {
    res.status(404).json({ error: 'NotFound', message: 'Técnico no encontrado.' });
    return;
  }

  // Notificación por correo al técnico (TES-6)
  const [uRows] = await pool.query<RowDataPacket[]>(
    `SELECT u.correo, u.nombre_completo FROM Tecnico t JOIN Usuario u ON t.Usuario_id = u.id WHERE t.id = ?`,
    [id]
  );
  if (uRows.length > 0) {
    await EmailService.sendApprovalNotification(uRows[0].correo, uRows[0].nombre_completo, decision === 'APROBADO', motivo);
  }

  res.json({
    message: `Técnico ${decision === 'APROBADO' ? 'aprobado' : 'rechazado'} con éxito.`,
    decision,
    technicianId: id,
  });
});

export const verifyCertificate = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const { decision, motivo } = req.body as { decision: 'APROBADO' | 'RECHAZADO'; motivo?: string };
  const adminId = req.user!.id;

  if (!decision || !['APROBADO', 'RECHAZADO'].includes(decision)) {
    res.status(400).json({ error: 'ValidationError', message: 'Decisión debe ser APROBADO o RECHAZADO.' });
    return;
  }

  const success = await adminRepository.verifyCertificate(id, adminId, decision, motivo);
  if (!success) {
    res.status(404).json({ error: 'NotFound', message: 'Certificado no encontrado.' });
    return;
  }

  res.json({
    message: `Certificado ${decision === 'APROBADO' ? 'aprobado' : 'rechazado'} con éxito.`,
    decision,
    certificateId: id,
  });
});

export const getBranches = asyncHandler(async (req: Request, res: Response) => {
  const status = req.query.status as 'PENDIENTE' | 'APROBADO' | 'RECHAZADO' | undefined;
  const branches = await adminRepository.getBranches(status);
  res.json({ branches });
});

export const createJypBranch = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const adminId = req.user!.id;
  const branch = await adminRepository.createJypBranch(req.body, adminId);
  res.status(201).json({
    message: 'Sucursal J&P creada exitosamente sin necesidad de validación externa.',
    branch,
  });
});

export const approveBranch = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const { decision, motivo } = req.body as { decision: 'APROBADO' | 'RECHAZADO'; motivo?: string };
  const adminId = req.user!.id;

  if (!decision || !['APROBADO', 'RECHAZADO'].includes(decision)) {
    res.status(400).json({ error: 'ValidationError', message: 'Decisión debe ser APROBADO o RECHAZADO.' });
    return;
  }

  const success = await adminRepository.approveBranch(id, adminId, decision, motivo);
  if (!success) {
    res.status(404).json({ error: 'NotFound', message: 'Sucursal no encontrada.' });
    return;
  }

  // Notificación por correo al gestor de la sucursal
  const [uRows] = await pool.query<RowDataPacket[]>(
    `SELECT u.correo, u.nombre_completo, s.nombre AS sucursal
     FROM Sucursal s LEFT JOIN Usuario u ON s.Usuario_id = u.id
     WHERE s.id = ?`,
    [id]
  );
  if (uRows.length > 0 && uRows[0].correo) {
    await EmailService.sendApprovalNotification(uRows[0].correo, uRows[0].sucursal || uRows[0].nombre_completo, decision === 'APROBADO', motivo);
  }

  res.json({
    message: `Sucursal externa ${decision === 'APROBADO' ? 'aprobada' : 'rechazada'} con éxito.`,
    decision,
    branchId: id,
  });
});

export const getCancellationAudit = asyncHandler(async (_req: Request, res: Response) => {
  const audit = await adminRepository.getCancellationAudit();
  res.json({ audit });
});

export const getDashboardMetrics = asyncHandler(async (_req: Request, res: Response) => {
  const metrics = await adminRepository.getDashboardMetrics();
  res.json(metrics);
});

export const getCategories = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await adminRepository.getCategories();
  res.json({ categories });
});

export const createCategory = asyncHandler(async (req: Request, res: Response) => {
  const created = await adminRepository.createCategory(req.body);
  res.status(201).json({ message: 'Categoría creada con éxito.', category: created });
});

export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const success = await adminRepository.updateCategory(id, req.body);
  if (!success) {
    res.status(404).json({ error: 'NotFound', message: 'Categoría no encontrada.' });
    return;
  }
  res.json({ message: 'Categoría actualizada con éxito.' });
});

// ---------------------------------------------------------------------------
// Business Intelligence (vistas SQL)
// ---------------------------------------------------------------------------

export const getBiTechnicians = asyncHandler(async (_req: Request, res: Response) => {
  const data = await adminRepository.getBiTechnicians();
  res.json({ tecnicos: data });
});

export const getBiServices = asyncHandler(async (_req: Request, res: Response) => {
  const data = await adminRepository.getBiServices();
  res.json({ servicios: data });
});

export const getBiDemandByDistrict = asyncHandler(async (_req: Request, res: Response) => {
  const data = await adminRepository.getBiDemandByDistrict();
  res.json({ demanda: data });
});

export const getBiCulqiSales = asyncHandler(async (_req: Request, res: Response) => {
  const data = await adminRepository.getBiCulqiSales();
  res.json(data);
});

// ---------------------------------------------------------------------------
// Catálogo maestro de especialidades
// ---------------------------------------------------------------------------

export const getEspecialidades = asyncHandler(async (req: Request, res: Response) => {
  const categoriaId = req.query.categoria_id ? Number(req.query.categoria_id) : undefined;
  const especialidades = await adminRepository.getEspecialidades(categoriaId);
  res.json({ especialidades });
});

export const createEspecialidad = asyncHandler(async (req: Request, res: Response) => {
  const created = await adminRepository.createEspecialidad(req.body);
  res.status(201).json({ message: 'Especialidad creada con éxito.', especialidad: created });
});

export const updateEspecialidad = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const success = await adminRepository.updateEspecialidad(id, req.body);
  if (!success) {
    res.status(404).json({ error: 'NotFound', message: 'Especialidad no encontrada.' });
    return;
  }
  res.json({ message: 'Especialidad actualizada con éxito.' });
});

// ---------------------------------------------------------------------------
// Arbitraje de incidencias
// ---------------------------------------------------------------------------

export const getIncidents = asyncHandler(async (req: Request, res: Response) => {
  const estado = req.query.estado as any;
  const incidencias = await incidentRepository.getBandejaAdmin(estado);
  res.json({ incidencias });
});

export const resolveIncident = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const id = Number(req.params.id);
  const { estado, resolucion, sancion_puntos } = req.body as {
    estado: 'RESUELTO' | 'SANCIONADO' | 'DESESTIMADO';
    resolucion: string;
    sancion_puntos?: number;
  };

  if (!['RESUELTO', 'SANCIONADO', 'DESESTIMADO'].includes(estado)) {
    res.status(400).json({ error: 'ValidationError', message: 'Estado debe ser RESUELTO, SANCIONADO o DESESTIMADO.' });
    return;
  }

  const incidencia = await incidentRepository.resolver(id, req.user!.id, estado, resolucion, sancion_puntos);
  res.json({ message: `Incidencia ${estado.toLowerCase()} con éxito.`, incidencia });
});
