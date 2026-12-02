import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star, Trophy } from 'lucide-react';
import { MATCH_STATUS } from '../data/constants';
import { sportOf } from '../data/sports';
import { useData } from '../hooks/useData';
import { computePlayerStats, computeStandings } from '../utils/stats';

const TOP = 4;

// Torneo que se muestra por defecto: el de básquetbol en curso (deporte principal), luego cualquiera en curso.
function defaultTournament(tournaments) {
  const active = tournaments.filter((t) => t.status === 'En Curso');
  return active.find((t) => t.sport === 'BASQUETBOL') ?? active[0] ?? tournaments[0] ?? null;
}

// Resumen del torneo en Inicio: líderes de la tabla y máximo anotador/goleador, según el deporte.
export default function TournamentSummary() {
  const { tournaments, teams, players, matches, events, playerName, teamName } = useData();
  const active = tournaments.filter((t) => t.status === 'En Curso');
  const [selectedId, setSelectedId] = useState(null);
  const tournament = tournaments.find((t) => t.id === selectedId) ?? defaultTournament(tournaments);
  const sport = sportOf(tournament?.sport);

  const summary = useMemo(() => {
    if (!tournament) return null;
    const tMatches = matches.filter((m) => m.tournamentId === tournament.id);
    const finished = tMatches.filter((m) => m.status === MATCH_STATUS.FINISHED);
    const tTeams = teams.filter((t) => t.tournamentIds.includes(tournament.id));
    const standings = computeStandings(tTeams, finished, sport);
    const key = sport.countdown ? 'puntos' : 'goles';
    const stats = computePlayerStats(players, tMatches, events);
    const best = [...stats.entries()]
      .map(([id, s]) => ({ id, value: s[key], pj: s.pj }))
      .filter((r) => r.value > 0)
      .sort((a, b) => b.value - a.value || a.pj - b.pj)[0] ?? null;
    const pending = tMatches.filter((m) => m.status !== MATCH_STATUS.FINISHED).map((m) => m.round);
    const round = pending.length ? Math.min(...pending) : Math.max(0, ...finished.map((m) => m.round));
    return { standings: standings.slice(0, TOP), best, round, played: finished.length };
  }, [tournament, matches, teams, players, events, sport]);

  if (!tournament || !summary) {
    return (
      <div className="card border-0 shadow-sm rounded-3 p-4 text-white h-100 sh-grad-brand">
        <h2 className="h5 fw-bold text-warning mb-2">Resumen del torneo</h2>
        <p className="small text-white-50 mb-0">Cuando haya un torneo creado, aquí verás a los líderes y al máximo anotador.</p>
      </div>
    );
  }

  const { standings, best, round, played } = summary;
  const player = best ? players.find((p) => p.id === best.id) : null;

  return (
    <div className="card border-0 shadow-sm rounded-3 p-4 text-white h-100 sh-grad-brand sh-summary">
      <div className="d-flex align-items-start justify-content-between gap-2 mb-1">
        <span className="badge rounded-pill sh-summary-chip">
          {sport.countdown ? '🏀' : '⚽'} {sport.label}{round ? ` · Jornada ${round}` : ''}
        </span>
        <Trophy size={20} className="text-warning flex-shrink-0" aria-hidden="true" />
      </div>
      {active.length > 1 ? (
        <select
          className="form-select form-select-sm sh-summary-select fw-bold mt-2 mb-3"
          aria-label="Torneo del resumen"
          value={tournament.id}
          onChange={(e) => setSelectedId(Number(e.target.value))}
        >
          {active.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      ) : (
        <h2 className="h5 fw-bold mt-2 mb-3 font-display" style={{ letterSpacing: '0.02em' }}>{tournament.name}</h2>
      )}

      {standings.length === 0 ? (
        <p className="small text-white-50">Aún no hay equipos inscritos.</p>
      ) : (
        <ol className="list-unstyled d-flex flex-column gap-2 mb-3">
          {standings.map((row, i) => (
            <li key={row.teamId} className="d-flex align-items-center gap-2 sh-summary-row">
              <span className={`sh-pos ${played > 0 && i < 3 ? `sh-pos-${i + 1}` : 'sh-pos-dark'}`}>{i + 1}</span>
              <Link to={`/equipos/${row.teamId}`} className="text-white text-decoration-none fw-semibold flex-grow-1 lh-sm" style={{ minWidth: 0 }}>{row.team}</Link>
              <span className="small text-white-50 text-nowrap">{row.pg}-{row.pp}{sport.allowDraw ? `-${row.pe}` : ''}</span>
              <span className="fw-bold text-warning text-nowrap" style={{ minWidth: '3.2rem', textAlign: 'right' }}>{row.pts} pts</span>
            </li>
          ))}
        </ol>
      )}

      <div className="sh-summary-star rounded-3 p-3 mb-3">
        <span className="small text-uppercase fw-semibold text-white-50 d-flex align-items-center gap-1" style={{ letterSpacing: '0.08em' }}>
          <Star size={14} className="text-warning" aria-hidden="true" /> Máximo {sport.words.scorer.toLowerCase()}
        </span>
        {player ? (
          <div className="d-flex align-items-baseline justify-content-between gap-2 mt-1">
            <Link to={`/jugadores/${player.id}`} className="text-white text-decoration-none fw-bold text-truncate">
              {playerName(player.id)}
              <span className="d-block small fw-normal text-white-50">{teamName(player.teamId)}</span>
            </Link>
            <span className="font-display fs-3 text-warning text-nowrap">{best.value}<small className="fs-6 text-white-50"> {sport.countdown ? 'pts' : 'goles'}</small></span>
          </div>
        ) : (
          <p className="small text-white-50 mb-0 mt-1">Se mostrará cuando se registren las primeras actas.</p>
        )}
      </div>

      <Link to={`/estadisticas?torneo=${tournament.id}`} className="btn btn-warning fw-bold mt-auto d-flex align-items-center justify-content-center gap-2">
        Ver tabla completa <ArrowRight size={16} aria-hidden="true" />
      </Link>
    </div>
  );
}
