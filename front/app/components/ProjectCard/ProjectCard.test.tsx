import React from 'react';

import { project1 } from 'api/projects/__mocks__/_mockServer';
import useProjectById from 'api/projects/useProjectById';

import { render, screen } from 'utils/testUtils/rtl';

import ProjectCard from '.';

// mock
jest.mock('api/projects/useProjectById');

const longSurveyLabel =
  'Ich möchte am Zukunftsteam RothNEUsiedl 2.0 teilnehmen!';

const mockPhase = {
  data: {
    id: 'phaseId',
    type: 'phase',
    attributes: {
      participation_method: 'native_survey',
      native_survey_button_multiloc: { en: longSurveyLabel },
      start_at: '2020-01-01',
      end_at: '2099-01-01',
      action_descriptors: {
        posting_idea: { enabled: true },
        reacting_idea: { enabled: false },
        commenting_idea: { enabled: false },
      },
    },
    relationships: {},
  },
};

jest.mock('api/phases/usePhase', () => ({
  __esModule: true,
  default: jest.fn(() => ({ data: mockPhase })),
}));

// The global Link mock makes typedStyled(Link) return the bare Link, which
// drops the CTA's styles. Keep the mock Link but let typedStyled style it.
jest.mock('utils/cl-router/Link', () => {
  const linkMock = jest.requireActual('utils/cl-router/__mocks__/Link');
  const styled = jest.requireActual('styled-components').default;

  return {
    ...linkMock,
    __esModule: true,
    typedStyled: (component: any) => styled(component),
  };
});

jest.mock('react-intersection-observer', () => ({
  useInView: jest.fn(() => ({ ref: jest.fn() })),
}));

jest.mock('api/reports/useReport', () => ({
  __esModule: true,
  default: jest.fn(() => ({ data: undefined })),
}));

describe('ProjectCard', () => {
  it('lets a long survey button label wrap instead of staying on one line', () => {
    (useProjectById as jest.Mock).mockReturnValue({
      data: {
        data: {
          ...project1,
          attributes: {
            ...project1.attributes,
            participation_status: 'active',
          },
          relationships: {
            ...project1.relationships,
            highlighted_phase: { data: { id: 'phaseId', type: 'phase' } },
          },
        },
      },
    });

    render(<ProjectCard projectId="projectId" size="small" />);

    const cta = screen.getByText(longSurveyLabel);

    expect(window.getComputedStyle(cta).whiteSpace).not.toBe('nowrap');
  });

  it('shows the title', () => {
    render(<ProjectCard projectId="projectId" size="large" />);

    expect(screen.getByTestId('project-card-project-title')).toBeVisible();
  });

  it('shows the description', () => {
    render(<ProjectCard projectId="projectId" size="large" />);

    expect(
      screen.getByTestId('project-card-project-description-preview')
    ).toBeVisible();
  });
});
