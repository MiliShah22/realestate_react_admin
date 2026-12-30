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

export async function authFetch(url, init = {}) {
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

/** Uploads a unit image/document. kind = image | document. meta: { label, docType, altText } */
export async function uploadUnitFile(unitId, kind, file, meta = {}) {
  const headers = { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(file.name) };
  if (meta.label) headers['X-Label'] = encodeURIComponent(meta.label);
  if (meta.docType) headers['X-Doc-Type'] = meta.docType;
  if (meta.altText) headers['X-Alt-Text'] = encodeURIComponent(meta.altText);
  const res = await authFetch(`${API_ORIGIN}/upload/unit/${unitId}/${kind}`, { method: 'POST', headers, body: file });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new GraphQLApiError(json.error?.message || `Upload failed (${res.status})`, json.error?.code);
  return json;
}

/** Organization owner: uploads one KYC document (replaces the same type). */
export async function uploadKycFile(docType, file) {
  const headers = { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(file.name) };
  const res = await authFetch(`${API_ORIGIN}/upload/kyc/${docType}`, { method: 'POST', headers, body: file });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new GraphQLApiError(json.error?.message || json.error || `Upload failed (${res.status})`, json.error?.code);
  return json;
}

/** Downloads an authenticated REST file (Excel export/template, private files) via a temporary link. */
export async function downloadAuthFile(pathOrUrl, filename) {
  const url = pathOrUrl.startsWith('http') ? pathOrUrl : `${API_ORIGIN}${pathOrUrl}`;
  const res = await authFetch(url);
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw new GraphQLApiError(j.error?.message || `Download failed (${res.status})`, j.error?.code);
  }
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** Excel import. dryRun=true validates only. Returns the server's row-level report. */
export async function importInventoryFile(projectId, file, dryRun) {
  const res = await authFetch(`${API_ORIGIN}/inventory/import/${projectId}?dryRun=${dryRun ? 'true' : 'false'}`, { method: 'POST', headers: { 'Content-Type': 'application/octet-stream' }, body: file });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new GraphQLApiError(json.error?.message || `Import failed (${res.status})`, json.error?.code);
  return json;
}
