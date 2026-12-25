import { AuthenticationRequirements } from 'api/authentication/authentication_requirements/types';
import { requestReconfirmCodeEmail } from 'api/authentication/confirm_email/requestEmailConfirmationCode';
import { requestReconfirmCodePhone } from 'api/authentication/confirm_phone/requestPhoneConfirmationCode';
import { redirectToSSOProvider } from 'api/authentication/singleSignOn';
import { checkEmail, checkPhone } from 'api/users/checkUser';

import { customerAnalyticsEvents, trackEventByName } from 'utils/analytics';
import { reportError } from 'utils/loggingUtils';

import {
  GetRequirements,
  UpdateState,
  AuthenticationData,
  SSOProviderWithoutVienna,
  State,
} from '../../typings';

import { Step } from './typings';

// The back end sets the flow, so 'signup' means a new account was created.
export const trackAuthenticated = (
  flow: 'signup' | 'signin',
  method: 'email' | 'phone' | 'sso' | 'invite'
) => {
  trackEventByName(
    flow === 'signup'
      ? customerAnalyticsEvents.signUp
      : customerAnalyticsEvents.login,
    {
      method,
    }
  );
};

export const checkMissingData = async (
  requirements: AuthenticationRequirements['requirements'],
  { context }: AuthenticationData,
  flow: 'signup' | 'signin'
) => {
  // The email/phone action encodes both the step and the request/confirm
  // endpoint pair the user needs (provide vs confirm, own email vs new_email).
  const emailStep = emailActionStep(requirements);
  if (emailStep) {
    // A signed-in user lands on the confirmation step without a fresh code: a
    // re-confirmation never sent one, and the code sent at sign-up may have
    // expired long ago. So request one. The call is idempotent
    // (onlyIfFirstTime) and authenticated (backend uses current_user), so
    // reopening the flow won't duplicate. Awaited on purpose: the code only
    // exists once this resolves, so returning earlier would show the code input
    // for a code that hasn't been generated yet, and a code submitted in that
    // window is rejected as invalid. A failed send must not block the step:
    // the user can still ask for a new code there.
    const { email_action_required } = requirements.authentication;
    if (
      email_action_required === 'confirm_email' ||
      email_action_required === 'reconfirm_email'
    ) {
      await requestReconfirmCodeEmail({ onlyIfFirstTime: true }).catch(
        reportError
      );
    }
    return emailStep;
  }

  const phoneStep = phoneActionStep(requirements);
  if (phoneStep) {
    const { phone_action_required } = requirements.authentication;
    if (
      phone_action_required === 'confirm_phone' ||
      phone_action_required === 'reconfirm_phone'
    ) {
      await requestReconfirmCodePhone({ onlyIfFirstTime: true }).catch(
        reportError
      );
    }
    return phoneStep;
  }

  // The remaining built-in fields (name/password) plus providing an email are
  // all collected on the built-in step - see requiredBuiltInFields.
  if (requiredBuiltInFields(requirements)) {
    return 'missing-data:built-in';
  }

  if (requirements.verification) {
    return 'missing-data:verification';
  }

  const isGlobalSignInFlow =
    flow === 'signin' &&
    context.action === 'visiting' &&
    // TODO: Fix this the next time the file is edited.
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    context.type === 'global';

  // In the global sign in flow, we only want to show the custom
  // fields step if there are required custom fields.
  // Otherwise it's kind of annoying, because every time you log
  // in you get asked to fill them out.
  // NOTE: maybe this should be calculated in the BE instead.
  if (isGlobalSignInFlow && requiredCustomFields(requirements)) {
    return 'missing-data:custom-fields';
  }

  // In any other situation we just ask for all custom fields
  if (!isGlobalSignInFlow && askCustomFields(requirements)) {
    return 'missing-data:custom-fields';
  }

  if (showOnboarding(requirements)) {
    return 'missing-data:onboarding';
  }

  return null;
};

export const doesNotMeetGroupCriteria = (
  requirements: AuthenticationRequirements['requirements']
) => {
  return requirements.group_membership;
};

// Maps email_action_required to the step that resolves it. The provide actions
// return null here because the email input lives on the built-in step (see
// requiredBuiltInFields). The confirm actions only occur for an existing
// account, so the user is signed in here: confirm_email and reconfirm_email
// both confirm the user's own email through the authenticated endpoints (the
// unauthenticated ones refuse a signed-in caller). confirm_new_email uses the
// new_email confirmation, and confirm_merge_account the code sent to the
// pending merge_target_email.
const emailActionStep = (
  requirements: AuthenticationRequirements['requirements']
): Step | null => {
  switch (requirements.authentication.email_action_required) {
    case 'confirm_email':
    case 'reconfirm_email':
      return 'confirmation:reconfirm-email';
    case 'confirm_new_email':
      return 'confirmation:new_email';
    case 'confirm_merge_account':
      return 'confirmation:merge-account';
    default:
      return null;
  }
};

