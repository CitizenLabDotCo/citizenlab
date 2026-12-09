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

const pageUrl =
  'http://localhost:3000/web_api/v1/reports/id/edits?page%5Bnumber%5D=1&page%5Bsize%5D=20';

export const reportEdits: ReportEdits = {
  links: {
    self: pageUrl,
    first: pageUrl,
    last: pageUrl,
    prev: null,
    next: null,
  },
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
