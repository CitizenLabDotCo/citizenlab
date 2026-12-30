import { IFollowingAction } from 'api/authentication/authentication_requirements/types';
import { IPhasePermissionAction } from 'api/permissions/types';

import errorMessages from 'components/UI/Error/messages';

import { MessageDescriptor } from 'utils/cl-intl';

import messages from './messages';
import { ErrorCode } from './typings';
import useSteps from './useSteps';

type Step = ReturnType<typeof useSteps>['currentStep'];

const HEADER_MESSAGES: Record<Step, MessageDescriptor | null> = {
  // shared
  closed: null,
  success: null,
  'access-denied': messages.youCantParticipate,

  // pre-auth steps
  'pre-auth:start': messages.beforeYouParticipate,
  'pre-auth:policies': messages.beforeYouParticipate,
  'pre-auth:phone-policies': messages.beforeYouParticipate,
  'pre-auth:password': messages.logIn,
  'pre-auth:sso-policies': messages.signUp,
  'pre-auth:unauthenticated-confirmation': messages.confirmYourEmail,
  'pre-auth:unauthenticated-phone-confirmation':
    messages.confirmYourPhoneNumber,

  // confirmation steps (code entry for email / phone)
  'confirmation:reconfirm-email': messages.confirmYourEmail,
  'confirmation:new_email': messages.confirmYourEmail,
  'confirmation:merge-account': messages.linkYourAccount,
  'confirmation:reconfirm-phone': messages.confirmYourPhoneNumber,
  'confirmation:new_phone': messages.confirmYourPhoneNumber,

  // invite flow
  'invite:email-password': messages.signUp,
  'invite:code': messages.signUp,
  'invite:taken': messages.signUp,

  // missing data (if signed in already)
  'missing-data:change-new-email': messages.changeYourEmail,
  'missing-data:new_phone': messages.enterYourPhoneNumber,
  'missing-data:built-in': messages.completeYourProfile,
  'missing-data:verification': messages.verifyYourIdentity,
  'missing-data:custom-fields': messages.completeYourProfile,

  // missing data (if signed in already) for onboarding
  'missing-data:onboarding': messages.whatAreYouInterestedIn,

  // verification only (for onboarding and re-verification)
  'verification-only': messages.verifyYourIdentity,
  'verification-success': null,

  // post-participation flow (sign up after participation)
  'post-participation:email': messages.signUpOrLogIn,
};

export const getHeaderMessage = (
  step: Step,
  action: 'visiting' | IPhasePermissionAction | IFollowingAction
) => {
  if (
    action === 'following' &&
    [
      'pre-auth:start',
      'pre-auth:policies',
      'pre-auth:phone-policies',
      'pre-auth:sso-policies',
    ].includes(step)
  ) {
    return messages.beforeYouFollow;
  }
  return HEADER_MESSAGES[step];
};

export const ERROR_CODE_MESSAGES: Record<ErrorCode, MessageDescriptor> = {
  account_creation_failed: messages.unknownError,
  wrong_confirmation_code: errorMessages.confirmation_code_invalid,
  wrong_phone_confirmation_code: messages.phoneConfirmationCodeInvalid,
  sign_in_failed: messages.signInError,
  requirements_fetching_failed: messages.unknownError,
  unknown: messages.unknownError,
  invitation_error: messages.invitationErrorText,
  franceconnect_merging_failed: messages.franceConnectMergingFailed,
  email_taken_and_user_can_be_verified: messages.emailTakenAndUserCanBeVerified,
  verification_under_minimum_age: messages.underMinimumAgeVerificationFailed,
  verification_lives_outside: messages.livesOutsideAreaVerificationFailed,
  verification_no_match: messages.noMatchVerificationFailed,
  verification_service_error: messages.serviceErrorVerificationFailed,
  auth_under_minimum_age: messages.underMinimumAgeAuthFailed,
  auth_lives_outside: messages.livesOutsideAreaAuthFailed,
  auth_no_match: messages.noMatchAuthFailed,
  auth_service_error: messages.serviceErrorAuthFailed,
  resending_code_failed: errorMessages.resending_code_failed,
  verification_taken: errorMessages.verification_taken,
  account_merge_not_allowed: messages.accountMergeNotAllowed,
  account_link_not_allowed: messages.accountLinkNotAllowed,
  verification_signed_out: messages.verificationSignedOut,
};

type HelperTextKey =
  | 'enter_email_helper_text'
  | 'enter_password_helper_text'
  | 'complete_your_profile_helper_text'
  | 'custom_fields_signup_helper_text';

export const HELPER_TEXT_KEYS: Partial<Record<Step, HelperTextKey>> = {
  'pre-auth:start': 'enter_email_helper_text',
  'pre-auth:password': 'enter_password_helper_text',
  'missing-data:built-in': 'complete_your_profile_helper_text',
  'missing-data:custom-fields': 'custom_fields_signup_helper_text',
};
