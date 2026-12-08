export const RULES = Object.freeze({
  version: '2.0.0',
  dictionaryVersion: 'enable1-hcw-1',
  dictionaryHash: '24431152978669bc1a5161173c711dc9dd32b6d17de5e8d51ba57f8b5f8bf399',
  durationMs: 120_000,
  rows: [3, 4, 5, 6, 5, 4, 3],
  minLength: 3,
  points: { 3: 10, 4: 25, 5: 50 },
  pointsAfterFive: 30,
  vowels: 'AEIOU',
  minVowels: 8,
  initialWordTarget: 8,
  refillWordTarget: 2,
  boardAttempts: 16,
  fallbackWords: ['TEA', 'ATE', 'EAT', 'ONE', 'ARE', 'SEA', 'CAT', 'DOG', 'SUN', 'EAU'],
  weights: {
    A: 83, B: 15, C: 28, D: 43, E: 125, F: 21, G: 20, H: 60, I: 76,
    J: 2, K: 6, L: 40, M: 24, N: 70, O: 77, P: 19, Q: 1, R: 64,
    S: 65, T: 92, U: 29, V: 10, W: 19, X: 2, Y: 18, Z: 1,
  },
});

export const RANKING = Object.freeze({
  limits: { day: 30, week: 50, all: 100 },
  nicknameMax: 12,
  blockedNames: ['씨발', '시발', '병신', '개새끼', 'fuck', 'shit', 'bitch'],
});

export const ONLINE = Object.freeze({
  maxMoves: 120,
  minMoveIntervalMs: 250,
  finishWindowMs: 10 * 60_000,
  registrationWindowMs: 30 * 60_000,
  maxBodyBytes: 2048,
});
