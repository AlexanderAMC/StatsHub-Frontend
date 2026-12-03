import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Pause, Play, PlayCircle, SkipForward, Undo2 } from 'lucide-react';
import EmptyState from '../components/EmptyState';
import EventModal from '../components/EventModal';
import ActaValidationPanel from '../components/ActaValidationPanel';
import StartMatchModal from '../components/StartMatchModal';
import { EVENT_TYPES, MATCH_STATUS } from '../data/constants';
import { ROLES } from '../data/users';
import { periodLabel, sportOf } from '../data/sports';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { useNow } from '../hooks/useNow';
import { clockDisplay, eventMoment } from '../utils/clock';
import { byDateTime, formatDateShort } from '../utils/dates';
import { formatEvent } from '../utils/events';

const BUTTONS = {
  BASQUETBOL: [
    { type: 'canasta', value: 1, label: '+1 Tiro libre', cls: 'btn-success' },
    { type: 'canasta', value: 2, label: '+2 Doble', cls: 'btn-success' },
    { type: 'canasta', value: 3, label: '+3 Triple', cls: 'btn-success' },
    { type: 'falta', label: 'Falta personal', cls: 'btn-warning text-dark' },
    { type: 'tecnica', label: 'Falta técnica', cls: 'btn-danger' },
    { type: 'tiempo_muerto', label: 'Tiempo muerto', cls: 'btn-info text-dark' },
    { type: 'sustitucion', label: 'Cambio', cls: 'btn-primary' },
  ],
  FUTBOL: [
    { type: 'gol', label: '+ Registrar gol', cls: 'btn-success' },
    { type: 'amarilla', label: '+ Tarjeta amarilla', cls: 'btn-warning text-dark' },
    { type: 'roja', label: '+ Tarjeta roja', cls: 'btn-danger' },
    { type: 'sustitucion', label: '+ Sustitución', cls: 'btn-primary' },
    { type: 'lesion', label: '+ Lesión', cls: 'btn-secondary' },
  ],
};

// Quién está en cancha según la alineación y los eventos, en orden real (misma regla que valida el backend).
//   Fútbol: un jugador que salió no vuelve a entrar ("used"); la roja expulsa.
//   Básquetbol: cambios ilimitados con reingreso; 5 faltas o 2 técnicas dejan al jugador fuera.
function courtState(match, matchEvents, sport) {
  const lineup = { home: [...(match.lineup?.home ?? [])], away: [...(match.lineup?.away ?? [])] };
  const used = new Set([...lineup.home, ...lineup.away]);
  const out = new Set();
  const fouls = new Map();
  const remove = (side, id) => {
    const index = side.indexOf(id);
    if (index >= 0) side.splice(index, 1);
  };
  [...matchEvents].sort((a, b) => a.id - b.id).forEach((e) => {
    const side = lineup[e.side];
    if (!side) return;
    if (e.type === 'sustitucion') {
      remove(side, e.playerId);
      if (e.relatedId) {
        side.push(e.relatedId);
        used.add(e.relatedId);
      }
    } else if (e.type === 'roja') {
      remove(side, e.playerId);
      out.add(e.playerId);
    } else if (e.type === 'falta' || e.type === 'tecnica') {
      fouls.set(e.playerId, (fouls.get(e.playerId) ?? 0) + 1);
      if (e.outcome) {
        remove(side, e.playerId);
        out.add(e.playerId);
      }
    }
  });
  const canEnter = (playerId) => !out.has(playerId) && (sport.maxSubstitutions === null || !used.has(playerId));
  return { ...lineup, out, fouls, canEnter };
}

