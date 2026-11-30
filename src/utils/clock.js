import { sportOf, periodLabel } from '../data/sports';

// Reloj del acta: el servidor guarda los segundos acumulados del periodo y el instante en que se puso
// en marcha. Aquí solo se dibuja; clockOffset corrige la diferencia entre la hora del equipo y la del servidor.

export function periodLength(sport, period) {
  if (!sport.countdown) return sport.maxMinute * 60;
  return period <= sport.regularPeriods ? sport.periodSeconds : sport.overtimeSeconds;
}

export function elapsedSeconds(match, now = Date.now()) {
  const sport = sportOf(match.sport);
  const base = Number(match.clockSeconds) || 0;
  const running = match.clockStartedAt
    ? Math.max(0, Math.floor((now + (match.clockOffset ?? 0) - new Date(match.clockStartedAt).getTime()) / 1000))
    : 0;
  return Math.min(base + running, periodLength(sport, match.period ?? 1));
}

const mmss = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;

// Lo que muestra el reloj: básquetbol en cuenta regresiva del cuarto; fútbol hacia arriba.
export function clockDisplay(match, now = Date.now()) {
  const sport = sportOf(match.sport);
  const elapsed = elapsedSeconds(match, now);
  const length = periodLength(sport, match.period ?? 1);
  return {
    running: Boolean(match.clockStartedAt) && (!sport.countdown || elapsed < length),
    finishedPeriod: sport.countdown && elapsed >= length,
    time: sport.countdown ? mmss(length - elapsed) : mmss(elapsed),
    minute: sport.countdown ? Math.floor(elapsed / 60) : Math.min(sport.maxMinute, Math.ceil(elapsed / 60)),
    period: periodLabel(sport, match.period ?? 1),
  };
}

// Texto corto para listas y tarjetas ("2.º cuarto · 07:31" o "34'").
export function liveLabel(match, now = Date.now()) {
  const c = clockDisplay(match, now);
  return sportOf(match.sport).countdown ? `${c.period} · ${c.time}` : `${c.minute}'`;
}

// Momento de un evento del historial ("C2 4'" o "34'").
export function eventMoment(event, sport) {
  if (!sport.countdown) return `${event.minute}'`;
  return `${periodLabel(sport, event.period ?? 1, { short: true })} · ${event.minute}'`;
}
