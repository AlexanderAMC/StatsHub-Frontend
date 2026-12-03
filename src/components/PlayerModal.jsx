import { useState } from 'react';
import { Form } from 'react-bootstrap';
import FormModal, { Field } from './FormModal';
import { SPORTS, DEFAULT_SPORT } from '../data/sports';

// Las posiciones dependen del deporte del equipo (básquetbol por defecto).
export default function PlayerModal({ player, teamPlayers, sport = SPORTS[DEFAULT_SPORT], onSave, onHide }) {
  const isEditing = Boolean(player);
  const POSITIONS = sport.positions;
  const [values, setValues] = useState({
    name: player?.name ?? '',
    number: player?.number ?? '',
    position: POSITIONS.includes(player?.position) ? player.position : POSITIONS[0],
    birthDate: player?.birthDate ?? '',
    rut: player?.rut ?? '',
  });
  const today = new Date().toISOString().slice(0, 10);
  const [errors, setErrors] = useState({});

  const setField = (field) => (e) => setValues((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = {};
    const name = values.name.trim();
    const number = Number(values.number);
    if (!name) found.name = 'Ingresa el nombre del jugador.';
    if (values.number === '' || !Number.isInteger(number) || number < 0 || number > 99) found.number = 'Ingresa un número entre 0 y 99.';
    else if (teamPlayers.some((p) => p.id !== player?.id && p.number === number)) found.number = 'Ese número ya está en el plantel.';
    if (values.birthDate && values.birthDate > today) found.birthDate = 'La fecha no puede ser futura.';
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    // Si al abrir no se conocían RUT o fecha (datos ocultos) y no se escribieron, no se envían y no se borran.
    const hidden = (field) => isEditing && player[field] === undefined && !values[field];
    onSave({
      name, number, position: values.position,
      birthDate: hidden('birthDate') ? undefined : values.birthDate,
      rut: hidden('rut') ? undefined : values.rut.trim(),
    });
  };

  return (
    <FormModal title={isEditing ? 'Editar jugador' : 'Nuevo jugador'} onHide={onHide} onSubmit={handleSubmit} submitLabel={isEditing ? 'Guardar cambios' : 'Guardar jugador'}>
      <Field id="jugador-nombre" label="Nombre completo" error={errors.name}>
        <Form.Control type="text" value={values.name} onChange={setField('name')} isInvalid={Boolean(errors.name)} autoFocus />
      </Field>
      <div className="row g-3">
        <div className="col-6">
          <Field id="jugador-numero" label="Número de camiseta" error={errors.number}>
            <Form.Control type="number" min="0" max="99" value={values.number} onChange={setField('number')} isInvalid={Boolean(errors.number)} />
          </Field>
        </div>
        <div className="col-6">
          <Field id="jugador-posicion" label={`Posición (${sport.label.toLowerCase()})`}>
            <Form.Select value={values.position} onChange={setField('position')}>
              {POSITIONS.map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </Form.Select>
          </Field>
        </div>
        <div className="col-6">
          {/* RF-16: con la fecha de nacimiento el servidor valida la edad según la categoría del torneo. */}
          <Field id="jugador-nacimiento" label="Fecha de nacimiento" error={errors.birthDate}>
            <Form.Control type="date" max={today} value={values.birthDate} onChange={setField('birthDate')} isInvalid={Boolean(errors.birthDate)} />
          </Field>
        </div>
        <div className="col-6">
          <Field id="jugador-rut" label="RUT (opcional)">
            <Form.Control type="text" placeholder="12345678-9" value={values.rut} onChange={setField('rut')} />
          </Field>
        </div>
      </div>
    </FormModal>
  );
}
