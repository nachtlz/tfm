// apiClient.js
const API_BASE = "https://localhost:8000";

async function fetchJSON(path, opts = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  if (!res.ok) {
    const txt = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} ${res.statusText}: ${txt}`);
  }
  return res.json();
}

/**
 * Equipos
 * GET /api/teams -> [{ id, name }]
 */
export async function getTeams() {
  const data = await fetchJSON("/api/teams");
  // Asegura forma { id, name }
  return data.map((t) => ({ id: t.id, name: t.name }));
}

/**
 * Jugadores
 * - Todos: GET /api/players
 * - Por equipo: GET /api/players?teamId=1610612747
 * Devuelve [{ id, label, teamId }]
 */
export async function getPlayers(teamId) {
  const qs = teamId ? `?teamId=${encodeURIComponent(teamId)}` : "";
  const data = await fetchJSON(`/api/players${qs}`);
  return data.map((p) => ({
    id: p.id, // NBA ID
    label: p.fullName ?? p.label, // normaliza a 'label'
    teamId: p.teamId,
  }));
}

/**
 * Clasificación
 * GET /api/standings?season=2024-25
 * -> [{ team, w, l }]
 */
export async function getStandings(season = "2024-25") {
  const data = await fetchJSON(
    `/api/standings?season=${encodeURIComponent(season)}`
  );
  return data.map((r) => ({
    team: r.team,
    w: r.wins ?? r.w,
    l: r.losses ?? r.l,
  }));
}

/**
 * Calendario
 * GET /api/schedule?season=2024-25
 * -> [{ date, home, away }]
 */
export async function getSchedule(season = "2024-25") {
  const data = await fetchJSON(
    `/api/schedule?season=${encodeURIComponent(season)}`
  );
  return data.map((g) => ({
    date: g.date, // ISO yyyy-mm-dd
    home: g.home, // nombre equipo local
    away: g.away, // nombre equipo visitante
  }));
}

/**
 * Sustituto 1: predictDistribution(offIds, defIds) -> number[]
 * POST /api/predict
 * body: { offIds: number[], defIds: number[] }
 * resp: { probs: number[] }  // longitud = 19
 */
export async function predictDistribution(offIds, defIds) {
  const data = await fetchJSON("/api/predict", {
    method: "POST",
    body: { offIds, defIds },
  });
  return data.probs; // [p1,...,p19]
}

/**
 * Sustituto 2: bestLineup(ourTeamId, defIds) -> number[5]
 * POST /api/best-lineup
 * body: { teamId: number, defIds: number[] }
 * resp: { lineup: number[] } // 5 ids NBA
 */
export async function bestLineup(ourTeamId, defIds) {
  const data = await fetchJSON("/api/best-lineup", {
    method: "POST",
    body: { teamId: ourTeamId, defIds },
  });
  return data.lineup;
}

/**
 * Sustituto 3: bestFifth(fourIds, defIds) -> number
 * POST /api/best-fifth
 * body: { fourIds: number[], defIds: number[] }
 * resp: { playerId: number }
 */
export async function bestFifth(fourIds, defIds) {
  const data = await fetchJSON("/api/best-fifth", {
    method: "POST",
    body: { fourIds, defIds },
  });
  return data.playerId;
}

/**
 * Sustituto 4: similarPlayers(playerId) -> number[]
 * GET /api/similar-players?playerId=2544
 * resp: { similar: number[] }  // p.ej. 6 ids NBA
 */
export async function similarPlayers(playerId) {
  const data = await fetchJSON(`/api/similar-players?playerId=${playerId}`);
  return data.similar;
}

export const api = {
  predictDistribution: predictDistribution,
  bestLineup: bestLineup,
  bestFifth: bestFifth,
  similarPlayers: similarPlayers,
};
