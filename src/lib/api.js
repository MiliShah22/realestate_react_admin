// ── GraphQL client ──────────────────────────────────────
// Plain fetch-based client (no Apollo) — small admin panel, doesn't need
// normalized caching. Handles JWT attach + silent refresh-on-401.

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/graphql';

const TOKENS_KEY = 'estatiq_admin_tokens'; // { accessToken, refreshToken }

export function getTokens() {
  try { return JSON.parse(localStorage.getItem(TOKENS_KEY)) || null; } catch { return null; }
}
export function setTokens(tokens) {
  if (!tokens) { localStorage.removeItem(TOKENS_KEY); return; }
  localStorage.setItem(TOKENS_KEY, JSON.stringify(tokens));
}

export class GraphQLApiError extends Error {
  constructor(message, code, errors) {
    super(message);
    this.code = code;
    this.errors = errors;
  }
}

let refreshPromise = null; // dedupes concurrent 401s into a single refresh call

async function rawRequest(query, variables, accessToken) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
    body: JSON.stringify({ query, variables }),
  });
  return res.json();
}

const REFRESH_MUTATION = `
  mutation RefreshToken($refreshToken: String!) {
    refreshToken(refreshToken: $refreshToken) {
      accessToken
      refreshToken
    }
  }
`;

async function doRefresh() {
  const tokens = getTokens();
  if (!tokens?.refreshToken) throw new GraphQLApiError('No session.', 'UNAUTHENTICATED');

  const json = await rawRequest(REFRESH_MUTATION, { refreshToken: tokens.refreshToken });
  if (json.errors?.length) {
    setTokens(null);
    throw new GraphQLApiError(json.errors[0].message, 'UNAUTHENTICATED');
  }
  const payload = json.data.refreshToken;
  setTokens({ accessToken: payload.accessToken, refreshToken: payload.refreshToken });
  return payload.accessToken;
}

/**
 * Main entry point. Every page/context calls gql(query, variables).
 * On UNAUTHENTICATED, transparently refreshes the access token once and
 * retries — callers never have to think about token expiry.
 */
export async function gql(query, variables = {}) {
  const tokens = getTokens();
  let json = await rawRequest(query, variables, tokens?.accessToken);

  const isAuthError = json.errors?.some(e => e.extensions?.code === 'UNAUTHENTICATED');
  if (isAuthError && tokens?.refreshToken) {
    try {
      refreshPromise = refreshPromise || doRefresh();
      const newAccessToken = await refreshPromise;
      refreshPromise = null;
      json = await rawRequest(query, variables, newAccessToken);
    } catch {
      refreshPromise = null;
      setTokens(null);
      window.location.href = '/login';
      throw new GraphQLApiError('Session expired. Please sign in again.', 'UNAUTHENTICATED');
    }
  }

  if (json.errors?.length) {
    const err = json.errors[0];
    throw new GraphQLApiError(err.message, err.extensions?.code, json.errors);
  }
  return json.data;
}

// ── File upload / secure download (REST; GraphQL only carries the metadata) ──
export const API_ORIGIN = API_URL.replace(/\/graphql\/?$/, '');

async function authFetch(url, init = {}) {
  const send = (token) => fetch(url, { ...init, headers: { ...(init.headers || {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  let res = await send(getTokens()?.accessToken);
  if (res.status === 401 && getTokens()?.refreshToken) {
    try { refreshPromise = refreshPromise || doRefresh(); const t = await refreshPromise; refreshPromise = null; res = await send(t); }
    catch { refreshPromise = null; }
  }
  return res;
}

/** Uploads one file. kind = image | video | document. meta: { label, docType, altText, title, isPublic } */
export async function uploadProjectFile(projectId, kind, file, meta = {}) {
  const headers = { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(file.name) };
  if (meta.label) headers['X-Label'] = encodeURIComponent(meta.label);
  if (meta.docType) headers['X-Doc-Type'] = meta.docType;
  if (meta.altText) headers['X-Alt-Text'] = encodeURIComponent(meta.altText);
  if (meta.title) headers['X-Title'] = encodeURIComponent(meta.title);
  if (meta.isPublic !== undefined) headers['X-Is-Public'] = String(meta.isPublic);
  const res = await authFetch(`${API_ORIGIN}/upload/project/${projectId}/${kind}`, { method: 'POST', headers, body: file });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new GraphQLApiError(json.error?.message || `Upload failed (${res.status})`, json.error?.code);
  return json;
}

/** Fetches a (possibly private) file with the session token and returns a blob. */
export async function fetchFileBlob(url) {
  const res = await authFetch(url);
  if (!res.ok) throw new GraphQLApiError(`Could not load file (${res.status})`, 'NOT_FOUND');
  return res.blob();
}
