export const MATCH_STATUS = {
  SCHEDULED: 'Programado',
  LIVE: 'En Vivo',
  FINISHED: 'Finalizado',
  SUSPENDED: 'Suspendido',
};

export const MATCH_BADGE = {
  Programado: 'bg-secondary',
  'En Vivo': 'bg-danger',
  Finalizado: 'bg-dark',
  Suspendido: 'bg-warning text-dark',
};

export const MAX_MINUTE = 130;

export const TOURNAMENT_STATUSES = ['Planificado', 'Inscripciones', 'En Curso', 'Finalizado', 'Cancelado'];

export const STATUS_BADGE = {
  'En Curso': 'bg-success',
  Inscripciones: 'bg-primary',
  Planificado: 'bg-warning text-dark',
  Finalizado: 'bg-secondary',
  Cancelado: 'bg-danger',
};

export const MAX_SUBSTITUTIONS = 5;

// Posiciones por deporte: ver data/sports.js. Se mantiene la lista de fútbol por compatibilidad.
export const POSITIONS = ['Portero', 'Defensa', 'Mediocampista', 'Delantero'];

export const EVENT_TYPES = {
  gol: { label: 'Gol', badge: 'bg-success' },
  amarilla: { label: 'Tarjeta amarilla', badge: 'bg-warning text-dark' },
  roja: { label: 'Tarjeta roja', badge: 'bg-danger' },
  sustitucion: { label: 'Sustitución', badge: 'bg-primary' },
  lesion: { label: 'Lesión', badge: 'bg-secondary' },
  // Básquetbol
  canasta: { label: 'Canasta', badge: 'bg-success' },
  falta: { label: 'Falta personal', badge: 'bg-warning text-dark' },
  tecnica: { label: 'Falta técnica', badge: 'bg-danger' },
  tiempo_muerto: { label: 'Tiempo muerto', badge: 'bg-info text-dark' },
};
