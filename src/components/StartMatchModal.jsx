import { useState } from 'react';
import { PlayCircle } from 'lucide-react';
import FormModal from './FormModal';
import { sportOf } from '../data/sports';

// Quiénes parten en cancha.
//   Fútbol: por defecto juegan todos los inscritos; se desmarca a quien no llegó.
//   Básquetbol: quinteto inicial (máximo 5); el resto queda en el banco y entra con "Cambio".
export default function StartMatchModal({ match, players, teamName, onStart, onHide }) {
  const sport = sportOf(match.sport);
  const limit = sport.maxOnCourt ?? null;
  const rosterOf = (teamId) => players.filter((p) => p.teamId === teamId).sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
  const initial = (teamId) => rosterOf(teamId).map((p) => p.id).slice(0, limit ?? undefined);
  const [lineup, setLineup] = useState(() => ({ home: initial(match.homeId), away: initial(match.awayId) }));
  const [error, setError] = useState('');

  const toggle = (side, id) => {
    const current = lineup[side];
    if (current.includes(id)) {
      setLineup((prev) => ({ ...prev, [side]: prev[side].filter((x) => x !== id) }));
      return;
    }
    if (limit && current.length >= limit) {
      setError(`El quinteto inicial es de ${limit} jugadores: desmarca a uno antes de agregar otro.`);
      return;
    }
    setError('');
    setLineup((prev) => ({ ...prev, [side]: [...prev[side], id] }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (lineup.home.length === 0 || lineup.away.length === 0) {
      setError(limit ? 'Cada equipo necesita al menos un jugador en el quinteto inicial.' : 'Cada equipo necesita al menos un jugador convocado.');
      return;
    }
    onStart(match.id, lineup);
  };

  const column = (side, teamId) => (
    <div className="col-12 col-md-6">
      <h3 className="h6 fw-bold text-dark d-flex justify-content-between">
        {teamName(teamId)}
        {limit && <span className={`badge ${lineup[side].length === limit ? 'bg-success' : 'bg-secondary'}`}>{lineup[side].length}/{limit}</span>}
      </h3>
      {rosterOf(teamId).length === 0 && <p className="text-muted small mb-0">El equipo no tiene jugadores registrados.</p>}
      {rosterOf(teamId).map((p) => (
        <div className="form-check" key={p.id}>
          <input
            className="form-check-input"
            type="checkbox"
            id={`conv-${side}-${p.id}`}
            checked={lineup[side].includes(p.id)}
            onChange={() => toggle(side, p.id)}
          />
          <label className="form-check-label" htmlFor={`conv-${side}-${p.id}`}>
            #{p.number ?? '–'} {p.name} <span className="text-muted small">({p.position})</span>
          </label>
        </div>
      ))}
    </div>
  );

  return (
    <FormModal title={`Iniciar partido de ${sport.label.toLowerCase()}`} icon={PlayCircle} size="lg" onHide={onHide} onSubmit={handleSubmit} submitLabel="Iniciar partido">
      <p className="mb-0 text-dark">
        <strong>{teamName(match.homeId)}</strong> vs <strong>{teamName(match.awayId)}</strong>.{' '}
        {limit ? `Marca el quinteto inicial de cada equipo (máximo ${limit}). El resto queda en el banco.` : 'Marca los jugadores convocados.'}
      </p>
      <div className="row g-4">
        {column('home', match.homeId)}
        {column('away', match.awayId)}
      </div>
      <p className="small text-muted mb-0">El reloj parte detenido: ponlo en marcha desde el acta con «Iniciar reloj».</p>
      {error && <div className="alert alert-danger py-2 small mb-0" role="alert">{error}</div>}
    </FormModal>
  );
}
