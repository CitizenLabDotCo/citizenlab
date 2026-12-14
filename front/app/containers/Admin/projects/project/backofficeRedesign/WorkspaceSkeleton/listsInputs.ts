import { ParticipationMethod } from 'api/phases/types';

/**
 * Whether the Manage view on this route lists ideas or survey responses: all
 * do but volunteering's and Common Ground's. Without the phase yet, it is
 * taken to.
 */
const listsInputs = (
  pathname: string,
  participationMethod: ParticipationMethod | undefined
) =>
  !/\/volunteering\/?$/.test(pathname) &&
  participationMethod !== 'common_ground';

export default listsInputs;
