import { apiFetch } from './client.js';
import { API_BASE_URL } from './config.js';

const ROOTS = {
  poster: '/api/admin/games/movie-posters',
  year: '/api/admin/games/movie-years',
};

function root(kind) {
  if (!Object.hasOwn(ROOTS, kind)) throw new Error('Jeu inconnu.');
  return ROOTS[kind];
}

async function request(path, { body, ...options } = {}) {
  const isFile = body instanceof FormData;
  const response = await apiFetch(path, {
    ...options,
    headers: { Accept: 'application/json', ...(!isFile && body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    ...(body !== undefined ? { body: isFile ? body : JSON.stringify(body) } : {}),
  });
  if (response.status === 204 && response.ok) return null;
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Réponse du serveur illisible (${response.status}). Recharge la page pour vérifier l’état enregistré.`);
  }
  if (!response.ok) {
    const error = new Error(response.status === 403
      ? 'Accès réservé aux administrateurs autorisés avec une adresse email vérifiée.'
      : data.detail || data.message || data.title || `Erreur serveur (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return data;
}

export async function getGameAdminAccess() {
  const data = await request('/api/users/me/game-admin', { cache: 'no-store' });
  if (typeof data?.canManageGames !== 'boolean' || !Number.isInteger(data.minYear) || !Number.isInteger(data.maxYear)) {
    throw new Error('Droits d’administration illisibles. Vérifie que le backend est à jour.');
  }
  return data;
}

export async function listGameCatalogs(kind) {
  const catalogs = await request(root(kind), { cache: 'no-store' });
  if (!Array.isArray(catalogs) || catalogs.some(catalog => typeof catalog.code !== 'string' || !Array.isArray(catalog.questions))) {
    throw new Error('Liste des catalogues invalide.');
  }
  return catalogs.map(catalog => ({
    ...catalog,
    questions: [...catalog.questions].sort((a, b) => a.position - b.position),
  }));
}

export function updateGameCatalog(kind, code, payload) {
  return request(`${root(kind)}/${encodeURIComponent(code)}`, { method: 'PUT', body: payload });
}

export function createGameCatalog(kind, payload) {
  return request(root(kind), { method: 'POST', body: payload });
}

export function saveGameQuestion(kind, catalogCode, questionCode, payload) {
  const path = `${root(kind)}/${encodeURIComponent(catalogCode)}/questions`;
  return request(questionCode ? `${path}/${encodeURIComponent(questionCode)}` : path, {
    method: questionCode ? 'PUT' : 'POST',
    body: payload,
  });
}

export function deactivateGameQuestion(kind, catalogCode, questionCode) {
  return request(`${root(kind)}/${encodeURIComponent(catalogCode)}/questions/${encodeURIComponent(questionCode)}`, { method: 'DELETE' });
}

export function reorderGameQuestions(kind, catalogCode, codes) {
  return request(`${root(kind)}/${encodeURIComponent(catalogCode)}/questions/reorder`, {
    method: 'PATCH', body: { orderedQuestionCodes: codes },
  });
}

export async function uploadGameImage(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
    throw new Error('Choisis une image JPEG, PNG ou WebP de 5 Mo maximum.');
  }
  const body = new FormData();
  body.append('file', file);
  const data = await request('/api/admin/games/images', { method: 'POST', body });
  if (!/^\/gaming\/poster\/uploads\/[a-f0-9]{32}\.(jpg|png|webp)$/.test(data?.posterUrl)) {
    throw new Error('Le serveur n’a pas confirmé le chemin de l’image.');
  }
  return data.posterUrl;
}

export function gamePosterUrl(path) {
  if (!/^\/gaming\/(poster|posterYear)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(path)) {
    throw new Error('Chemin d’affiche invalide.');
  }
  return `${API_BASE_URL}${path}`;
}
