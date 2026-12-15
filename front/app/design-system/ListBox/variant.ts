import { createContext } from 'react';

// Default: a pick list, with the check or checkbox. Nav: a list to move
// through, such as a queue beside the item it opens; the selected row is
// filled instead of checked.
export type ListBoxVariant = 'default' | 'nav';

export const ListBoxVariantContext = createContext<ListBoxVariant>('default');
