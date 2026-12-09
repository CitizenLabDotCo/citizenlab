import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import AnalysisRedirect from '.';

const mockSearch: { phase_id?: string; selected_input_id?: string } = {};
let mockAnalysis: any;
let mockPhase: any;
let mockViews: { key: string; to: string }[] = [];

jest.mock('utils/router', () => ({
  ...jest.requireActual('utils/router'),
  useParams: () => ({ projectId: 'project-1', analysisId: 'analysis-1' }),
  useSearch: () => mockSearch,
}));
jest.mock('api/analyses/useAnalysis', () => () => ({
  data: mockAnalysis,
  isLoading: false,
}));
jest.mock('api/phases/usePhase', () => (phaseId?: string) => ({
  data: phaseId ? mockPhase : undefined,
  isLoading: false,
}));
jest.mock('../Phase/usePhaseViews', () => () => mockViews);
jest.mock('utils/cl-router/Navigate', () => (props: any) => (
  <div
    data-testid="navigate"
    data-to={props.to}
    data-params={JSON.stringify(props.params ?? {})}
    data-search={JSON.stringify(props.search ?? {})}
  />
));

const MANAGE = {
  key: 'manage',
  to: '/admin/projects/$projectId/phases/$phaseId/ideas',
};
const INSIGHTS = {
  key: 'insights',
  to: '/admin/projects/$projectId/phases/$phaseId/insights',
};

const analysis = ({
  method = 'native_survey',
  phaseId = 'phase-1',
  mainCustomFieldId,
}: {
  method?: string;
  phaseId?: string;
  mainCustomFieldId?: string;
}) => ({
  data: {
    id: 'analysis-1',
    attributes: { participation_method: method },
    relationships: {
      phase: { data: phaseId ? { id: phaseId, type: 'phase' } : null },
      main_custom_field: {
        data: mainCustomFieldId
          ? { id: mainCustomFieldId, type: 'custom_field' }
          : null,
      },
    },
  },
});

const phase = (method: string) => ({
  data: { id: 'phase-1', attributes: { participation_method: method } },
});

const target = () => {
  const element = screen.getByTestId('navigate');
  return {
    to: element.getAttribute('data-to'),
    params: JSON.parse(element.getAttribute('data-params') ?? '{}'),
    search: JSON.parse(element.getAttribute('data-search') ?? '{}'),
  };
};

describe('AnalysisRedirect', () => {
  beforeEach(() => {
    delete mockSearch.phase_id;
    delete mockSearch.selected_input_id;
    mockViews = [MANAGE, INSIGHTS];
  });

  it('sends an analysis of a whole phase to its Manage view', () => {
    mockAnalysis = analysis({ method: 'ideation' });
    mockPhase = phase('ideation');

    render(<AnalysisRedirect />);

    expect(target()).toEqual({
      to: MANAGE.to,
      params: { projectId: 'project-1', phaseId: 'phase-1' },
      search: {},
    });
  });

  it('sends an analysis of one survey question to Insights', () => {
    mockAnalysis = analysis({ mainCustomFieldId: 'question-1' });
    mockPhase = phase('native_survey');

    render(<AnalysisRedirect />);

    expect(target().to).toBe(INSIGHTS.to);
  });

  it('opens a linked input in Manage', () => {
    mockAnalysis = analysis({ mainCustomFieldId: 'question-1' });
    mockPhase = phase('native_survey');
    mockSearch.selected_input_id = 'input-1';

    render(<AnalysisRedirect />);

    expect(target()).toMatchObject({
      to: MANAGE.to,
      search: { selected_idea_id: 'input-1' },
    });
  });

  it('uses the phase in the link over the analysis phase', () => {
    mockAnalysis = analysis({ method: 'ideation', phaseId: '' });
    mockPhase = phase('ideation');
    mockSearch.phase_id = 'phase-2';

    render(<AnalysisRedirect />);

    expect(target().params).toEqual({
      projectId: 'project-1',
      phaseId: 'phase-2',
    });
  });

  it('sends a project analysis without a phase to the project', () => {
    mockAnalysis = analysis({ method: 'ideation', phaseId: '' });

    render(<AnalysisRedirect />);

    expect(target()).toMatchObject({
      to: '/admin/projects/$projectId',
      params: { projectId: 'project-1' },
    });
  });

  it('sends a community monitor analysis to the live monitor', () => {
    mockAnalysis = analysis({ method: 'community_monitor_survey' });
    mockPhase = phase('community_monitor_survey');
    mockViews = [];

    render(<AnalysisRedirect />);

    expect(target().to).toBe('/admin/community-monitor/live-monitor');
  });
});
