import { ILinks } from 'typings';

import { Keys } from 'utils/cl-react-query/types';

import reportEditsKeys from './keys';

export type ReportEditsKeys = Keys<typeof reportEditsKeys>;

// One entry of a report's version history: the changes of one kind that one person
// made, or had the AI make, between started_at and ended_at.
export interface ReportEdit {
  id: string;
  type: 'report_edit';
  attributes: {
    // For 'ai', the user is the person who asked for the change.
    source: 'human' | 'ai';
    kind: 'content' | 'details' | 'generation' | 'data_refresh';
    started_at: string;
    ended_at: string;
    // Null once the user is deleted.
    user_name: string | null;
  };
  relationships: {
    user: { data: { id: string; type: 'user' } | null };
  };
}

export interface ReportEdits {
  data: ReportEdit[];
  links: ILinks;
}
