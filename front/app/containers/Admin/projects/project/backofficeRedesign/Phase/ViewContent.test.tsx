import React from 'react';

import usePhaseInsights from 'api/phase_insights/usePhaseInsights';
import { phasesData } from 'api/phases/__mocks__/_mockServer';
import { IPhaseData, ParticipationMethod } from 'api/phases/types';

import { render, screen } from 'utils/testUtils/rtl';

import ViewContent from './ViewContent';

jest.mock('api/app_configuration/useAppConfiguration');
jest.mock('api/projects/useProjectById');

// Assigning to the module namespace does not work here, as the transformer
// emits ES module exports as non-configurable getters.
jest.mock('api/phase_insights/usePhaseInsights', () => ({
  __esModule: true,
  default: jest.fn(),
}));

const mockPhaseInsights = usePhaseInsights as jest.Mock;

const mockNoActivity = () =>
  mockPhaseInsights.mockReturnValue({
    data: {
      data: {
        attributes: {
          metrics: { visitors: 0, participants: 0 },
          excluded_admin_and_moderator_participations: 0,
        },
      },
    },
    isLoading: false,
    isPlaceholderData: false,
  });

const buildPhase = (participation_method: ParticipationMethod): IPhaseData => ({
  ...phasesData[0],
  attributes: {
    ...phasesData[0].attributes,
    participation_method,
    ideas_count: 0,
  },
});

describe('ViewContent', () => {
  it('lets a survey without activity import paper forms from Insights', () => {
    mockNoActivity();
    render(
      <ViewContent phase={buildPhase('native_survey')} view="insights">
        <div>Dashboard</div>
      </ViewContent>
    );

    expect(
      screen.getByText('No activity counted in this phase')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Import paper form' })
    ).toBeInTheDocument();
    expect(screen.queryByText('Dashboard')).not.toBeInTheDocument();
  });

  it('offers no paper import in Insights for methods managed elsewhere', () => {
    mockNoActivity();
    render(
      <ViewContent phase={buildPhase('ideation')} view="insights">
        <div>Dashboard</div>
      </ViewContent>
    );

    expect(
      screen.getByText('No activity counted in this phase')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Import paper form' })
    ).not.toBeInTheDocument();
  });
});
