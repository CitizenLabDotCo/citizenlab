// The tags people set and the auto tags, offered as columns of the list.
export const TAG_COLUMNS = ['autoTags', 'tags'] as const;
export type TagColumn = (typeof TAG_COLUMNS)[number];
