import { useState } from 'react';
import { Form } from 'react-bootstrap';
import FormModal, { Field } from './FormModal';
import { EVENT_TYPES } from '../data/constants';
import { SPORTS } from '../data/sports';

const CANASTA_TITLES = { 1: 'Tiro libre (+1)', 2: 'Doble (+2)', 3: 'Triple (+3)' };

// Registra un evento del acta eligiendo a los jugadores en cancha (o del banco, según el evento).
export default function EventModal({
  match, sport = SPORTS.FUTBOL, side, type, value = null, fouls = new Map(), minuteLabel, players, teamName, onSave, onHide, saving = false,
}) {
  const teamId = side === 'home' ? match.homeId : match.awayId;
  const lineupIds = match.lineup?.[side] ?? [];
  const byNumber = (a, b) => (a.number ?? 0) - (b.number ?? 0);
  const onField = players.filter((p) => lineupIds.includes(p.id)).sort(byNumber);
  const bench = players.filter((p) => p.teamId === teamId && !lineupIds.includes(p.id)).sort(byNumber);

  const [playerId, setPlayerId] = useState('');
  const [assistId, setAssistId] = useState('');
  const [relatedId, setRelatedId] = useState('');
  const [errors, setErrors] = useState({});

  const isSub = type === 'sustitucion';
  const scores = type === 'gol' || type === 'canasta';
  const foulsOf = (p) => fouls.get(p.id) ?? 0;
  const label = (p) => `#${p.number ?? '–'} ${p.name}${sport.countdown && foulsOf(p) > 0 ? ` · ${foulsOf(p)} falta${foulsOf(p) === 1 ? '' : 's'}` : ''}`;
  // La técnica se puede cobrar también a un jugador del banco.
  const candidates = type === 'tecnica' ? [...onField, ...bench] : onField;

  const handleSubmit = (e) => {
    if (saving) { e.preventDefault(); return; }
    e.preventDefault();
    const found = {};
    if (!playerId) found.playerId = isSub ? 'Elige quién sale.' : 'Elige al jugador.';
    if (isSub && !relatedId) found.relatedId = 'Elige quién entra.';
    if (scores && assistId && assistId === playerId) found.assistId = 'El asistente debe ser otro jugador.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    onSave({
      type,
      side,
      value: type === 'canasta' ? value : null,
      playerId: Number(playerId),
      assistId: scores && assistId ? Number(assistId) : null,
      relatedId: isSub ? Number(relatedId) : null,
    });
  };

  const title = type === 'canasta' ? CANASTA_TITLES[value] : isSub && sport.countdown ? 'Cambio' : EVENT_TYPES[type].label;
  const playerLabel = isSub ? 'Jugador que sale' : type === 'gol' ? 'Autor del gol' : type === 'canasta' ? 'Anotador' : 'Jugador';
  const selected = candidates.find((p) => String(p.id) === playerId);
  const warnLimit = sport.countdown && (type === 'falta' || type === 'tecnica') && selected && foulsOf(selected) + 1 >= sport.foulLimit;

  return (
    <FormModal title={`${title}: ${teamName(teamId)}`} onHide={onHide} onSubmit={handleSubmit} submitLabel={saving ? 'Guardando…' : 'Registrar'} submitDisabled={saving}>
      <Field id="evento-jugador" label={playerLabel} error={errors.playerId}>
        <Form.Select value={playerId} onChange={(e) => setPlayerId(e.target.value)} isInvalid={Boolean(errors.playerId)} autoFocus>
          <option value="">Selecciona un jugador</option>
          {candidates.map((p) => (
            <option key={p.id} value={p.id}>{label(p)}{type === 'tecnica' && !lineupIds.includes(p.id) ? ' (banco)' : ''}</option>
          ))}
        </Form.Select>
      </Field>
      {warnLimit && (
        <div className="alert alert-warning py-2 small mb-0">
          Con esta falta {selected.name} llega a {sport.foulLimit} y queda fuera del partido.
        </div>
      )}

      {scores && (
        <Field id="evento-asistente" label="Asistencia (opcional)" error={errors.assistId}>
          <Form.Select value={assistId} onChange={(e) => setAssistId(e.target.value)} isInvalid={Boolean(errors.assistId)}>
            <option value="">Sin asistencia</option>
            {onField.filter((p) => String(p.id) !== playerId).map((p) => (
              <option key={p.id} value={p.id}>{label(p)}</option>
            ))}
          </Form.Select>
        </Field>
      )}

      {isSub && (
        <Field id="evento-entra" label="Jugador que entra" error={errors.relatedId} hint={bench.length === 0 ? 'No quedan jugadores en el banco.' : undefined}>
          <Form.Select value={relatedId} onChange={(e) => setRelatedId(e.target.value)} isInvalid={Boolean(errors.relatedId)} disabled={bench.length === 0}>
            <option value="">Selecciona un jugador</option>
            {bench.map((p) => (
              <option key={p.id} value={p.id}>{label(p)}</option>
            ))}
          </Form.Select>
        </Field>
      )}

      <p className="text-muted small mb-0">Momento del registro: {minuteLabel ?? `minuto ${match.minute}'`}.</p>
    </FormModal>
  );
}
