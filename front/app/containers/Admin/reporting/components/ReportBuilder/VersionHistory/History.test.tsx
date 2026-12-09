import React from 'react';

import { ReportEdit } from 'api/report_edits/types';

import { render, screen } from 'utils/testUtils/rtl';

import History from './History';

const edit = (
  id: string,
  attributes: Partial<ReportEdit['attributes']>,
  userId: string | null
): ReportEdit => ({
  id,
  type: 'report_edit',
  attributes: {
    source: 'human',
    kind: 'content',
    started_at: '2026-12-08T10:12:00.000Z',
    ended_at: '2026-12-08T10:12:00.000Z',
    user_name: 'Iva Novak',
    ...attributes,
  },
  relationships: {
    user: { data: userId ? { id: userId, type: 'user' } : null },
  },
});

let mockEdits: ReportEdit[] = [];
let mockHasNextPage = false;
let mockFetchingNextPage = false;

jest.mock('api/report_edits/useReportEdits', () =>
  jest.fn(() => ({
    data: { pages: [{ data: mockEdits }] },
    isLoading: false,
    isFetchingNextPage: mockFetchingNextPage,
    hasNextPage: mockHasNextPage,
    fetchNextPage: jest.fn(),
  }))
);
jest.mock('api/me/useAuthUser', () =>
  jest.fn(() => ({ data: { data: { id: 'me' } } }))
);
jest.mock('components/Avatar', () => () => null);
// jsdom has no IntersectionObserver, which the hook's sentinel needs.
jest.mock('hooks/useInfiniteScroll', () =>
  jest.fn(() => ({ loadMoreRef: jest.fn() }))
);

describe('<History />', () => {
  beforeEach(() => {
    mockHasNextPage = false;
    mockFetchingNextPage = false;
  });

  it('names the person who changed the report by hand', () => {
    mockEdits = [
      edit('1', {}, 'other'),
      edit('2', { kind: 'details', user_name: 'Me Myself' }, 'me'),
    ];

    render(<History reportId="report" />);

    const entries = screen.getAllByRole('listitem');
    expect(entries[0]).toHaveTextContent('Iva Novak edited the report');
    expect(entries[1]).toHaveTextContent('You edited the report details');
  });

  it('names the person who refreshed the data', () => {
    mockEdits = [
      edit('1', { kind: 'data_refresh' }, 'other'),
      edit('2', { kind: 'data_refresh', user_name: 'Me Myself' }, 'me'),
    ];

    render(<History reportId="report" />);

    const entries = screen.getAllByRole('listitem');
    expect(entries[0]).toHaveTextContent('Iva Novak refreshed the data');
    expect(entries[1]).toHaveTextContent('You refreshed the data');
  });

  it('says a change was made by the AI, and who asked for it', () => {
    mockEdits = [
      edit('1', { source: 'ai', kind: 'generation' }, 'other'),
      edit('2', { source: 'ai', user_name: 'Me Myself' }, 'me'),
    ];

    render(<History reportId="report" />);

    const entries = screen.getAllByRole('listitem');
    expect(entries[0]).toHaveTextContent('AI generated the report');
    expect(entries[0]).toHaveTextContent('Requested by Iva Novak');
    expect(entries[1]).toHaveTextContent('AI edited the report');
    expect(entries[1]).toHaveTextContent('Requested by you');
  });

  it('shows an entry whose user was deleted', () => {
    mockEdits = [edit('1', { user_name: null }, null)];

    render(<History reportId="report" />);

    expect(screen.getByRole('listitem')).toHaveTextContent(
      'A deleted user edited the report'
    );
  });

  it('says so when nothing changed', () => {
    mockEdits = [];

    render(<History reportId="report" />);

    expect(screen.getByText('No changes yet.')).toBeInTheDocument();
  });

  it('offers older entries while there are more to load', () => {
    mockEdits = [edit('1', {}, 'other')];
    mockHasNextPage = true;

    const { rerender } = render(<History reportId="report" />);

    expect(screen.getByText('Scroll down to load more')).toBeInTheDocument();

    mockFetchingNextPage = true;
    rerender(<History reportId="report" />);

    expect(screen.getByText('Loading more…')).toBeInTheDocument();
  });

  it('offers nothing more once every entry is loaded', () => {
    mockEdits = [edit('1', {}, 'other')];

    render(<History reportId="report" />);

    expect(
      screen.queryByText('Scroll down to load more')
    ).not.toBeInTheDocument();
  });
});
