import { useQuery } from '@tanstack/react-query';
import { CLErrors } from 'typings';

import useOnQuerySuccess from 'hooks/useOnQuerySuccess';

import fetcher, { BaseResponseData } from 'utils/cl-react-query/fetcher';

import graphDataUnitKeys from './keys';
import { ParametersLive, Options } from './requestTypes';

const fetchGraphDataUnitsLive = async <Response extends BaseResponseData>(
  queryParams: ParametersLive
) => {
  const response = await fetcher<Response>({
    path: `/reports/graph_data_units/live`,
    action: 'get',
    queryParams,
  });

  // A back end that does not know the name yet (the front end can be released
  // a few minutes before the back end) answers with null attributes. Throwing
  // keeps the null out of the cache, so the query is fetched again on the next
  // mount or window focus.
  if ('attributes' in response.data && response.data.attributes === null) {
    throw new Error(`Unknown graph data unit: ${queryParams.resolved_name}`);
  }

  return response;
};

const useGraphDataUnitsLive = <Response extends BaseResponseData>(
  parameters: ParametersLive,
  { enabled = true, onSuccess }: Options = { enabled: true }
) => {
  const result = useQuery<Response, CLErrors, Response, any>({
    queryKey: graphDataUnitKeys.item(parameters),
    queryFn: () => fetchGraphDataUnitsLive<Response>(parameters),
    enabled,
  });

  useOnQuerySuccess(result, onSuccess);

  return result;
};

export default useGraphDataUnitsLive;
