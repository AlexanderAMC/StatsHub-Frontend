// Modelo base de predicción: goles esperados de cada equipo según su ataque y defensa
// en el torneo (distribución de Poisson). Es una estimación estadística, no una certeza.
const MAX_GOALS = 8;
const SMOOTHING = 2;
const HOME_ADVANTAGE = 1.1;

function poisson(k, lambda) {
  let p = Math.exp(-lambda);
  for (let i = 1; i <= k; i += 1) p *= lambda / i;
  return p;
}

// Básquetbol: puntos esperados (ataque/defensa) y probabilidad de ganar con una distribución normal de la
// diferencia final. No hay empates.
const BASKET_HOME_EDGE = 2.5;
const BASKET_MARGIN_SD = 11;

function normalCdf(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp((-x * x) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - p : p;
}

function predictBasket(homeId, awayId, finishedMatches) {
  const table = new Map();
  const row = (id) => {
    if (!table.has(id)) table.set(id, { pf: 0, pc: 0, games: 0 });
    return table.get(id);
  };
  let total = 0;
  for (const m of finishedMatches) {
    const h = row(m.homeId);
    const a = row(m.awayId);
    h.pf += m.scoreHome; h.pc += m.scoreAway; h.games += 1;
    a.pf += m.scoreAway; a.pc += m.scoreHome; a.games += 1;
    total += m.scoreHome + m.scoreAway;
  }
  const avg = total / (2 * finishedMatches.length) || 70;
  const strength = (id) => {
    const r = table.get(id) ?? { pf: 0, pc: 0, games: 0 };
    return { attack: (r.pf + SMOOTHING * avg) / (r.games + SMOOTHING) / avg, defense: (r.pc + SMOOTHING * avg) / (r.games + SMOOTHING) / avg, games: r.games };
  };
  const h = strength(homeId);
  const a = strength(awayId);
  const expectedHome = avg * h.attack * a.defense + BASKET_HOME_EDGE / 2;
  const expectedAway = avg * a.attack * h.defense - BASKET_HOME_EDGE / 2;
  const home = normalCdf((expectedHome - expectedAway) / BASKET_MARGIN_SD);
  const minGames = Math.min(h.games, a.games);
  return {
    home, draw: 0, away: 1 - home, expectedHome, expectedAway,
    confidence: minGames < 3 ? 'Baja' : minGames < 6 ? 'Media' : 'Alta',
  };
}

export function predictMatch(homeId, awayId, finishedMatches, sport = null) {
  if (finishedMatches.length === 0) return null;
  if (sport?.code === 'BASQUETBOL') return predictBasket(homeId, awayId, finishedMatches);

  const table = new Map();
  const row = (id) => {
    if (!table.has(id)) table.set(id, { gf: 0, gc: 0, games: 0 });
    return table.get(id);
  };
  let totalGoals = 0;
  for (const m of finishedMatches) {
    const h = row(m.homeId);
    const a = row(m.awayId);
    h.gf += m.scoreHome;
    h.gc += m.scoreAway;
    a.gf += m.scoreAway;
    a.gc += m.scoreHome;
    h.games += 1;
    a.games += 1;
    totalGoals += m.scoreHome + m.scoreAway;
  }

  const league = totalGoals / (finishedMatches.length * 2) || 1;
  const strength = (id) => {
    const s = table.get(id) ?? { gf: 0, gc: 0, games: 0 };
    return {
      attack: (s.gf + league * SMOOTHING) / (s.games + SMOOTHING) / league,
      defense: (s.gc + league * SMOOTHING) / (s.games + SMOOTHING) / league,
      games: s.games,
    };
  };

  const h = strength(homeId);
  const a = strength(awayId);
  const lambdaHome = Math.max(0.2, league * h.attack * a.defense * HOME_ADVANTAGE);
  const lambdaAway = Math.max(0.2, (league * a.attack * h.defense) / HOME_ADVANTAGE);

  let home = 0;
  let draw = 0;
  let away = 0;
  for (let i = 0; i <= MAX_GOALS; i += 1) {
    for (let j = 0; j <= MAX_GOALS; j += 1) {
      const p = poisson(i, lambdaHome) * poisson(j, lambdaAway);
      if (i > j) home += p;
      else if (i === j) draw += p;
      else away += p;
    }
  }
  const total = home + draw + away;
  const minGames = Math.min(h.games, a.games);

  return {
    home: home / total,
    draw: draw / total,
    away: away / total,
    expectedHome: lambdaHome,
    expectedAway: lambdaAway,
    confidence: minGames < 3 ? 'Baja' : minGames < 6 ? 'Media' : 'Alta',
  };
}
