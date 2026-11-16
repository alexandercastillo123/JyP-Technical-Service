// ============================================================================
// Constantes de presentación (web)
// Única fuente para valores por defecto visuales y ubicaciones de respaldo.
// ============================================================================

/** Imagen local usada cuando una entidad no tiene imagen propia (evita URLs externas). */
export const PLACEHOLDER_IMAGE = '/assets/jp_logo_square.png';

/** Ubicación por defecto (centro de Lima) cuando un formulario no captura GPS. */
export const DEFAULT_LOCATION = {
  latitude: -12.0464,
  longitude: -77.0428,
};

/**
 * Catálogo fijo de franjas horarias de la agenda de servicios.
 * Debe coincidir con FRANJAS_HORARIAS del backend (service.dto.ts).
 */
export const TIME_SLOTS = [
  '09:00 AM - 11:00 AM',
  '11:00 AM - 01:00 PM',
  '02:00 PM - 04:00 PM',
  '04:00 PM - 06:00 PM',
  '06:00 PM - 08:00 PM',
] as const;

/** Antelación máxima de agenda en días (igual que la validación del backend). */
export const MAX_SCHEDULE_DAYS_AHEAD = 30;

/** Formatea una fecha YYYY-MM-DD como "lunes 10 de noviembre" (es-PE). */
export function formatLongDate(isoDate: string): string {
  const d = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' });
}
