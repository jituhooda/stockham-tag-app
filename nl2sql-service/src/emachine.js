/** Runs an already-validated SELECT on eMachine: GET {queryPath}?query=<base64 SQL>. */

export class EmachineError extends Error {
  constructor(message, status = 502) {
    super(message);
    this.name = 'EmachineError';
    this.status = status;
  }
}

/** Same envelope handling as the web app: a bare array, or an array under data / rows / result ... */
export function extractRows(body) {
  if (Array.isArray(body)) return body.filter((r) => r && typeof r === 'object');
  if (body && typeof body === 'object') {
    for (const key of ['data', 'rows', 'result', 'results', 'records', 'items']) {
      const v = body[key];
      if (Array.isArray(v)) return v.filter((r) => r && typeof r === 'object');
      if (v && typeof v === 'object') {
        const nested = extractRows(v);
        if (nested.length) return nested;
      }
    }
  }
  return [];
}

export async function runQuery(sql, { baseUrl, queryPath, token, timeoutMs, fetchImpl = fetch }) {
  if (!token) throw new EmachineError('No eMachine token: send Authorization: Bearer <token> or set EMACHINE_TOKEN.', 401);
  const url = `${baseUrl}${queryPath}?query=${encodeURIComponent(Buffer.from(sql, 'utf8').toString('base64'))}`;
  let res;
  try {
    res = await fetchImpl(url, {
      headers: { Accept: 'application/json', Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (e) {
    throw new EmachineError(e?.name === 'TimeoutError' ? 'eMachine took too long to respond.' : 'Cannot reach eMachine.', 504);
  }
  if (res.status === 401 || res.status === 403) throw new EmachineError('eMachine rejected the access token.', 401);
  const text = await res.text();
  if (!res.ok) throw new EmachineError(`eMachine returned an error (${res.status}): ${text.slice(0, 300)}`);
  let body;
  try {
    body = text ? JSON.parse(text) : [];
  } catch {
    throw new EmachineError(`eMachine returned non-JSON: ${text.slice(0, 300)}`);
  }
  return extractRows(body);
}
