// Languages a transcript can be translated into. An original transcript can be
// in any language; these are the languages offered as translation output.
export const TRANSLATION_TARGETS = [
  'en',
  'es',
  'fr',
  'de',
  'it',
  'pt',
  'ru',
  'ja',
  'ko',
  'th',
  'my',
  'vi',
] as const;

export type TranslationTarget = (typeof TRANSLATION_TARGETS)[number];

export const isTranslationTarget = (code: string): code is TranslationTarget =>
  (TRANSLATION_TARGETS as readonly string[]).includes(code);
