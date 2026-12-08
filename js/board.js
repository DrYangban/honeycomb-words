import { RULES } from './config.js';

const maxColumns = Math.max(...RULES.rows);
export const cells = RULES.rows.flatMap((count, row) => Array.from({ length: count }, (_, column) => ({
  row, x: maxColumns - count + column * 2,
})));
export const neighbors = cells.map((cell) => cells.flatMap((other, index) => {
  const dx = Math.abs(cell.x - other.x);
  const dy = Math.abs(cell.row - other.row);
  return (dy === 0 && dx === 2) || (dy === 1 && dx === 1) ? [index] : [];
}));

export function adjacent(first, second) {
  return neighbors[first]?.includes(second) ?? false;
}

export function selectCell(path, index) {
  if (!Number.isInteger(index) || index < 0 || index >= cells.length) return path;
  const last = path.at(-1);
  if (last === index || (path.length && !adjacent(last, index))) return path;
  const previous = path.indexOf(index);
  return previous === -1 ? [...path, index] : path.slice(0, previous + 1);
}

export function wordFromPath(board, path) {
  if (!Array.isArray(path) || path.length < RULES.minLength || path.length > cells.length) return null;
  if (new Set(path).size !== path.length) return null;
  if (!path.every((id, i) => Number.isInteger(id) && id >= 0 && id < cells.length &&
    typeof board[id] === 'string' && (i === 0 || adjacent(path[i - 1], id)))) return null;
  return path.map((id) => board[id]).join('');
}

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let n = Math.imul(state ^ (state >>> 15), state | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}

const weights = Object.entries(RULES.weights);
const isVowel = (letter) => Boolean(letter) && RULES.vowels.includes(letter);
const vowelWeights = weights.filter(([letter]) => isVowel(letter));
const totalWeight = (table) => table.reduce((total, [, weight]) => total + weight, 0);
const fullWeight = totalWeight(weights);
const vowelsWeight = totalWeight(vowelWeights);

function draw(random, vowelOnly) {
  const table = vowelOnly ? vowelWeights : weights;
  let cursor = random() * (vowelOnly ? vowelsWeight : fullWeight);
  for (const [letter, weight] of table) {
    cursor -= weight;
    if (cursor < 0) return letter;
  }
  return table.at(-1)[0];
}

const triples = neighbors.flatMap((seconds, first) => seconds.flatMap((second) =>
  neighbors[second].filter((third) => first !== third).map((third) => [first, second, third])));

export function countShortWords(board, words, limit = Infinity) {
  const found = new Set();
  for (const [a, b, c] of triples) {
    const word = board[a] + board[b] + board[c];
    if (words.has(word)) found.add(word);
    if (found.size >= limit) break;
  }
  return found.size;
}

export function refillBoard(board, path, random, words, initial = false) {
  const positions = [...path].sort((a, b) => a - b);
  const cleared = [...board];
  for (const id of positions) cleared[id] = '';

  function fill(fixed = cleared) {
    const next = [...fixed];
    const open = positions.filter((id) => !next[id]);
    let vowels = next.filter(isVowel).length;
    open.forEach((id, index) => {
      next[id] = draw(random, RULES.minVowels - vowels >= open.length - index);
      if (isVowel(next[id])) vowels++;
    });
    return next;
  }

  const target = initial ? RULES.initialWordTarget : RULES.refillWordTarget;
  let best;
  let bestCount = -1;
  for (let attempt = 0; attempt < RULES.boardAttempts; attempt++) {
    const next = fill();
    const count = countShortWords(next, words, target);
    if (count >= target) return next;
    if (count > bestCount) {
      best = next;
      bestCount = count;
    }
  }
  if (bestCount > 0) return best;

  const route = initial ? triples[0] : path.slice(0, 3);
  const choices = RULES.fallbackWords.filter((word) => words.has(word));
  if (!choices.length) return best;
  const needed = RULES.minVowels - cleared.filter(isVowel).length - (positions.length - route.length);
  const viable = choices.filter((word) => [...word].filter(isVowel).length >= needed);
  const pool = viable.length ? viable : choices;
  const word = pool[Math.floor(random() * pool.length)];
  const fixed = [...cleared];
  route.forEach((id, index) => { fixed[id] = word[index]; });
  return fill(fixed);
}

export function firstBoard(random, words) {
  return refillBoard(Array(cells.length).fill(''), cells.map((_, i) => i), random, words, true);
}
