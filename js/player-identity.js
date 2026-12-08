const storageKey = 'honeycomb-words-player';
const hex256 = /^[0-9a-f]{64}$/;
const encode = new TextEncoder();
const hex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

export async function playerIdFor(credential) {
  if (typeof credential !== 'string' || !hex256.test(credential) || !globalThis.crypto?.subtle) return null;
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encode.encode(credential))));
}

export async function createPlayerIdentity(storage) {
  let saved;
  try { saved = JSON.parse(storage?.getItem(storageKey) ?? 'null'); } catch { /* Recover from a bad or inaccessible record. */ }
  const provenId = await playerIdFor(saved?.credential);
  if (provenId && saved.id === provenId) return { id: provenId, credential: saved.credential };
  if (!globalThis.crypto?.subtle && typeof saved?.id === 'string' && hex256.test(saved.id)) {
    return { id: saved.id, credential: null };
  }

  const secret = hex(crypto.getRandomValues(new Uint8Array(32)));
  const id = await playerIdFor(secret);
  const identity = id ? { id, credential: secret } : { id: secret, credential: null };
  try { storage?.setItem(storageKey, JSON.stringify(identity)); } catch { /* Use this identity for this page. */ }
  return identity;
}
