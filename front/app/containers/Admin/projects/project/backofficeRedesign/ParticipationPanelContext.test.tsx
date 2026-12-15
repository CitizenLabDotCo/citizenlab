import React, { ReactNode } from 'react';

import { mockPhaseIdeationData } from 'api/phases/__mocks__/_mockServer';
import { IPhaseData, PhasePlacementFilter } from 'api/phases/types';

import { renderHook } from 'utils/testUtils/rtl';

import {
  COLLAPSED_MAX_WIDTH,
  ParticipationPanelProvider,
  useParticipationPanel,
} from './ParticipationPanelContext';

const phase = (placement_type: IPhaseData['attributes']['placement_type']) => ({
  ...mockPhaseIdeationData,
  attributes: { ...mockPhaseIdeationData.attributes, placement_type },
});

let mockPhases: IPhaseData[] = [];
let mockPublicationStatus = 'draft';

// Like the API, no filter means timeline phases only.
jest.mock(
  'api/phases/usePhases',
  () => (_projectId: string, placementType?: PhasePlacementFilter) => ({
    data: {
      data: mockPhases.filter(
        ({ attributes }) =>
          placementType === 'all' ||
          attributes.placement_type === (placementType ?? 'on_timeline')
      ),
    },
    isPlaceholderData: false,
  })
);

let mockInPhase = false;
jest.mock('api/projects/useProjectById', () => () => ({
  data: {
    data: { attributes: { publication_status: mockPublicationStatus } },
  },
}));

const wrapper = ({ children }: { children: ReactNode }) => (
  <ParticipationPanelProvider projectId="project-1" inPhase={mockInPhase}>
    {children}
  </ParticipationPanelProvider>
);

beforeEach(() => {
  window.innerWidth = COLLAPSED_MAX_WIDTH + 1;
  mockInPhase = false;
  mockPublicationStatus = 'draft';
});

const renderPanel = () =>
  renderHook(() => useParticipationPanel(), { wrapper }).result.current;

it('starts collapsed when the project has no phases', () => {
  mockPhases = [];
  expect(renderPanel().collapsed).toBe(true);
});

it('opens on its own once the first phase is added', () => {
  mockPhases = [];
  const { result, rerender } = renderHook(() => useParticipationPanel(), {
    wrapper,
  });
  expect(result.current.collapsed).toBe(true);

  mockPhases = [phase('on_timeline')];
  rerender();
  expect(result.current.collapsed).toBe(false);
});

it('starts open when the project only has spotlight surveys', () => {
  mockPhases = [phase('standalone')];
  expect(renderPanel().collapsed).toBe(false);
});

it('starts open when the project has a timeline phase', () => {
  mockPhases = [phase('on_timeline')];
  expect(renderPanel().collapsed).toBe(false);
});

it('starts collapsed in a phase, at any width', () => {
  mockPhases = [phase('on_timeline')];
  mockInPhase = true;
  expect(renderPanel().collapsed).toBe(true);
});

it('starts collapsed in a window up to 1440 px wide', () => {
  mockPhases = [phase('on_timeline')];
  window.innerWidth = COLLAPSED_MAX_WIDTH;
  expect(renderPanel().collapsed).toBe(true);
});

it('starts open in a narrow window when the project is live', () => {
  mockPhases = [phase('on_timeline')];
  mockPublicationStatus = 'published';
  window.innerWidth = COLLAPSED_MAX_WIDTH;
  expect(renderPanel().collapsed).toBe(false);
});

it('starts collapsed when a live project has no phases', () => {
  mockPhases = [];
  mockPublicationStatus = 'published';
  expect(renderPanel().collapsed).toBe(true);
});
