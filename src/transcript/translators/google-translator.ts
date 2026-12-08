// Unofficial, free Google Translate endpoint: for trying things out only.
import { isSupported, translate } from 'google-translate-api-x';
import type { Translator } from '../functions/translate-transcript.js';

const TIMEOUT_MS = 30_000;

export const isTranslatable = (language: string) => isSupported(language);

export const googleTranslate: Translator = async (texts, from, to) => {
  const results = await translate(texts, {
    // YouTube has a few codes Google does not know.
    from: isSupported(from) ? from : 'auto',
    to,
    requestOptions: { signal: AbortSignal.timeout(TIMEOUT_MS) },
  });
  return (results as { text: string }[]).map((result) => result.text);
};
