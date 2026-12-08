import { RULES } from './config.js';
import { CONNECTION } from './connection.js';

export function createOnlineDatabase(settings = CONNECTION, fetcher = fetch) {
  const { projectUrl, publishableKey } = settings;
  const configured = Boolean(projectUrl || publishableKey);
  let endpoint;
  try {
    const url = new URL(projectUrl);
    if (url.protocol === 'https:' && !url.username && !url.password && /^sb_publishable_[\w-]+$/.test(publishableKey)) {
      endpoint = new URL('/functions/v1/honeycomb', url);
    }
  } catch {
    // A blank URL enables the local game.
  }

  async function request(action, payload = {}) {
    if (!endpoint) throw new Error('configuration');
    const response = await fetcher(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: publishableKey },
      body: JSON.stringify({ action, ...payload }),
      signal: AbortSignal.timeout(8_000),
      credentials: 'omit',
      redirect: 'error',
    });
    const body = await response.json();
    if (!response.ok || !body || body.error) throw new Error(body?.error ?? 'database');
    return body;
  }

  const credentials = ({ id, token }) => ({ id, token });
  return {
    configured,
    available: Boolean(endpoint),
    preferOnline: Boolean(endpoint) && settings.preferOnline !== false,
    start: (player) => request('start-player', {
      playerId: player.id,
      playerCredential: player.credential,
      rules: RULES.version,
      dictionary: RULES.dictionaryVersion,
      dictionaryHash: RULES.dictionaryHash,
    }),
    move: (session, seq, path) => request('move', { ...credentials(session), seq, path }),
    finish: (session) => request('finish', credentials(session)),
    register: (session, name) => request('register', { ...credentials(session), nickname: name }),
    list: (period) => request('list', { period }),
    stats: () => request('stats'),
  };
}
