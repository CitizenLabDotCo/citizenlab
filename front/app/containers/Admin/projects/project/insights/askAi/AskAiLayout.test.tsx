import React, { useState } from 'react';

import { phasesData } from 'api/phases/__mocks__/_mockServer';
import { IPhaseData, ParticipationMethod } from 'api/phases/types';

import useAskAi from 'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/useAskAi';

import { render, screen } from 'utils/testUtils/rtl';

import AskAiLayout from './AskAiLayout';

let mockTotal: number | undefined = 12;
jest.mock('api/ideas_filter_counts/useIdeasFilterCounts', () =>
  jest.fn(() => ({
    data:
      mockTotal === undefined
        ? undefined
        : { data: { attributes: { total: mockTotal, input_topic_id: {} } } },
  }))
);

let mockPlan = { hasAnalysis: true, hasQuestions: true, hasAutoTag: true };
jest.mock(
  'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/useAiPlan',
  () => jest.fn(() => mockPlan)
);

let mockVisibility = 'closed';
const mockDispatch = jest.fn();
jest.mock(
  'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/useAskAi',
  () =>
    jest.fn(() => ({
      state: { visibility: mockVisibility, isExpanded: false },
      dispatch: mockDispatch,
      width: 380,
    }))
);

jest.mock(
  'containers/Admin/projects/project/backofficeRedesign/ParticipationPanelContext',
  () => ({ useParticipationPanel: () => ({ collapsed: true }) })
);

jest.mock(
  'containers/Admin/projects/project/backofficeRedesign/InputManager/AskAi/AskAiStrip',
  () =>
    ({ disabledReason }: { disabledReason?: string }) =>
      <div data-testid="strip">{disabledReason ?? 'usable'}</div>
);

jest.mock('./InsightsChat', () => () => <div data-testid="chat" />);

const phase = (participation_method: ParticipationMethod): IPhaseData => ({
  ...phasesData[0],
  attributes: { ...phasesData[0].attributes, participation_method },
});

const renderLayout = (method: ParticipationMethod) => {
  const children = jest.fn((_openChat?: (chatId: string) => void) => (
    <p>Dashboard</p>
  ));
  render(
    <AskAiLayout phase={phase(method)} side={<p>Actions</p>}>
      {children}
    </AskAiLayout>
  );
  return children;
};

describe('AskAiLayout', () => {
  beforeEach(() => {
    mockTotal = 12;
    mockPlan = { hasAnalysis: true, hasQuestions: true, hasAutoTag: true };
    mockVisibility = 'closed';
    mockDispatch.mockClear();
  });

  it('shows the Ask AI strip beside the dashboard of an ideation phase', () => {
    renderLayout('ideation');

    expect(screen.getByText('Actions')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByTestId('strip')).toHaveTextContent('usable');
    expect(screen.queryByTestId('chat')).not.toBeInTheDocument();
  });

  it('shows the chat once it is open', () => {
    mockVisibility = 'open';
    renderLayout('native_survey');

    expect(screen.getByTestId('chat')).toBeInTheDocument();
  });

  it('has no strip for a method whose Manage has no chat', () => {
    const children = renderLayout('poll');

    expect(screen.queryByTestId('strip')).not.toBeInTheDocument();
    expect(children).toHaveBeenCalledWith(undefined);
  });

  it('opens a summary chat in the panel', () => {
    const children = renderLayout('ideation');
    children.mock.calls[0][0]?.('chat-1');

    expect(mockDispatch).toHaveBeenCalledWith({
      type: 'openChat',
      chatId: 'chat-1',
    });
  });

  it('gives no way to open a chat without questions in the plan', () => {
    mockPlan = { hasAnalysis: true, hasQuestions: false, hasAutoTag: true };
    const children = renderLayout('ideation');

    expect(children).toHaveBeenCalledWith(undefined);
  });

  it('says why Ask AI waits while the phase has no inputs', () => {
    mockTotal = 0;
    mockVisibility = 'open';
    renderLayout('ideation');

    expect(screen.getByTestId('strip')).toHaveTextContent(
      'Available once this phase has ideas'
    );
    expect(screen.queryByTestId('chat')).not.toBeInTheDocument();
  });

  it('starts the Ask AI state again in another phase', () => {
    // Like the real hook, the state is read once, when the layout mounts.
    const readFor: string[] = [];
    jest.mocked(useAskAi).mockImplementation((phaseId: string) => {
      const [readPhaseId] = useState(phaseId);
      readFor.push(readPhaseId);
      return {
        state: { visibility: 'closed', isExpanded: false },
        dispatch: mockDispatch,
        width: 380,
      } as unknown as ReturnType<typeof useAskAi>;
    });
    const phaseB = { ...phase('ideation'), id: 'phase-b' };
    const { rerender } = render(
      <AskAiLayout phase={phase('ideation')} side={null}>
        {() => null}
      </AskAiLayout>
    );

    rerender(
      <AskAiLayout phase={phaseB} side={null}>
        {() => null}
      </AskAiLayout>
    );

    expect(readFor.at(-1)).toBe('phase-b');
  });
});
