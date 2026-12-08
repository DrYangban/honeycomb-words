import { RANKING } from './config.js';

const dayMs = 86_400_000;
const kstOffset = 9 * 3_600_000;

export function nickname(value) {
  if (typeof value !== 'string') return null;
  const name = value.normalize('NFC').trim();
  if (!name || name.length > RANKING.nicknameMax || !/^[A-Z0-9가-힣ㄱ-ㅎㅏ-ㅣ]+$/i.test(name)) return null;
  return RANKING.blockedNames.some((word) => name.toLowerCase().includes(word)) ? null : name;
}

export function inPeriod(timestamp, period, now) {
  if (period === 'all') return true;
  const kst = new Date(now + kstOffset);
  const midnight = Math.floor((now + kstOffset) / dayMs) * dayMs - kstOffset;
  const monday = midnight - ((kst.getUTCDay() + 6) % 7) * dayMs;
  return period === 'day' ? timestamp >= midnight && timestamp < midnight + dayMs
    : timestamp >= monday && timestamp < monday + 7 * dayMs;
}

function compare(a, b) {
  return b.score - a.score || a.completedAt - b.completedAt || (a.id > b.id ? 1 : a.id < b.id ? -1 : 0);
}

export function leaderboard(entries, period, now = Date.now()) {
  return entries.filter((entry) => inPeriod(entry.completedAt, period, now))
    .sort(compare).slice(0, RANKING.limits[period]);
}

export function rankingPositions(entries, result, now = Date.now()) {
  return Object.fromEntries(Object.keys(RANKING.limits).map((period) => {
    if (!result.wordCount || !inPeriod(result.completedAt, period, now)) return [period, null];
    const ahead = entries.filter((entry) => inPeriod(entry.completedAt, period, now) && compare(entry, result) < 0).length;
    return [period, ahead < RANKING.limits[period] ? ahead + 1 : null];
  }));
}
