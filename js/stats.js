import { leaderboard, nickname, rankingPositions } from './ranking.js';

const storageKey = 'honeycomb-words-v2';
const empty = () => ({ started: 0, completed: 0, best: 0, history: [], rankings: [] });

export function createLocalStore(storage) {
  let cache = empty();
  let persistent = true;

  function read() {
    if (!persistent) return cache;
    try {
      if (!storage) throw new Error('Storage unavailable');
      const raw = storage.getItem(storageKey);
      if (raw) {
        const state = JSON.parse(raw);
        if (!Array.isArray(state?.history) || !Array.isArray(state?.rankings) ||
            ![state.best, state.started, state.completed].every((value) => Number.isSafeInteger(value) && value >= 0)) {
          throw new Error('Invalid storage');
        }
        cache = state;
      } else cache = empty();
    } catch {
      persistent = false;
    }
    return cache;
  }

  function write(state) {
    cache = state;
    if (!persistent) return;
    try {
      storage.setItem(storageKey, JSON.stringify(state));
    } catch {
      persistent = false;
    }
  }

  return {
    get persistent() { return persistent; },
    summary() {
      const { started, completed, best } = read();
      return { started, completed, best };
    },
    start() {
      const state = read();
      state.started++;
      write(state);
    },
    noteBest(score) {
      const state = read();
      if (score <= state.best) return false;
      state.best = score;
      write(state);
      return true;
    },
    complete(result) {
      const state = read();
      const newBest = result.score > state.best;
      if (!state.history.some(({ id }) => id === result.id)) {
        state.completed++;
        state.best = Math.max(state.best, result.score);
        state.history = [result, ...state.history].slice(0, 100);
        write(state);
      }
      return { newBest, positions: rankingPositions(state.rankings, result) };
    },
    list(period) { return leaderboard(read().rankings, period); },
    register(id, value) {
      const name = nickname(value);
      if (!name) return { error: 'nickname' };
      const state = read();
      if (state.rankings.some((item) => item.id === id)) return { error: 'duplicate' };
      const result = state.history.find((item) => item.id === id);
      if (!result) return { error: 'session' };
      if (result.registered) return { error: 'duplicate' };
      const positions = rankingPositions(state.rankings, result);
      if (!Object.values(positions).some(Boolean)) return { error: 'rank' };
      state.rankings.push({ ...result, nickname: name });
      result.registered = true;
      const keep = new Set(['all', 'week', 'day'].flatMap((period) => leaderboard(state.rankings, period)).map((item) => item.id));
      state.rankings = state.rankings.filter((item) => keep.has(item.id));
      write(state);
      return { positions };
    },
  };
}
