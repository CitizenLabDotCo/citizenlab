import messages from './messages';

/**
 * Which "Read …" line an AI summary gets. The summary may read inputs of
 * other phases (an ideation analysis covers the whole project), so it can
 * read more than the phase lists: that still reads as all of them.
 */
export const readLineMessage = (readCount: number, phaseTotal: number) =>
  readCount >= phaseTotal ? messages.readAll : messages.readSome;
