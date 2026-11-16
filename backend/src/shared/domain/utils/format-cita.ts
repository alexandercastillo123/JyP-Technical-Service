/**
 * Texto legible de la cita agendada para notificaciones.
 * Ej: "Cita: lunes 10 de noviembre entre 09:00 AM - 11:00 AM."
 * Devuelve cadena vacía si no hay datos de agenda.
 */
export function formatoCita(
  fechaProgramada?: Date | string | null,
  franjaHoraria?: string | null
): string {
  const partes: string[] = [];
  if (fechaProgramada) {
    const f = new Date(fechaProgramada);
    if (!Number.isNaN(f.getTime())) {
      const fechaTexto = f.toLocaleDateString('es-PE', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      });
      partes.push(fechaTexto);
    }
  }
  if (franjaHoraria) partes.push(`entre ${franjaHoraria}`);
  return partes.length > 0 ? ` Cita: ${partes.join(' ')}.` : '';
}
