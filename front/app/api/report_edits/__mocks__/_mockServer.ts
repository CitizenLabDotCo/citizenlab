import { http, HttpResponse } from 'msw';

import { API_PATH } from 'containers/App/constants';

import { ReportEdits } from '../types';

export const apiPath = `${API_PATH}/reports/:id/edits`;

const endpoints = {
  'GET reports/:id/edits': http.get(apiPath, () => {
    return HttpResponse.json(reportEdits, { status: 200 });
  }),
};

export default endpoints;

export const reportEdits: ReportEdits = {
  data: [
    {
      id: 'edit-2',
      type: 'report_edit',
      attributes: {
        source: 'ai',
        kind: 'generation',
        started_at: '2026-12-08T09:30:00.000Z',
        ended_at: '2026-12-08T09:30:00.000Z',
        user_name: 'Iva Novak',
      },
      relationships: { user: { data: { id: 'user-2', type: 'user' } } },
    },
    {
      id: 'edit-1',
      type: 'report_edit',
      attributes: {
        source: 'human',
        kind: 'content',
        started_at: '2026-12-07T14:02:00.000Z',
        ended_at: '2026-12-07T14:09:00.000Z',
        user_name: 'Iva Novak',
      },
      relationships: { user: { data: { id: 'user-2', type: 'user' } } },
    },
  ],
};
