import React from 'react';

import mediaQuery from 'css-mediaquery';

import { render, screen } from 'utils/testUtils/rtl';

import Topbar from '.';

jest.mock('api/app_configuration/useAppConfiguration');
jest.mock('api/global_topics/useGlobalTopics');
jest.mock('api/areas/useAreas');

const createMatchMedia = (width: number) => (query: string) => ({
  matches: mediaQuery.match(query, { width }),
  media: query,
  onchange: null,
  addListener: jest.fn(),
  removeListener: jest.fn(),
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
  dispatchEvent: jest.fn(),
});

const renderTopbar = () =>
  render(
    <Topbar
      currentTab="published"
      statusCounts={{ all: 2, published: 2 }}
      noAdminPublicationsAtAll
      availableTabs={['published']}
      showTitle={false}
      showFilters
      hasPublications
      onChangeTopics={jest.fn()}
      onChangeAreas={jest.fn()}
      onChangeTab={jest.fn()}
      onChangeSearch={jest.fn()}
    />
  );

describe('Topbar filters label', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('keeps the "Filter by" label next to the filters on a tablet-width screen', () => {
    // Wider than a phone (filters are shown), narrower than the 1200px tablet breakpoint.
    window.matchMedia = createMatchMedia(1000);

    renderTopbar();

    expect(screen.getByText('Region')).toBeInTheDocument();
    expect(screen.getByText('Filter by')).toBeInTheDocument();
  });
});

describe('Topbar filters label at other widths', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('shows the "Filter by" label on a desktop-width screen', () => {
    window.matchMedia = createMatchMedia(1400);

    renderTopbar();

    expect(screen.getByText('Region')).toBeInTheDocument();
    expect(screen.getByText('Filter by')).toBeInTheDocument();
  });

  it('does not show the desktop label on a phone-width screen', () => {
    window.matchMedia = createMatchMedia(400);

    renderTopbar();

    expect(screen.getByText('Region')).toBeInTheDocument();
    expect(screen.queryByText('Filter by')).not.toBeInTheDocument();
  });
});
