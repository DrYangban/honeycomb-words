import { RULES } from './config.js';

export function parseDictionary(text) {
  const words = new Set();
  for (const raw of text.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    if (/^[a-z]+$/i.test(raw) && raw.length >= RULES.minLength) words.add(raw.toUpperCase());
  }
  return words;
}

export async function loadDictionary(fetcher = fetch) {
  const response = await fetcher(new URL('../data/words.txt', import.meta.url));
  if (!response.ok) throw new Error(`Dictionary HTTP ${response.status}`);
  const source = await response.text();
  const words = parseDictionary(source);
  if (!RULES.fallbackWords.some((word) => words.has(word))) throw new Error('Dictionary data is missing');
  const canonical = `${[...words].map((word) => word.toLowerCase()).sort().join('\n')}\n`;
  if (globalThis.crypto?.subtle) {
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonical));
    const hash = Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
    if (hash !== RULES.dictionaryHash) throw new Error('Dictionary version mismatch');
    return { words, hash };
  }
  return { words, hash: null };
}