function TeamControls({ name, side, sport, teamFouls, onEvent, disabled }) {
  return (
    <div className="p-3 border rounded-3 bg-white text-center h-100">
      <h3 className="h6 fw-bold text-dark mb-1">Controles: {name}</h3>
      {sport.countdown && (
        <p className={`small mb-3 ${teamFouls >= 5 ? 'text-danger fw-semibold' : 'text-muted'}`}>
          Faltas del equipo en el cuarto: {teamFouls}{teamFouls >= 5 ? ' (bonus: tiros libres)' : ''}
        </p>
      )}
      {/* Básquetbol: las tres canastas en una fila y el resto debajo. */}
      <div className="d-grid gap-2" style={sport.countdown ? { gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' } : undefined}>
        {BUTTONS[sport.code].map((b) => (
          <button
            key={`${b.type}-${b.value ?? ''}`}
            type="button"
            onClick={() => onEvent(b, side)}
            disabled={disabled}
            className={`btn fw-bold sh-acta-btn ${b.cls}`}
            style={sport.countdown && b.type !== 'canasta' ? { gridColumn: b.type === 'sustitucion' ? 'span 3' : 'auto' } : undefined}
          >
            {b.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Actas() {
  const {
    matches, events, players, teamName, playerName, addEvent, undoLastEvent, finishMatch, startMatch, toggleClock, nextPeriod,
  } = useData();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [draft, setDraft] = useState(null); // { type, side, value }
  const [starting, setStarting] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false); // muestra "Guardado" un momento tras cada registro

  useEffect(() => {
    if (!saved) return undefined;
    const timer = setTimeout(() => setSaved(false), 2000);
    return () => clearTimeout(timer);
  }, [saved]);

  // Árbitros y estadígrafos solo ven los partidos que tienen asignados (o sin oficiales asignados):
  // es la misma regla que aplica el servidor, así no intentan abrir un acta que les será rechazada.
  const isOfficial = [ROLES.REFEREE, ROLES.STATS].includes(user?.role);
  const canOperate = (m) => !isOfficial || (!m.refereeId && !m.statsKeeperId) || [m.refereeId, m.statsKeeperId].includes(user?.id);
  const liveMatches = matches.filter((m) => m.status === MATCH_STATUS.LIVE && canOperate(m));
  const toStart = matches.filter((m) => m.status === MATCH_STATUS.SCHEDULED && canOperate(m)).sort(byDateTime).slice(0, 6);
  const requestedId = Number(searchParams.get('partido'));
  const match = liveMatches.find((m) => m.id === requestedId) ?? liveMatches[0];
  const now = useNow(Boolean(match?.clockStartedAt)); // redibuja el reloj cada segundo mientras corre

  const handleStart = async (matchId, lineup) => {
    const result = await startMatch(matchId, lineup);
    if (!result.ok) return window.alert(result.error);
    setStarting(null);
    setSearchParams({ partido: String(matchId) });
  };

  const startPanel = (
    <div className="card border-0 shadow-sm rounded-3 p-3 p-md-4 bg-white">
      <h2 className="h5 fw-bold mb-3" style={{ color: '#1E0A3C' }}>Iniciar un partido programado</h2>
      {toStart.length === 0 ? (
        <p className="text-muted small mb-0">
          {isOfficial ? 'No tienes partidos programados asignados.' : 'No hay partidos programados. Prográmalos desde el calendario.'}
        </p>
      ) : (
        <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
          {toStart.map((m) => (
            <li key={m.id} className="d-flex flex-wrap align-items-center justify-content-between gap-2 border-bottom pb-2">
              <span>
                <span className="fw-semibold text-dark">{teamName(m.homeId)} vs {teamName(m.awayId)}</span>
                <span className="d-block small text-muted">
                  <span className={`badge me-1 ${m.sport === 'BASQUETBOL' ? 'bg-warning text-dark' : 'bg-success'}`}>{sportOf(m.sport).label}</span>
                  {formatDateShort(m.date)}, {m.time}. {m.venue}
                </span>
              </span>
              <button type="button" className="btn btn-sm btn-outline-dark d-flex align-items-center gap-1" onClick={() => setStarting(m)}>
                <PlayCircle size={14} /> Iniciar
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  const startModal = starting && <StartMatchModal match={starting} players={players} teamName={teamName} onStart={handleStart} onHide={() => setStarting(null)} />;

  if (!match) {
    return (
      <div className="d-flex flex-column gap-4">
        <div className="card border-0 shadow-sm rounded-3 bg-white">
          <EmptyState title="No hay partidos en vivo">Inicia uno de los partidos programados para abrir su acta digital.</EmptyState>
        </div>
        {startPanel}
        <ActaValidationPanel />
        {startModal}
      </div>
    );
  }

  const sport = sportOf(match.sport);
  const matchEvents = events.filter((e) => e.matchId === match.id).sort((a, b) => b.id - a.id);
  const court = courtState(match, matchEvents, sport);
  const clock = clockDisplay(match, now);
  const teamFouls = (side) => matchEvents.filter((e) => e.side === side && (e.type === 'falta' || e.type === 'tecnica') && e.period === match.period).length;
  const isLastRegular = sport.countdown && match.period >= sport.regularPeriods;
  const tied = match.scoreHome === match.scoreAway;

  const notifyError = (result) => {
    if (!result.ok) window.alert(result.error);
    return result;
  };
  // Bloquea los controles mientras el servidor responde, para que un toque doble no registre (o deshaga) dos veces.
  const act = async (fn) => {
    setBusy(true);
    setSaved(false);
    const result = notifyError(await fn());
    setBusy(false);
    setSaved(result.ok);
    return result;
  };

  const handleEvent = (button, side) => {
    // El tiempo muerto es del equipo: se registra directo, sin elegir jugador.
    if (button.type === 'tiempo_muerto') {
      act(() => addEvent(match.id, { type: 'tiempo_muerto', side }));
      return;
    }
    setDraft({ type: button.type, side, value: button.value ?? null });
  };

  const handleNextPeriod = () => {
    const label = isLastRegular ? 'la prórroga' : `el ${periodLabel(sport, match.period + 1)}`;
    if (!window.confirm(`¿Terminar el ${periodLabel(sport, match.period)} y pasar a ${label}?`)) return;
    act(() => nextPeriod(match.id));
  };

  const handleFinish = async () => {
    if (!sport.allowDraw && tied) {
      window.alert('En básquetbol no hay empates: juega una prórroga antes de cerrar el acta.');
      return;
    }
    const summary = `${teamName(match.homeId)} ${match.scoreHome} - ${match.scoreAway} ${teamName(match.awayId)}`;
    if (!window.confirm(`¿Cerrar el acta?\n${summary}\nEsta acción es irreversible: el resultado pasará a la tabla de posiciones, se notificará a la liga y el árbitro recibirá el acta para validarla.`)) return;
    setBusy(true);
    const result = await finishMatch(match.id);
    setBusy(false);
    if (!result.ok) return window.alert(result.error);
    navigate('/actas', { replace: true });
  };

  return (
    <div className="d-flex flex-column gap-4">
      <div className="row g-4">
        <div className="col-12 col-lg-8">
          <div className="card border-0 shadow-sm rounded-3 p-3 p-md-4 bg-white">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
              <h2 className="h4 fw-bold m-0" style={{ color: '#1E0A3C' }}>
                Acta digital <span className={`badge align-middle fs-6 ${sport.countdown ? 'bg-warning text-dark' : 'bg-success'}`}>{sport.label}</span>
              </h2>
              {liveMatches.length > 1 && (
                <select className="form-select form-select-sm w-auto" aria-label="Partido en vivo" value={match.id} onChange={(e) => setSearchParams({ partido: e.target.value })}>
                  {liveMatches.map((m) => (
                    <option key={m.id} value={m.id}>{teamName(m.homeId)} vs {teamName(m.awayId)}</option>
                  ))}
                </select>
              )}
            </div>

            <div className="p-3 p-md-4 bg-light rounded-3 border mb-3 text-center">
              <span className={`badge mb-2 ${clock.running ? 'bg-danger' : 'bg-secondary'}`}>
                {clock.running && <span className="live-dot" aria-hidden="true" />}
                {clock.running ? 'EN JUEGO' : 'RELOJ DETENIDO'}{clock.period ? ` · ${clock.period}` : ''}
              </span>
              <div className="sh-matchup sh-matchup-lg my-2">
                <div className="fw-bold text-dark lh-sm">{teamName(match.homeId)}</div>
                <div className="sh-scoreboard fw-bold px-3 px-md-4 py-1 rounded-3 text-nowrap">{match.scoreHome} - {match.scoreAway}</div>
                <div className="fw-bold text-dark lh-sm">{teamName(match.awayId)}</div>
              </div>

              {/* Reloj: solo se pone en marcha o se detiene; corre solo. */}
              <div className="d-flex flex-wrap align-items-center justify-content-center gap-3 mt-3">
                <span className={`sh-clock font-display ${clock.finishedPeriod ? 'text-danger' : ''}`} aria-live="off" aria-label="Reloj del partido">
                  {clock.time}
                </span>
                <button
                  type="button"
                  className={`btn fw-bold d-flex align-items-center gap-2 ${clock.running ? 'btn-outline-danger' : 'btn-brand'}`}
                  disabled={busy || (!clock.running && clock.finishedPeriod)}
                  onClick={() => act(() => toggleClock(match.id, clock.running))}
                >
                  {clock.running ? <><Pause size={18} /> Pausar</> : <><Play size={18} /> {match.clockSeconds > 0 ? 'Reanudar' : 'Iniciar reloj'}</>}
                </button>
                {sport.countdown && (
                  <button
                    type="button"
                    className="btn btn-outline-dark fw-semibold d-flex align-items-center gap-2"
                    disabled={busy || clock.running || (isLastRegular && !tied)}
                    title={isLastRegular && !tied ? 'Solo hay prórroga si el partido está empatado' : undefined}
                    onClick={handleNextPeriod}
                  >
                    <SkipForward size={16} /> {isLastRegular ? 'Prórroga' : 'Siguiente cuarto'}
                  </button>
                )}
              </div>
              <p className={`small fw-semibold mt-2 mb-0 sh-acta-status ${busy ? 'text-muted' : 'text-success'}`} role="status" aria-live="polite">
                {busy ? <><span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />Guardando…</> : saved ? '✓ Guardado' : ''}
              </p>
              {sport.countdown && clock.finishedPeriod && (
                <p className="small text-danger fw-semibold mt-2 mb-0">
                  Terminó el {clock.period}. {isLastRegular ? (tied ? 'Empate: corresponde prórroga.' : 'Ya puedes cerrar el acta.') : 'Pasa al siguiente cuarto.'}
                </p>
              )}
            </div>

            <div className="row g-3">
              <div className="col-12 col-sm-6">
                <TeamControls name={teamName(match.homeId)} side="home" sport={sport} teamFouls={teamFouls('home')} onEvent={handleEvent} disabled={busy} />
              </div>
              <div className="col-12 col-sm-6">
                <TeamControls name={teamName(match.awayId)} side="away" sport={sport} teamFouls={teamFouls('away')} onEvent={handleEvent} disabled={busy} />
              </div>
            </div>

            <div className="d-flex flex-wrap justify-content-between gap-2 mt-4 pt-3 border-top">
              <button type="button" className="btn btn-outline-secondary d-flex align-items-center gap-2" onClick={() => act(() => undoLastEvent(match.id))} disabled={busy || matchEvents.length === 0}>
                <Undo2 size={16} /> {busy ? 'Guardando…' : 'Deshacer último evento'}
              </button>
              <button type="button" className="btn fw-bold btn-brand" onClick={handleFinish} disabled={busy}>
                Finalizar partido
              </button>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-4">
          <div className="card border-0 shadow-sm rounded-3 p-3 p-md-4 bg-white h-100">
            <h2 className="h5 fw-bold mb-3" style={{ color: '#1E0A3C' }}>Historial del partido</h2>
            {matchEvents.length === 0 ? (
              <p className="text-muted small mb-0">
                Aún no hay eventos. {sport.countdown ? 'Registra la primera canasta o falta.' : 'Registra el primer gol o tarjeta.'}
              </p>
            ) : (
              <ul className="list-unstyled d-flex flex-column gap-2 overflow-auto mb-0" style={{ maxHeight: '460px' }}>
                {matchEvents.map((e) => (
                  <li key={e.id} className="d-flex align-items-start gap-2 pb-2 border-bottom small text-dark fw-medium">
                    <span className={`badge ${EVENT_TYPES[e.type]?.badge ?? 'bg-secondary'} flex-shrink-0`}>{eventMoment(e, sport)}</span>
                    <span>
                      {formatEvent(e, teamName(e.side === 'home' ? match.homeId : match.awayId), playerName)}
                      {e.automatic && <span className="text-muted fw-normal"> (doble amarilla)</span>}
                      {e.outcome === 'FUERA_POR_FALTAS' && <span className="text-danger fw-semibold"> · fuera por 5 faltas</span>}
                      {e.outcome === 'DESCALIFICADO' && <span className="text-danger fw-semibold"> · descalificado</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {startPanel}
      <ActaValidationPanel />
      {startModal}
      {draft && (
        <EventModal
          match={{ ...match, lineup: court }}
          sport={sport}
          side={draft.side}
          type={draft.type}
          value={draft.value}
          fouls={court.fouls}
          minuteLabel={sport.countdown ? `${clock.period} (quedan ${clock.time})` : `minuto ${clock.minute}'`}
          players={players.filter((p) => court[draft.side].includes(p.id) || court.canEnter(p.id))}
          teamName={teamName}
          saving={busy}
          onSave={async (data) => {
            const result = await act(() => addEvent(match.id, data));
            if (result.ok) setDraft(null);
          }}
          onHide={() => setDraft(null)}
        />
      )}
    </div>
  );
}
