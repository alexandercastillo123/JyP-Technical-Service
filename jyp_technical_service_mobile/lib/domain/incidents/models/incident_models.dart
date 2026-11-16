/// Tipos de incidencia reportables, alineados con el enum del backend.
enum IncidentType {
  noShow('NO_SE_PRESENTO', 'El técnico no se presentó'),
  abusivePrice('PRECIO_ABUSIVO', 'Cobro abusivo o fuera de lo acordado'),
  harassment('ACOSO', 'Acoso o comportamiento inapropiado'),
  equipmentDamage('DANOS_EQUIPO', 'Daños a mi equipo'),
  inappropriateLanguage('LENGUAJE_INAPROPIADO', 'Lenguaje inapropiado'),
  other('OTRO', 'Otro motivo');

  final String backendCode;
  final String label;

  const IncidentType(this.backendCode, this.label);
}
