import { RULES } from './config.js';

export function wordPoints(length) {
  if (!Number.isInteger(length) || length < RULES.minLength) return 0;
  return RULES.points[length] ?? RULES.points[5] + (length - 5) * RULES.pointsAfterFive;
}
