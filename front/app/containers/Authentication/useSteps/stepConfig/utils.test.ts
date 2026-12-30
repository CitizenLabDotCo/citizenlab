import { phaseResponse } from 'api/authentication/authentication_requirements/__mocks__/_mockServer';
import { GLOBAL_CONTEXT } from 'api/authentication/authentication_requirements/constants';
import {
  AuthenticationRequirements,
  EmailAction,
  PhoneAction,
} from 'api/authentication/authentication_requirements/types';
import { requestReconfirmCodeEmail } from 'api/authentication/confirm_email/requestEmailConfirmationCode';
import { requestReconfirmCodePhone } from 'api/authentication/confirm_phone/requestPhoneConfirmationCode';

import { reportError } from 'utils/loggingUtils';

import { checkMissingData } from './utils';

jest.mock('utils/loggingUtils', () => ({ reportError: jest.fn() }));

jest.mock(
  'api/authentication/confirm_email/requestEmailConfirmationCode',
  () => ({ requestReconfirmCodeEmail: jest.fn(() => Promise.resolve(true)) })
);
jest.mock(
  'api/authentication/confirm_phone/requestPhoneConfirmationCode',
  () => ({ requestReconfirmCodePhone: jest.fn(() => Promise.resolve(true)) })
);

type Requirements = AuthenticationRequirements['requirements'];
type Authentication = Requirements['authentication'];

const getRequirements = (
  authentication: Partial<Authentication>
): Requirements => {
  const { requirements } = phaseResponse.data.attributes;

  return {
    ...requirements,
    authentication: {
      ...requirements.authentication,
      email_action_required: null,
      ...authentication,
    },
  };
};

const check = (authentication: Partial<Authentication>) =>
  checkMissingData(
    getRequirements(authentication),
    { context: GLOBAL_CONTEXT },
    'signin'
  );

describe('checkMissingData', () => {
  beforeEach(() => {
    jest.mocked(requestReconfirmCodeEmail).mockClear();
    jest.mocked(requestReconfirmCodePhone).mockClear();
  });

  // The confirm actions only occur for an existing account, so the user is
  // signed in and must use the authenticated confirmation step.
  it.each<EmailAction>(['confirm_email', 'reconfirm_email'])(
    'sends %s to the signed-in email confirmation and requests a code',
    async (email_action_required) => {
      expect(await check({ email_action_required })).toBe(
        'confirmation:reconfirm-email'
      );
      expect(requestReconfirmCodeEmail).toHaveBeenCalledWith({
        onlyIfFirstTime: true,
      });
    }
  );

  it.each<PhoneAction>(['confirm_phone', 'reconfirm_phone'])(
    'sends %s to the signed-in phone confirmation and requests a code',
    async (phone_action_required) => {
      expect(await check({ phone_action_required })).toBe(
        'confirmation:reconfirm-phone'
      );
      expect(requestReconfirmCodePhone).toHaveBeenCalledWith({
        onlyIfFirstTime: true,
      });
    }
  );

  it('still shows the email confirmation when the code fails to go out', async () => {
    const error = new Error('refused');
    jest.mocked(requestReconfirmCodeEmail).mockRejectedValueOnce(error);

    expect(await check({ email_action_required: 'confirm_email' })).toBe(
      'confirmation:reconfirm-email'
    );
    expect(reportError).toHaveBeenCalledWith(error);
  });

  it('still shows the phone confirmation when the code fails to go out', async () => {
    const error = new Error('refused');
    jest.mocked(requestReconfirmCodePhone).mockRejectedValueOnce(error);

    expect(await check({ phone_action_required: 'confirm_phone' })).toBe(
      'confirmation:reconfirm-phone'
    );
    expect(reportError).toHaveBeenCalledWith(error);
  });

  it('asks to confirm the email before asking for a missing name', async () => {
    expect(
      await check({
        email_action_required: 'confirm_email',
        missing_user_attributes: ['first_name', 'last_name'],
      })
    ).toBe('confirmation:reconfirm-email');
  });

  it('asks for the missing name once the email is confirmed', async () => {
    expect(
      await check({ missing_user_attributes: ['first_name', 'last_name'] })
    ).toBe('missing-data:built-in');
    expect(requestReconfirmCodeEmail).not.toHaveBeenCalled();
  });
});
