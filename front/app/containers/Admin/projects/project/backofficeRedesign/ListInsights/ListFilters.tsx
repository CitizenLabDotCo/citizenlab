import React from 'react';

import { IPhaseData } from 'api/phases/types';

import useManagerParams from '../InputManager/useManagerParams';

import { hasListFilters } from './listInsights';
import ResponseFilters from './ResponseFilters';
import UncarriedFilters from './UncarriedFilters';

interface Props {
  phase: IPhaseData;
}

/** In Insights, the filters of the list it was opened from. */
const ListFilters = ({ phase }: Props) => {
  const { filters, searchTerm } = useManagerParams(phase.id);

  if (!hasListFilters(filters, searchTerm, phase.id)) return null;

  return phase.attributes.participation_method === 'native_survey' ? (
    <ResponseFilters phase={phase} />
  ) : (
    <UncarriedFilters phase={phase} />
  );
};

export default ListFilters;
