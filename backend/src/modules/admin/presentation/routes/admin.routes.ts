import { Router } from 'express';
import {
  getTechnicians,
  getTechnicianDetail,
  verifyTechnician,
  verifyCertificate,
  getBranches,
  createJypBranch,
  approveBranch,
  getCancellationAudit,
  getDashboardMetrics,
  getCategories,
  createCategory,
  updateCategory,
  getEspecialidades,
  createEspecialidad,
  updateEspecialidad,
  getBiTechnicians,
  getBiServices,
  getBiDemandByDistrict,
  getBiCulqiSales,
  getIncidents,
  resolveIncident,
} from '../controllers/admin.controller';
import { requireAuth, requireRole } from '@shared/presentation/middlewares/auth.middleware';

const router = Router();

// Todos los endpoints de este router requieren autenticación y rol de 'admin'
router.use(requireAuth, requireRole('admin'));

// Técnicos & Certificados
router.get('/technicians', getTechnicians);
router.get('/technicians/:id', getTechnicianDetail);
router.put('/technicians/:id/verify', verifyTechnician);
router.put('/certificates/:id/verify', verifyCertificate);

// Sucursales
router.get('/branches', getBranches);
router.post('/branches', createJypBranch); // Creación directa de sede J&P
router.put('/branches/:id/approve', approveBranch); // Aprobación de tienda externa

// Auditoría & Métricas
router.get('/cancellation-audit', getCancellationAudit);
router.get('/dashboard-metrics', getDashboardMetrics);

// Gestión de Catálogo Maestro de Categorías y Especialidades
router.get('/categories', getCategories);
router.post('/categories', createCategory);
router.put('/categories/:id', updateCategory);
router.get('/especialidades', getEspecialidades);
router.post('/especialidades', createEspecialidad);
router.put('/especialidades/:id', updateEspecialidad);

// Business Intelligence (vistas SQL del esquema)
router.get('/bi/technicians', getBiTechnicians);
router.get('/bi/services', getBiServices);
router.get('/bi/demand-by-district', getBiDemandByDistrict);
router.get('/bi/culqi-sales', getBiCulqiSales);

// Arbitraje de incidencias reportadas
router.get('/incidents', getIncidents);
router.put('/incidents/:id/resolve', resolveIncident);

export default router;
