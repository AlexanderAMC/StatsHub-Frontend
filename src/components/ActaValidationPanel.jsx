import { useState } from 'react';
import { deportivosService as api } from '../services/deportivos.service';
import { useAuth } from '../hooks/useAuth';
import { useData } from '../hooks/useData';
import { MATCH_STATUS } from '../data/constants';
import { formatDateShort } from '../utils/dates';

// RF-31: el árbitro asignado escribe su informe y valida (firma) el acta cerrada.
export default function ActaValidationPanel() {
  const { user } = useAuth();
  const { matches, teamName, refreshMatch } = useData();
  const [drafts, setDrafts] = useState({});
  const [message, setMessage] = useState(null); // { text, ok }
  const [sending, setSending] = useState(null); // id del acta que se está validando

  const pending = matches.filter((m) => m.status === MATCH_STATUS.FINISHED && m.refereeId === user?.id && !m.validatedAt);
  // Tras validar la última acta el panel sigue visible con la confirmación, para que el árbitro sepa que se guardó.
  if (pending.length === 0 && !message?.ok) return null;

  const submit = async (m) => {
    const informe = (drafts[m.id] ?? '').trim();
    if (!informe) return setMessage({ text: 'Escribe el informe antes de validar.', ok: false });
    setSending(m.id);
    try {
      await api.enviarInforme(m.id, informe);
      setMessage({ text: `Acta validada: ${teamName(m.homeId)} ${m.scoreHome} - ${m.scoreAway} ${teamName(m.awayId)}. El organizador fue notificado.`, ok: true });
      await refreshMatch(m.id);
    } catch (e) {
      setMessage({ text: e.message, ok: false });
    } finally {
      setSending(null);
    }
  };

  return (
    <div className="card border-0 shadow-sm rounded-3 p-3 p-md-4 bg-white">
      <h2 className="h5 fw-bold mb-1" style={{ color: '#1E0A3C' }}>Actas por validar</h2>
      <p className="text-muted small">Como árbitro, registra tu informe (incidentes, expulsiones, observaciones) y valida el acta.</p>
      {message && <div className={`alert py-2 small ${message.ok ? 'alert-success' : 'alert-warning'}`} role="status">{message.text}</div>}
      {pending.length === 0 && <p className="small text-muted mb-0">No te quedan actas por validar.</p>}
      {pending.map((m) => (
        <div key={m.id} className="border rounded-3 p-3 mb-2">
          <div className="fw-semibold mb-2">
            {teamName(m.homeId)} {m.scoreHome} - {m.scoreAway} {teamName(m.awayId)}
            <span className="text-muted small fw-normal ms-2">{formatDateShort(m.date)}</span>
          </div>
          <textarea className="form-control form-control-sm mb-2" rows={3} aria-label="Informe arbitral" placeholder="Informe arbitral…" value={drafts[m.id] ?? ''} onChange={(e) => setDrafts({ ...drafts, [m.id]: e.target.value })} />
          <button type="button" className="btn btn-sm btn-brand" onClick={() => submit(m)} disabled={sending !== null}>{sending === m.id ? 'Validando…' : 'Validar acta'}</button>
        </div>
      ))}
    </div>
  );
}
