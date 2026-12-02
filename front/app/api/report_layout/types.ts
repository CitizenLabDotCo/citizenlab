import { CraftJson } from 'components/admin/ContentBuilder/typings';

import { Keys } from 'utils/cl-react-query/types';

import reportLayoutKeys from './keys';

export type ReportLayoutKeys = Keys<typeof reportLayoutKeys>;

export interface ReportLayout {
  id: string;
  type: 'content_builder_layout';
  attributes: {
    enabled: boolean;
    code: 'report';
    created_at: string;
    updated_at: string;
    // When the stored answers its charts draw were last run; null when it holds none.
    data_refreshed_at: string | null;
    craftjs_json: CraftJson;
  };
}

export interface ReportLayoutResponse {
  data: ReportLayout;
}
