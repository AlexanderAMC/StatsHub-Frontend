// Reglas y textos de cada deporte (deben coincidir con StatsHub-Backend/src/config/sports.js).
// El básquetbol es el deporte principal: es el valor por defecto de los torneos nuevos.
// Básquetbol según reglamento FIBA: 4 cuartos de 10 minutos, prórrogas de 5, fuera con 5 faltas
// (personales + técnicas), descalificado con 2 técnicas, tabla 2 puntos por ganar y 1 por perder.

export const SPORTS = {
  BASQUETBOL: {
    code: 'BASQUETBOL',
    label: 'Básquetbol',
    positions: ['Base', 'Escolta', 'Alero', 'Ala-pívot', 'Pívot'],
    countdown: true,
    regularPeriods: 4,
    periodSeconds: 10 * 60,
    overtimeSeconds: 5 * 60,
    foulLimit: 5,
    technicalLimit: 2,
    maxOnCourt: 5,
    maxSubstitutions: null,
    allowDraw: false,
    points: { win: 2, draw: 0, loss: 1 },
    words: {
      score: 'Puntos', scoreShort: 'P', scorers: 'Anotadores', scorer: 'Anotador', forAgainst: ['PF', 'PC'],
      forAgainstLong: ['Puntos a favor', 'Puntos en contra'], diff: 'Diferencia de puntos', venue: 'Gimnasio',
      pointsRule: '2 puntos por victoria y 1 por derrota (FIBA). No hay empates.',
    },
  },
  FUTBOL: {
    code: 'FUTBOL',
    label: 'Fútbol',
    positions: ['Portero', 'Defensa', 'Mediocampista', 'Delantero'],
    countdown: false,
    maxMinute: 130,
    maxSubstitutions: 5,
    allowDraw: true,
    points: { win: 3, draw: 1, loss: 0 },
    words: {
      score: 'Goles', scoreShort: 'G', scorers: 'Goleadores', scorer: 'Goleador', forAgainst: ['GF', 'GC'],
      forAgainstLong: ['Goles a favor', 'Goles en contra'], diff: 'Diferencia de gol', venue: 'Cancha',
      pointsRule: '3 puntos por victoria y 1 por empate.',
    },
  },
};

export const DEFAULT_SPORT = 'BASQUETBOL';
// Orden en que se ofrecen (prioridad al básquetbol).
export const SPORT_OPTIONS = [SPORTS.BASQUETBOL, SPORTS.FUTBOL];

export const sportOf = (code) => SPORTS[code] ?? SPORTS.FUTBOL;

// Deporte de un equipo según sus torneos: si juega algún torneo de básquetbol, se trata como básquetbol.
export function teamSport(team, tournaments) {
  const ids = team?.tournamentIds?.length ? team.tournamentIds : [team?.tournamentId].filter(Boolean);
  const codes = tournaments.filter((t) => ids.includes(t.id)).map((t) => t.sport);
  if (codes.includes('BASQUETBOL')) return SPORTS.BASQUETBOL;
  if (codes.includes('FUTBOL')) return SPORTS.FUTBOL;
  return SPORTS[DEFAULT_SPORT];
}

export function periodLabel(sport, period, { short = false } = {}) {
  if (!sport.countdown) return '';
  if (period <= sport.regularPeriods) return short ? `C${period}` : `${period}.º cuarto`;
  const n = period - sport.regularPeriods;
  return short ? `PR${n}` : `Prórroga${n > 1 ? ` ${n}` : ''}`;
}
