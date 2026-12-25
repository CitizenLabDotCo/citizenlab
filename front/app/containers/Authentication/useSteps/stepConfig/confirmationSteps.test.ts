import { phaseResponse } from 'api/authentication/authentication_requirements/__mocks__/_mockServer';
import { GLOBAL_CONTEXT } from 'api/authentication/authentication_requirements/constants';

import { State } from '../../typings';

import { confirmationSteps } from './confirmationSteps';

jest.mock(
  'api/authentication/confirm_phone/confirmPhoneConfirmationCode',
  () => ({
    reconfirmCodePhone: jest.fn(() => Promise.resolve()),
    confirmCodeNewPhone: jest.fn(() => Promise.resolve()),
  })
);
jest.mock('api/users/useUpdateUser', () => ({
  invalidateCacheAfterUpdateUser: jest.fn(),
}));

jest.mock('./utils', () => ({
  ...jest.requireActual('./utils'),
  checkMissingData: jest.fn(() => Promise.resolve(null)),
}));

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

  return confirmationSteps(
    () => ({ context: GLOBAL_CONTEXT }),
    () =>
      Promise.resolve({
        ...attributes,
        requirements: { ...attributes.requirements, group_membership },
      }),
    setCurrentStep,
    state
  );
};

describe.each([
  'confirmation:reconfirm-phone',
  'confirmation:new_phone',
] as const)('%s', (step) => {
  it('denies access once the phone is confirmed if the user is not in the group', async () => {
    const setCurrentStep = jest.fn();

    await getSteps(true, setCurrentStep)[step].SUBMIT_CODE('123456');

    expect(setCurrentStep).toHaveBeenCalledWith('access-denied');
  });

  it('succeeds once the phone is confirmed if the user is in the group', async () => {
    const setCurrentStep = jest.fn();

    await getSteps(false, setCurrentStep)[step].SUBMIT_CODE('123456');

    expect(setCurrentStep).toHaveBeenCalledWith('success');
  });
});
