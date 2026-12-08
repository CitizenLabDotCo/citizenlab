import { AutoInsightsUnit } from 'api/phase_auto_insights/types';

import { removeSearchParams } from 'utils/cl-router/removeSearchParams';
import { updateSearchParams } from 'utils/cl-router/updateSearchParams';
import { useSearch } from 'utils/router';

export interface Comparison {
  unit: AutoInsightsUnit;
  // The demographic question; the first one when left out.
  customFieldId?: string;
  // The cell a finding opened, see `cellKey`.
  cell?: string;
}

const PARAMS = ['compare', 'compare_by', 'compare_cell'] as const;

/**
 * The comparison of who took part, when Insights shows it instead of the
 * dashboard. Kept in the URL, so it survives a reload.
 */
const useCompareParams = () => {
  const search = useSearch({ strict: false });
  const comparison: Comparison | undefined = search.compare
    ? {
        unit: search.compare,
        customFieldId: search.compare_by || undefined,
        cell: search.compare_cell || undefined,
      }
    : undefined;

  const open = ({ unit, customFieldId, cell }: Comparison) =>
    updateSearchParams({
      compare: unit,
      compare_by: customFieldId,
      compare_cell: cell,
    });

  return {
    comparison,
    open,
    close: () => removeSearchParams(PARAMS),
  };
};

export default useCompareParams;
