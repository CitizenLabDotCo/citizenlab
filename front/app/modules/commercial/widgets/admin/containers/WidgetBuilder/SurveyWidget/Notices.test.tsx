import React from 'react';

import { mockPhaseIdeationData } from 'api/phases/__mocks__/_mockServer';
import { IPhaseData } from 'api/phases/types';

import { render, screen } from 'utils/testUtils/rtl';

import Notices from './Notices';

let mockGroups: { id: string; type: string }[] = [];
jest.mock('api/phase_permissions/usePhasePermissions', () => () => ({
  data: {
    data: [
      {
        attributes: { action: 'posting_idea' },
        relationships: { groups: { data: mockGroups } },
      },
    ],
  },
}));

const CLOSED = /not open for responses/;
const GROUPS = /Only certain groups can answer/;

const phase = (submissionEnabled: boolean): IPhaseData => ({
  ...mockPhaseIdeationData,
  attributes: {
    ...mockPhaseIdeationData.attributes,
    submission_enabled: submissionEnabled,
  },
});

describe('SurveyWidget Notices', () => {
  beforeEach(() => {
    mockGroups = [];
  });

  it('shows nothing for an open survey that everyone can answer', () => {
    render(<Notices phase={phase(true)} />);

    expect(screen.queryByText(CLOSED)).not.toBeInTheDocument();
    expect(screen.queryByText(GROUPS)).not.toBeInTheDocument();
  });

  it('says so when the survey takes no responses', () => {
    render(<Notices phase={phase(false)} />);

    expect(screen.getByText(CLOSED)).toBeInTheDocument();
    expect(screen.queryByText(GROUPS)).not.toBeInTheDocument();
  });

  it('says so when only certain groups can answer', () => {
    mockGroups = [{ id: 'group-1', type: 'group' }];

    render(<Notices phase={phase(true)} />);

    expect(screen.getByText(GROUPS)).toBeInTheDocument();
    expect(screen.queryByText(CLOSED)).not.toBeInTheDocument();
  });
});
