import { Multiloc } from 'typings';

// "Open the full form" in the back office's add modal hands what the manager
// already typed to the full form, which opens in a new tab. It is kept for one
// phase, read once, and ignored after a few minutes, so a later visit to the
// form starts empty.
const KEY = 'idea-full-form-hand-off';
const MAX_AGE_MS = 10 * 60 * 1000;

export interface FullFormHandOff {
  title_multiloc?: Multiloc;
  body_multiloc?: Multiloc;
  author_id?: string;
}

interface Stored {
  phaseId: string;
  values: FullFormHandOff;
  at: number;
}

const isStored = (value: unknown): value is Stored =>
  typeof value === 'object' &&
  value !== null &&
  'phaseId' in value &&
  typeof value.phaseId === 'string' &&
  'at' in value &&
  typeof value.at === 'number' &&
  'values' in value &&
  typeof value.values === 'object' &&
  value.values !== null;

export const handOffToFullForm = (phaseId: string, values: FullFormHandOff) => {
  const stored: Stored = { phaseId, values, at: Date.now() };
  try {
    localStorage.setItem(KEY, JSON.stringify(stored));
  } catch {
    // Without storage the full form opens empty, as before.
  }
};

export const readFullFormHandOff = (
  phaseId: string
): FullFormHandOff | undefined => {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!isStored(stored) || stored.phaseId !== phaseId) return undefined;

    return Date.now() - stored.at > MAX_AGE_MS ? undefined : stored.values;
  } catch {
    return undefined;
  }
};

export const clearFullFormHandOff = () => {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was stored.
  }
};
