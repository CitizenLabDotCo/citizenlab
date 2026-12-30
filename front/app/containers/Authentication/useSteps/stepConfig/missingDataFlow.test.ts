import { phaseResponse } from 'api/authentication/authentication_requirements/__mocks__/_mockServer';
import { GLOBAL_CONTEXT } from 'api/authentication/authentication_requirements/constants';

import { State } from '../../typings';

import { missingDataFlow } from './missingDataFlow';

const state: State = {
  flow: 'signin',
  email: null,
  phone: null,
  new_email: null,
  new_phone: null,
  smsManualCampaignConsent: false,
  token: null,
  prefilledBuiltInFields: null,
  ssoProvider: null,
  claimTokens: null,
};

const getSteps = (group_membership: boolean, setCurrentStep: jest.Mock) => {
  const { attributes } = phaseResponse.data;

  return missingDataFlow(
    () => ({ context: GLOBAL_CONTEXT }),
    () =>
      Promise.resolve({
        ...attributes,
        requirements: { ...attributes.requirements, group_membership },
      }),
    setCurrentStep,
    jest.fn(),
    state
  );
};

describe.each([
  'missing-data:custom-fields',
  'missing-data:onboarding',
] as const)('%s', (step) => {
  it('denies access on skip if the user is not in the group', async () => {
    const setCurrentStep = jest.fn();

    await getSteps(true, setCurrentStep)[step].SKIP();

    expect(setCurrentStep).toHaveBeenCalledWith('access-denied');
  });

  it('succeeds on skip if the user is in the group', async () => {
    const setCurrentStep = jest.fn();

    await getSteps(false, setCurrentStep)[step].SKIP();

    expect(setCurrentStep).toHaveBeenCalledWith('success');
  });
});
