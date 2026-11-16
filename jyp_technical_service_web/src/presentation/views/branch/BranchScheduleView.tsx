import React from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  CheckCircle2,
  XCircle,
  Home,
  Building,
} from 'lucide-react';
import { Appointment } from '../../../domain/types';

interface BranchScheduleViewProps {
  appointments: Appointment[];
}

export const BranchScheduleView: React.FC<BranchScheduleViewProps> = ({ appointments }) => {
  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2>Agenda y Citas Técnicas (Sucursal Miraflores)</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '2px' }}>
          Programación de mantenimientos en taller y servicios a domicilio agendados.
        </p>
      </div>

      <div className="cyber-card">
        <div className="cyber-card-header">
          <div className="cyber-card-title">
            <Calendar size={18} color="var(--primary)" />
            <span>Citas Programadas de la Semana</span>
          </div>
          <span className="chip chip-normal">{appointments.length} REGISTRADAS</span>
        </div>

        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>CÓDIGO / FECHA</th>
                <th>HORARIO (SLOT)</th>
                <th>CLIENTE</th>
                <th>TÉCNICO ASIGNADO</th>
                <th>MODALIDAD</th>
                <th>ESTADO</th>
                <th>NOTAS TÉCNICAS</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((apt) => (
                <tr key={apt.id}>
                  <td>
                    <div style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--primary)' }}>
                      {apt.id}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                      {apt.date}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                      <Clock size={13} color="var(--text-muted)" />
                      {apt.timeSlot}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{apt.clientName}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      {apt.address}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                      {apt.technicianName}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}>
                      {apt.locationType === 'home' ? (
                        <>
                          <Home size={13} color="var(--primary)" /> A Domicilio
                        </>
                      ) : (
                        <>
                          <Building size={13} color="var(--info)" /> En Taller
                        </>
                      )}
                    </div>
                  </td>
                  <td>
                    <span className={`chip chip-${apt.status}`}>
                      {apt.status.toUpperCase()}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontSize: '11px', color: 'var(--text-secondary)', maxWidth: '200px' }}>
                      {apt.notes || 'Sin especificaciones adicionales'}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