// Maps phone_action_required to its step. Both provide actions collect the
// number on the phone step; confirm_new_phone jumps straight to confirmation.
// Like confirm_email, confirm_phone means a signed-in user, so it shares the
// authenticated reconfirm step.
const phoneActionStep = (
  requirements: AuthenticationRequirements['requirements']
): Step | null => {
  switch (requirements.authentication.phone_action_required) {
    case 'provide_new_phone':
      return 'missing-data:new_phone';
    case 'confirm_new_phone':
      return 'confirmation:new_phone';
    case 'confirm_phone':
    case 'reconfirm_phone':
      return 'confirmation:reconfirm-phone';
    default:
      return null;
  }
};

export const showOnboarding = (
  requirements: AuthenticationRequirements['requirements']
) => {
  return requirements.onboarding;
};

const askCustomFields = (
  requirements: AuthenticationRequirements['requirements']
) => {
  const { custom_fields } = requirements;
  return Object.keys(custom_fields).length > 0;
};

const requiredCustomFields = (
  requirements: AuthenticationRequirements['requirements']
) => {
  const { custom_fields } = requirements;

  for (const fieldName in custom_fields) {
    if (custom_fields[fieldName] === 'required') {
      return true;
    }
  }

  return false;
};

// Whether the user should provide an email as part of the built-in step. This
// is a "provide" action (the value gets stored in email/new_email and confirmed
// afterwards) - the confirm actions are handled by emailActionStep instead.
export const askEmailOnBuiltInStep = (
  requirements: AuthenticationRequirements['requirements']
) => {
  const { email_action_required } = requirements.authentication;
  return (
    email_action_required === 'provide_email' ||
    email_action_required === 'provide_new_email'
  );
};

const requiredBuiltInFields = (
  requirements: AuthenticationRequirements['requirements']
) => {
  const missingAttributes = new Set(
    requirements.authentication.missing_user_attributes
  );

  const askFirstName = missingAttributes.has('first_name');
  const askLastName = missingAttributes.has('last_name');
  const askPassword = missingAttributes.has('password');

  return (
    askFirstName ||
    askLastName ||
    askPassword ||
    askEmailOnBuiltInStep(requirements)
  );
};

export const handleSubmitEmail = async (
  email: string,
  setCurrentStep: (step: Step) => void,
  updateState: UpdateState
) => {
  try {
    const response = await checkEmail(email);
    const { action } = response.data.attributes;

    if (action === 'terms') {
      updateState({ flow: 'signup' });
      setCurrentStep('pre-auth:policies');
    }

    if (action === 'password') {
      updateState({ flow: 'signin' });
      setCurrentStep('pre-auth:password');
    }

    if (action === 'confirm') {
      updateState({ flow: 'signin' });
      setCurrentStep('pre-auth:unauthenticated-confirmation');
    }
  } catch (e) {
    if (e.errors?.email?.[0]?.error === 'taken_by_invite') {
      setCurrentStep('invite:taken');
    } else {
      throw e;
    }
  }
};

// The phone mirror of handleSubmitEmail. Invites are never sent to a phone
// number, so there is no taken_by_invite case here.
export const handleSubmitPhone = async (
  phone: string,
  setCurrentStep: (step: Step) => void,
  updateState: UpdateState
) => {
  const response = await checkPhone(phone);
  const { action } = response.data.attributes;

  if (action === 'terms') {
    updateState({ flow: 'signup' });
    setCurrentStep('pre-auth:phone-policies');
  }

  if (action === 'password') {
    updateState({ flow: 'signin' });
    setCurrentStep('pre-auth:password');
  }

  if (action === 'confirm') {
    updateState({ flow: 'signin' });
    setCurrentStep('pre-auth:unauthenticated-phone-confirmation');
  }
};

export const handleSSOClick = async (
  ssoProvider: SSOProviderWithoutVienna,
  getAuthenticationData: () => AuthenticationData,
  getRequirements: GetRequirements,
  setCurrentStep: (step: Step) => void,
  updateState: UpdateState,
  state: State,
  claimTokens?: string[]
) => {
  if (ssoProvider === 'clave_unica') {
    // If clave unica, we always go straight to SSO login
    redirectToSSOProvider(
      ssoProvider,
      getAuthenticationData(),
      true,
      state.flow,
      claimTokens
    );
  } else if (ssoProvider === 'franceconnect') {
    const { requirements } = await getRequirements();

    redirectToSSOProvider(
      'franceconnect',
      getAuthenticationData(),
      requirements.verification,
      'signin',
      claimTokens
    );
  } else {
    // If other SSO provider, it depends on the flow
    if (state.flow === 'signin') {
      redirectToSSOProvider(
        ssoProvider,
        getAuthenticationData(),
        true,
        state.flow,
        claimTokens
      );
    } else {
      updateState({ ssoProvider });
      setCurrentStep('pre-auth:sso-policies');
    }
  }
};
