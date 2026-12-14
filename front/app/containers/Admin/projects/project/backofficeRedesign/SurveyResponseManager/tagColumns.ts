// The auto tags, offered as a column of the list.
export const TAG_COLUMNS = ['autoTags'] as const;
export type TagColumn = (typeof TAG_COLUMNS)[number];
