import { v4 as uuidv4 } from 'uuid';

import { isMultiloc } from 'utils/helperUtils';

// Layouts can be written by the MCP server or by hand, so a stored prop is checked before it
// is used: one of the wrong shape is left out rather than breaking the page.

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const optionalMultiloc = (value: unknown) =>
  isMultiloc(value) ? value : undefined;

export const optionalString = (value: unknown) =>
  typeof value === 'string' && value !== '' ? value : undefined;

// The id a list item gets when it is created. Ids keep the settings' rows and inputs
// attached to their item while the list is reordered.
export const newItemId = () => uuidv4();

// A list stored in a prop: its items that are records, at most `max`. An item stored
// without an id gets one from its place, which stays the same from render to render.
export const toListItems = <T>(
  value: unknown,
  max: number,
  read: (item: Record<string, unknown>, id: string) => T
): T[] => {
  if (!Array.isArray(value)) return [];

  return value
    .flatMap((item, index) =>
      isRecord(item)
        ? [read(item, optionalString(item.id) ?? `item-${index}`)]
        : []
    )
    .slice(0, max);
};

// A whole percentage from 0 to 100. Anything else stored (text, out of range) is read as the
// nearest valid one, or 0.
export const toPercent = (value: unknown) => {
  const number = typeof value === 'string' ? Number(value) : value;
  if (typeof number !== 'number' || !Number.isFinite(number)) return 0;
  return Math.round(Math.min(100, Math.max(0, number)));
};

// An uploaded image, as the builder stores it: the code the back end swaps for its url.
export type ThemedImage = { dataCode?: string; imageUrl: string };

// A stored image that can be drawn, or null: a cleared one is stored as null, never `{}`.
export const toImage = (value: unknown): ThemedImage | null => {
  if (!isRecord(value)) return null;
  const imageUrl = optionalString(value.imageUrl);
  if (!imageUrl) return null;
  return { dataCode: optionalString(value.dataCode), imageUrl };
};
