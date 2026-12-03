import { ParticipationMethod } from 'api/phases/types';

import useProjectBackofficeRedesign from 'hooks/useProjectBackofficeRedesign';

import useManagerParams from '../InputManager/useManagerParams';

import { responseResultsFilters } from './listInsights';

/**
 * The survey results parameters for the responses the list showed before
 * Insights was opened from it. Undefined when nothing narrows the results.
 */
const useListedResponseFilters = (
  phaseId: string,
  participationMethod: ParticipationMethod | undefined
) => {
  const redesigned = useProjectBackofficeRedesign();
  const { filters, searchTerm } = useManagerParams(phaseId);

  if (!redesigned || participationMethod !== 'native_survey') return undefined;

  return responseResultsFilters(filters, searchTerm);
};

export default useListedResponseFilters;
