import { ILinks } from 'typings';

import { Keys } from 'utils/cl-react-query/types';

import reportEditsKeys from './keys';

export type ReportEditsKeys = Keys<typeof reportEditsKeys>;

export interface ReportEdit {
  id: string;
  type: 'report_edit';
  attributes: {
    // For 'ai', the user is the person who asked.
    source: 'human' | 'ai';
    kind: 'content' | 'details' | 'generation' | 'data_refresh';
    started_at: string;
    ended_at: string;
    // Null for a deleted user.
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
