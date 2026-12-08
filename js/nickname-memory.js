import { nickname } from './ranking.js';

const storageKey = 'honeycomb-words-nickname-preference';
const optOut = 'remember:false';

export function createNicknameMemory(storage) {
  let value = null;
  let persistent = Boolean(storage);

  function read() {
    if (persistent) {
      try {
        const saved = storage.getItem(storageKey);
        value = saved === optOut ? false : nickname(saved);
      } catch { persistent = false; }
    }
    return value;
  }

  function write(next) {
    value = next;
    if (!persistent) return;
    try {
      if (next === null || next === false) storage.removeItem(storageKey);
      if (next !== null) storage.setItem(storageKey, next === false ? optOut : next);
    } catch { persistent = false; }
  }

  return {
    preference() {
      const saved = read();
      return { enabled: saved !== false, name: saved || '' };
    },
    setEnabled(enabled) {
      if (!enabled) write(false);
      else if (read() === false) write(null);
    },
    recordSuccess(name) {
      const saved = nickname(name);
      if (saved && read() !== false) write(saved);
    },
  };
}
