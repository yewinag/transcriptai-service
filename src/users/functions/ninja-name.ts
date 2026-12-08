// The name a new account starts with. Names need not be unique.
import { randomInt } from 'node:crypto';

export const FIRST = [
  'Shadow',
  'Silent',
  'Swift',
  'Hidden',
  'Crimson',
  'Midnight',
  'Iron',
  'Frost',
  'Thunder',
  'Moonlit',
  'Smoke',
  'Jade',
  'Scarlet',
  'Ghost',
  'Storm',
  'Golden',
];
export const LAST = [
  'Fox',
  'Falcon',
  'Tiger',
  'Crane',
  'Wolf',
  'Viper',
  'Dragon',
  'Panther',
  'Raven',
  'Blade',
  'Lotus',
  'Shuriken',
  'Ronin',
  'Sensei',
  'Monkey',
  'Hawk',
];

const pick = (words: string[], random: (max: number) => number) =>
  words[random(words.length)];

/** A slug, for example "silent-fox". */
export function randomNinjaName(
  random: (max: number) => number = (max) => randomInt(max),
): string {
  return `${pick(FIRST, random)}-${pick(LAST, random)}`.toLowerCase();
}
