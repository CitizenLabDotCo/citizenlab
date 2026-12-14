import React, { Profiler } from 'react';

import { project1 } from 'api/projects/__mocks__/_mockServer';
import { IProjectData, PublicationStatus } from 'api/projects/types';

import { trackUrlChange } from 'utils/analytics';
import { act, render } from 'utils/testUtils/rtl';

import ProjectSetupPanel from '.';

const resolvedListeners = new Set<() => void>();
const mockRouter = {
  subscribe: (_event: 'onResolved', listener: () => void) => {
    resolvedListeners.add(listener);
    return () => resolvedListeners.delete(listener);
  },
};

jest.mock('@tanstack/react-router', () => ({
  ...jest.requireActual('@tanstack/react-router'),
  useRouter: () => mockRouter,
}));

jest.mock('utils/analytics', () => ({
  ...jest.requireActual('utils/analytics'),
  trackUrlChange: jest.fn(),
}));

// The panel's sections fetch their own data; only the URL is under test.
jest.mock('./BeforeYouPublish', () => () => null);
jest.mock('./LivePanel', () => () => null);
jest.mock('./ArchivedPanel', () => () => null);
jest.mock('./ProjectDetails', () => () => null);
jest.mock('./ProjectSettingsModal', () => () => null);
jest.mock('./SaveError', () => () => null);
jest.mock('./SetupDraftContext', () => ({
  SetupDraftProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}));
jest.mock('../_shared/useMarkSetupStep', () => () => jest.fn());

const project = (
  id: string,
  publication_status: PublicationStatus
): IProjectData => ({
  ...project1,
  id,
  attributes: { ...project1.attributes, publication_status },
});

const status = () =>
  new URLSearchParams(window.location.search).get('project_status');

// What the router does when it navigates: a URL without the param, then
// the onResolved event.
const routerNavigates = (url: string) => {
  act(() => {
    window.history.replaceState(null, '', url);
    resolvedListeners.forEach((listener) => listener());
  });
};

describe('ProjectSetupPanel status in the URL', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/en/admin/projects/p1/project-page');
    jest.mocked(trackUrlChange).mockClear();
  });

  it.each<PublicationStatus>(['draft', 'published', 'archived'])(
    'puts %s in the URL and tells the support widget',
    (publicationStatus) => {
      render(<ProjectSetupPanel project={project('p1', publicationStatus)} />);

      expect(status()).toBe(publicationStatus);
      expect(trackUrlChange).toHaveBeenCalledTimes(1);
    }
  );

  it('does not render the panel again after setting the URL', () => {
    const onRender = jest.fn();

    render(
      <Profiler id="panel" onRender={onRender}>
        <ProjectSetupPanel project={project('p1', 'draft')} />
      </Profiler>
    );
    routerNavigates('/en/admin/projects/p1/project-page?groups_failed=1');

    expect(status()).toBe('draft');
    expect(onRender).toHaveBeenCalledTimes(1);
  });

  it('puts the status back after the router redirects to the project page', () => {
    window.history.replaceState(null, '', '/en/admin/projects/p1');
    render(<ProjectSetupPanel project={project('p1', 'draft')} />);
    expect(status()).toBeNull();

    routerNavigates('/en/admin/projects/p1/project-page');

    expect(status()).toBe('draft');
    expect(trackUrlChange).toHaveBeenCalledTimes(1);
  });

  it('does not tell the support widget again when the URL already has it', () => {
    render(<ProjectSetupPanel project={project('p1', 'draft')} />);

    act(() => {
      resolvedListeners.forEach((listener) => listener());
    });

    expect(trackUrlChange).toHaveBeenCalledTimes(1);
  });

  it('leaves other pages alone', () => {
    render(<ProjectSetupPanel project={project('p1', 'draft')} />);

    routerNavigates('/en/admin/projects/p1/phases/ph1/setup');

    expect(status()).toBeNull();
  });

  it('stops listening once the panel is gone', () => {
    const { unmount } = render(
      <ProjectSetupPanel project={project('p1', 'draft')} />
    );
    unmount();

    expect(resolvedListeners.size).toBe(0);
  });

  it('updates the URL without telling the support widget when the project is published while the page is open', () => {
    const { rerender } = render(
      <ProjectSetupPanel project={project('p1', 'draft')} />
    );
    rerender(<ProjectSetupPanel project={project('p1', 'published')} />);

    expect(status()).toBe('published');
    expect(trackUrlChange).toHaveBeenCalledTimes(1);

    routerNavigates('/en/admin/projects/p1/project-page?groups_failed=1');

    expect(status()).toBe('published');
    expect(trackUrlChange).toHaveBeenCalledTimes(1);
  });

  it('replaces an old status in the URL, e.g. after a reload', () => {
    window.history.replaceState(
      null,
      '',
      '/en/admin/projects/p1/project-page?project_status=draft'
    );
    render(<ProjectSetupPanel project={project('p1', 'published')} />);

    expect(status()).toBe('published');
    expect(trackUrlChange).toHaveBeenCalledTimes(1);
  });

  it('accepts the project page with a trailing slash', () => {
    window.history.replaceState(
      null,
      '',
      '/en/admin/projects/p1/project-page/'
    );
    render(<ProjectSetupPanel project={project('p1', 'draft')} />);

    expect(status()).toBe('draft');
  });

  it('updates the URL when another project opens', () => {
    const { rerender } = render(
      <ProjectSetupPanel project={project('p1', 'draft')} />
    );
    routerNavigates('/en/admin/projects/p2/project-page');
    rerender(<ProjectSetupPanel project={project('p2', 'published')} />);

    expect(status()).toBe('published');
  });
});
