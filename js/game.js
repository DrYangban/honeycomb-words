import { firstBoard, refillBoard, seededRandom, wordFromPath } from './board.js';
import { wordPoints } from './score.js';

export function createGame(seed, words) {
  const random = seededRandom(seed);
  let board = firstBoard(random, words);
  const moves = [];
  let score = 0;
  let longest = '';

  function play(path) {
    const word = wordFromPath(board, path);
    if (!word || !words.has(word)) return { word, accepted: false };
    const points = wordPoints(word.length);
    score += points;
    if (word.length > longest.length) longest = word;
    moves.push({ path: [...path], word });
    board = refillBoard(board, path, random, words);
    return { word, accepted: true, points, seq: moves.length };
  }

  return {
    play,
    get board() { return board; },
    get moves() { return moves; },
    result: () => ({ score, wordCount: moves.length, longest }),
  };
}
