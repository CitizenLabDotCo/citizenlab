import { IIdeaQueryParameters } from 'api/ideas/types';
import { IPhaseData } from 'api/phases/types';

// The methods whose Manage has the Ask AI chat.
const CHAT_METHODS = ['ideation', 'proposals', 'voting', 'native_survey'];

export const hasChat = (phase: IPhaseData) =>
  CHAT_METHODS.includes(phase.attributes.participation_method);

/**
 * Every input of the phase, as its Manage lists them: the chat on Insights
 * reads them all, as there is no list to filter or tick.
 */
export const chatScope = (phase: IPhaseData): IIdeaQueryParameters => {
  const projects = [phase.relationships.project.data.id];

  switch (phase.attributes.participation_method) {
    // Survey responses belong to the phase they were given in.
    case 'native_survey':
      return {
        projects,
        phase: phase.id,
        transitive: false,
        survey_responses: true,
      };
    case 'proposals':
      return { projects, phase: phase.id };
    // With the ideas carried on from earlier phases.
    default:
      return { projects, phase: phase.id, transitive: true };
  }
};
