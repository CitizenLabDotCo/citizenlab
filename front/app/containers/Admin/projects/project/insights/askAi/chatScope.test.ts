import { phasesData } from 'api/phases/__mocks__/_mockServer';
import { IPhaseData, ParticipationMethod } from 'api/phases/types';

import { chatScope, hasChat } from './chatScope';

const phase = (participation_method: ParticipationMethod): IPhaseData => ({
  ...phasesData[0],
  id: 'phase-1',
  attributes: { ...phasesData[0].attributes, participation_method },
  relationships: {
    ...phasesData[0].relationships,
    project: { data: { id: 'project-1', type: 'project' } },
  },
});

describe('hasChat', () => {
  it('is true for the methods whose Manage has the chat', () => {
    expect(hasChat(phase('ideation'))).toBe(true);
    expect(hasChat(phase('proposals'))).toBe(true);
    expect(hasChat(phase('voting'))).toBe(true);
    expect(hasChat(phase('native_survey'))).toBe(true);
  });

  it('is false for the other methods', () => {
    expect(hasChat(phase('poll'))).toBe(false);
    expect(hasChat(phase('volunteering'))).toBe(false);
  });
});

describe('chatScope', () => {
  it('reads an ideation phase with the ideas carried on', () => {
    expect(chatScope(phase('ideation'))).toEqual({
      projects: ['project-1'],
      phase: 'phase-1',
      transitive: true,
    });
  });

  it('reads only the proposals of the phase', () => {
    expect(chatScope(phase('proposals'))).toEqual({
      projects: ['project-1'],
      phase: 'phase-1',
    });
  });

  it('reads the responses of a survey phase', () => {
    expect(chatScope(phase('native_survey'))).toEqual({
      projects: ['project-1'],
      phase: 'phase-1',
      transitive: false,
      survey_responses: true,
    });
  });
});
