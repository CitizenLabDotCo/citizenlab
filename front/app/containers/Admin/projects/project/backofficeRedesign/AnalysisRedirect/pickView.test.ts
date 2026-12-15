import { PhaseView } from '../Phase/usePhaseViews';

import { pickView } from './pickView';

const manage: PhaseView = {
  key: 'manage',
  label: 'Manage',
  to: '/admin/projects/$projectId/phases/$phaseId/ideas',
};
const insights: PhaseView = {
  key: 'insights',
  label: 'Insights',
  to: '/admin/projects/$projectId/phases/$phaseId/insights',
};

describe('pickView', () => {
  it('prefers Manage for a whole-phase analysis', () => {
    expect(pickView([manage, insights], { perQuestion: false })).toBe(manage);
  });

  it('prefers Insights for an analysis of one question', () => {
    expect(pickView([manage, insights], { perQuestion: true })).toBe(insights);
  });

  it('prefers Manage when the link points at one input', () => {
    expect(
      pickView([manage, insights], {
        perQuestion: true,
        selectedInputId: 'input-1',
      })
    ).toBe(manage);
  });

  it('falls back to the view the phase has', () => {
    expect(pickView([insights], { perQuestion: false })).toBe(insights);
    expect(pickView([manage], { perQuestion: true })).toBe(manage);
    expect(pickView([], { perQuestion: false })).toBeUndefined();
  });
});
