import { describe, expect, it } from 'vitest';
import { SPORTS, teamSport } from '../data/sports';
import { clockDisplay, elapsedSeconds, eventMoment } from './clock';
import { mapEvent, mapMatch, mapTournament } from './mappers';
import { predictMatch } from './predict';
import { computePlayerStats, computeStandings } from './stats';
import { MATCH_STATUS } from '../data/constants';

const teams = [{ id: 1, name: 'Toros' }, { id: 2, name: 'Halcones' }];
const finished = [{ homeId: 1, awayId: 2, scoreHome: 80, scoreAway: 75 }];

describe('multideporte', () => {
  it('tabla de básquetbol: 2 puntos por ganar y 1 por perder', () => {
    const table = computeStandings(teams, finished, SPORTS.BASQUETBOL);
    expect(table[0]).toMatchObject({ teamId: 1, pg: 1, pts: 2, dg: 5 });
    expect(table[1]).toMatchObject({ teamId: 2, pp: 1, pts: 1 });
  });

  it('tabla de fútbol sigue con 3 puntos por victoria y 0 por derrota', () => {
    const table = computeStandings(teams, [{ homeId: 1, awayId: 2, scoreHome: 2, scoreAway: 1 }], SPORTS.FUTBOL);
    expect(table.map((r) => r.pts)).toEqual([3, 0]);
  });

  it('el reloj de básquetbol cuenta hacia atrás y se detiene en 00:00', () => {
    const start = '2026-01-01T12:00:00.000Z';
    const match = { sport: 'BASQUETBOL', period: 2, clockSeconds: 60, clockStartedAt: start, clockOffset: 0 };
    const now = new Date(start).getTime() + 90_000; // 1:30 después
    expect(elapsedSeconds(match, now)).toBe(150);
    expect(clockDisplay(match, now)).toMatchObject({ time: '07:30', running: true, period: '2.º cuarto' });
    const late = new Date(start).getTime() + 60 * 60_000;
    expect(clockDisplay(match, late)).toMatchObject({ time: '00:00', running: false, finishedPeriod: true });
  });

  it('el reloj de fútbol cuenta hacia arriba y no avanza detenido', () => {
    const match = { sport: 'FUTBOL', period: 1, clockSeconds: 34 * 60 + 10, clockStartedAt: null };
    expect(clockDisplay(match)).toMatchObject({ time: '34:10', minute: 35, running: false });
  });

  it('mapea deporte, reloj, cuarto y canastas desde la API', () => {
    expect(mapTournament({ id: 1, nombre: 'Liga', deporte: 'BASQUETBOL' }).sport).toBe('BASQUETBOL');
    const m = mapMatch({ id: 5, deporte: 'BASQUETBOL', periodo: 3, reloj_segundos: 120, reloj_inicio: null, estado: 'EN_CURSO' });
    expect(m).toMatchObject({ sport: 'BASQUETBOL', period: 3, clockSeconds: 120, status: MATCH_STATUS.LIVE });
    const e = mapEvent({ id: 9, partido_id: 5, tipo_evento: 'CANASTA', valor: 3, periodo: 3, minuto: 4, lado: 'LOCAL', jugador_id: 7 });
    expect(e).toMatchObject({ type: 'canasta', value: 3, period: 3 });
    expect(eventMoment(e, SPORTS.BASQUETBOL)).toBe("C3 · 4'");
    const falta = mapEvent({ id: 10, tipo_evento: 'FALTA', descripcion: 'FUERA_POR_FALTAS', lado: 'VISITA' });
    expect(falta.outcome).toBe('FUERA_POR_FALTAS');
  });

  it('estadísticas de jugador de básquetbol: puntos, triples y faltas', () => {
    const players = [{ id: 7 }, { id: 8 }];
    const matches = [{ id: 5, status: MATCH_STATUS.FINISHED, lineup: { home: [7, 8], away: [] } }];
    const events = [
      { matchId: 5, type: 'canasta', value: 3, playerId: 7, assistId: 8 },
      { matchId: 5, type: 'canasta', value: 2, playerId: 7 },
      { matchId: 5, type: 'falta', playerId: 8 },
      { matchId: 5, type: 'tecnica', playerId: 8 },
    ];
    const stats = computePlayerStats(players, matches, events);
    expect(stats.get(7)).toMatchObject({ pj: 1, puntos: 5, triples: 1 });
    expect(stats.get(8)).toMatchObject({ asistencias: 1, faltas: 2, tecnicas: 1 });
  });

  it('la predicción de básquetbol no tiene empate', () => {
    const p = predictMatch(1, 2, finished, SPORTS.BASQUETBOL);
    expect(p.draw).toBe(0);
    expect(p.home + p.away).toBeCloseTo(1);
    expect(p.home).toBeGreaterThan(0.5);
  });

  it('un equipo que juega básquetbol usa las posiciones de básquetbol', () => {
    const tournaments = [{ id: 1, sport: 'FUTBOL' }, { id: 2, sport: 'BASQUETBOL' }];
    expect(teamSport({ tournamentIds: [1, 2] }, tournaments).code).toBe('BASQUETBOL');
    expect(teamSport({ tournamentIds: [1] }, tournaments).positions).toContain('Portero');
  });
});
