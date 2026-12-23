import React from 'react';

import { project as mockProject } from 'api/community_monitor/__mocks__/communityBuilderProject';
import { mockPhaseInformationData } from 'api/phases/__mocks__/_mockServer';
import { IPhaseData } from 'api/phases/types';

import { render, screen } from 'utils/testUtils/rtl';

import GeneralSettings from '.';

jest.mock('api/community_monitor/useCommunityMonitorProject', () => () => ({
  data: { data: mockProject },
}));

let mockPhase: IPhaseData;
jest.mock('api/phases/usePhase', () => () => ({ data: { data: mockPhase } }));

jest.mock('./SurveyCard', () => () => <div>survey card</div>);
jest.mock('./PopupCard', () => () => <div>popup card</div>);

const phaseWith = (submission_enabled: boolean): IPhaseData => ({
  ...mockPhaseInformationData,
  attributes: { ...mockPhaseInformationData.attributes, submission_enabled },
});

describe('GeneralSettings', () => {
  it('starts with the survey card open and the popup card closed', () => {
    mockPhase = phaseWith(true);
    render(<GeneralSettings />);

    expect(screen.getByRole('button', { name: /^Survey/ })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    expect(screen.getByRole('button', { name: /^Popup/ })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });

  it('says in the survey card header that the survey is open', () => {
    mockPhase = phaseWith(true);
    render(<GeneralSettings />);

    expect(
      screen.getByRole('button', { name: 'Survey Open for responses' })
    ).toBeInTheDocument();
  });

  it('says in the survey card header that the survey is closed', () => {
    mockPhase = phaseWith(false);
    render(<GeneralSettings />);

    expect(
      screen.getByRole('button', { name: 'Survey Closed for responses' })
    ).toBeInTheDocument();
  });

  it('counts in the popup card header the moments that are switched on', () => {
    const phase = phaseWith(true);
    mockPhase = {
      ...phase,
      attributes: {
        ...phase.attributes,
        survey_popup_homepage_enabled: true,
        survey_popup_custom_page_enabled: false,
        survey_popup_after_event_enabled: true,
        survey_popup_after_vote_enabled: true,
      },
    };
    render(<GeneralSettings />);

    expect(
      screen.getByRole('button', { name: 'Popup 3 conditions on' })
    ).toBeInTheDocument();
  });
});
