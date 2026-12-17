import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import createQueryClientWrapper from 'utils/testUtils/queryClientWrapper';
import { renderHook, waitFor } from 'utils/testUtils/rtl';

import useInputResponsesPdfEstimate from './useInputResponsesPdfEstimate';

const requests: URL[] = [];
const server = setupServer(
  http.get('*/phases/:phaseId/input_responses_pdf_estimate', ({ request }) => {
    requests.push(new URL(request.url));
    return HttpResponse.json({
      data: {
        type: 'input_responses_pdf_estimate',
        attributes: { responses: 10, pages: 20, split: false },
      },
    });
  })
);

// While the fields load, nothing is redacted yet.
const noFieldsYet: string[] = [];

describe('useInputResponsesPdfEstimate', () => {
  beforeAll(() => server.listen());
  afterAll(() => server.close());

  it('waits for the fields redacted by default before the first request', async () => {
    const { result, rerender } = renderHook(
      ({ redactedFieldKeys, enabled }) =>
        useInputResponsesPdfEstimate(
          { phaseId: 'phaseId', redactedFieldKeys, hideUnanswered: true },
          { enabled }
        ),
      {
        wrapper: createQueryClientWrapper(),
        initialProps: { redactedFieldKeys: noFieldsYet, enabled: false },
      }
    );

    rerender({ redactedFieldKeys: ['author_email'], enabled: true });

    await waitFor(() => expect(result.current.isSuccess).toBe(true), {
      timeout: 2000,
    });
    expect(requests).toHaveLength(1);
    expect(requests[0].searchParams.getAll('redacted_field_keys[]')).toEqual([
      'author_email',
    ]);
  });
});
