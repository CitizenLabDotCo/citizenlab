import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import AskAiInManageLink from '.';

let mockMethod: string | undefined;

jest.mock('api/phases/usePhase', () => () => ({
  data: mockMethod
    ? { data: { attributes: { participation_method: mockMethod } } }
    : undefined,
}));

describe('AskAiInManageLink', () => {
  it("links a survey to its phase's Manage view", () => {
    mockMethod = 'native_survey';
    render(<AskAiInManageLink projectId="project-1" phaseId="phase-1" />);

    expect(
      screen.getByRole('link', { name: /Ask AI and tag inputs in Manage/ })
    ).toHaveAttribute(
      'href',
      '/en/admin/projects/project-1/phases/phase-1/ideas'
    );
  });

  it('shows nothing for the community monitor, which has no Manage view', () => {
    mockMethod = 'community_monitor_survey';
    render(<AskAiInManageLink projectId="project-1" phaseId="phase-1" />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows nothing without a phase', () => {
    mockMethod = undefined;
    render(<AskAiInManageLink projectId="project-1" />);

    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });
});
