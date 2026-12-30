import { CONNECT_PATH } from "../server/connect";
/** @import { ServerPackJSON } from "./game" */

const LOGIN_STORAGE_KEY = "ra-login";

// The RA back-end adds this placeholder achievement to warn players about
// unrecognized emulators. We'll automatically remove this placeholder.
const CLIENT_WARNING_ACHIEVEMENT_ID = 101_000_001;

/** @typedef {{ user: string, token: string }} Login */

export class ConnectError extends Error {
  status;

  /**
   * @param {string} message
   * @param {number} status
   */
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/** @param {Record<string, string | number>} params */
async function connectRequest(params) {
  const response = await fetch(CONNECT_PATH, {
    method: "POST",
    body: new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)])),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.Success) {
    throw new ConnectError(data?.Error ?? `HTTP error ${response.status}`, response.status);
  }
  return data;
}

/** @returns {Login | null} */
export function getSavedLogin() {
  return JSON.parse(localStorage.getItem(LOGIN_STORAGE_KEY) ?? "null");
}

export function clearSavedLogin() {
  localStorage.removeItem(LOGIN_STORAGE_KEY);
}

/**
 * @param {string} username
 * @param {string} password
 */
export async function logIn(username, password) {
  const data = await connectRequest({ r: "login2", u: username, p: password });
  /** @type {Login} */
  const login = { user: data.User, token: data.Token };
  localStorage.setItem(LOGIN_STORAGE_KEY, JSON.stringify(login));
}

/**
 * @param {Login} login
 * @param {number} gameId
 * @returns {Promise<ServerPackJSON>}
 */
export async function fetchServerPack(login, gameId) {
  const [game, notes] = await Promise.all([
    // v === 2 means "include unpublished leaderboards"
    connectRequest({ r: "achievementsets", u: login.user, t: login.token, g: gameId, v: 2 }),
    connectRequest({ r: "codenotes2", g: gameId }),
  ]);

  for (const set of game.Sets ?? []) {
    set.Achievements = set.Achievements.filter(
      (/** @type {{ ID: number }} */ achievement) =>
        achievement.ID !== CLIENT_WARNING_ACHIEVEMENT_ID,
    );
  }

  return { game, notes: notes.CodeNotes };
}
