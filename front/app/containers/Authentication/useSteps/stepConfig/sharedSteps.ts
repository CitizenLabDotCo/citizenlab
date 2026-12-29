import { parse } from 'qs';

import getUserDataFromToken from 'api/authentication/getUserDataFromToken';

import { triggerSuccessAction } from 'containers/Authentication/SuccessActions';

import { invalidateQueryCache } from 'utils/cl-react-query/resetQueryCache';
import { clearClaimToken, getClaimTokens } from 'utils/claimToken';

import {
  GetRequirements,
  SetError,
  UpdateState,
  AuthenticationData,
  SignUpInError,
  VerificationError,
  ErrorCode,
} from '../../typings';

import { Step } from './typings';
import { checkMissingData, doesNotMeetGroupCriteria } from './utils';

export const sharedSteps = (
  getAuthenticationData: () => AuthenticationData,
  getRequirements: GetRequirements,
  setCurrentStep: (step: Step) => void,
  setError: SetError,
  updateState: UpdateState
) => {
  return {
    closed: {
      // When the user entered the platform through an invite link
      START_INVITE_FLOW: async (search: string) => {
        const params = parse(search, { ignoreQueryPrefix: true });
        const token = params.token;

        if (typeof token === 'string') {
          try {
            const response = await getUserDataFromToken(token);

            const prefilledBuiltInFields = {
              first_name: response.data.attributes.first_name ?? undefined,
              last_name: response.data.attributes.last_name ?? undefined,
              email: response.data.attributes.email ?? undefined,
            };

            updateState({ token, prefilledBuiltInFields });
            setCurrentStep('invite:email-password');
          } catch {
            setCurrentStep('invite:email-password');
            setError('invitation_error');
          }
        } else {
          setCurrentStep('invite:code');
        }
      },

      // When the user returns from SSO
      RESUME_FLOW_AFTER_SSO: async (flow: 'signup' | 'signin') => {
        clearClaimToken();
        const { requirements } = await getRequirements();
        const authenticationData = getAuthenticationData();

        const missingDataStep = await checkMissingData(
          requirements,
          authenticationData,
          flow
        );

        if (missingDataStep) {
          setCurrentStep(missingDataStep);
          return;
        }

        if (doesNotMeetGroupCriteria(requirements)) {
          setCurrentStep('access-denied');
          return;
        }

        if (flow === 'signup') {
          setCurrentStep('success');
        }

        const { successAction } = getAuthenticationData();
        if (successAction) {
          triggerSuccessAction(successAction);
        }
      },

      // When the authentication flow is triggered by an action
      // done by the user
      TRIGGER_AUTHENTICATION_FLOW: async (flow: 'signup' | 'signin') => {
        updateState({
          email: null,
          new_email: null,
          new_phone: null,
          smsManualCampaignConsent: false,
          token: null,
          prefilledBuiltInFields: null,
          ssoProvider: null,
          claimTokens: null,
          flow,
        });

        const { requirements, disabled_reason } = await getRequirements();
        const authenticationData = getAuthenticationData();

        // This `disabled_reason === null` is a bit of a weird check,
        // because most of the times if there is no disabled reason,
        // you would never get into the authentication flow.
        // There are however some weird exceptions related to onboarding,
        // so we need to check for this.
        const signedIn =
          disabled_reason === null || disabled_reason !== 'user_not_signed_in';

        if (signedIn) {
          const missingDataStep = await checkMissingData(
            requirements,
            authenticationData,
            flow
          );

          if (missingDataStep) {
            setCurrentStep(missingDataStep);
            return;
          }
        }

        setCurrentStep('pre-auth:start');
      },

      TRIGGER_VERIFICATION_ONLY: () => {
        setCurrentStep('verification-only');
      },

      TRIGGER_VERIFICATION_ERROR: (error_code?: VerificationError) => {
        const errorMap: Record<VerificationError, ErrorCode> = {
          not_entitled_under_minimum_age: 'verification_under_minimum_age',
          not_entitled_lives_outside: 'verification_lives_outside',
          not_entitled_no_match: 'verification_no_match',
          not_entitled_service_error: 'verification_service_error',
          taken: 'verification_taken',
          no_token_passed: 'verification_signed_out',
        };

        if (error_code) {
          // Signed-out users (e.g. their session expired while the page was
          // open) must sign in before they can verify.
          setCurrentStep(
            error_code === 'no_token_passed'
              ? 'pre-auth:start'
              : 'missing-data:verification'
          );
          setError(errorMap[error_code]);
        } else {
          setCurrentStep('pre-auth:start');
          setError('unknown');
        }
      },

      TRIGGER_AUTH_ERROR: (error_code?: SignUpInError) => {
        const errorMap: Record<SignUpInError, ErrorCode> = {
          general: 'unknown',
          franceconnect_merging_failed: 'franceconnect_merging_failed',
          account_link_not_allowed: 'account_link_not_allowed',
          not_entitled_under_minimum_age: 'auth_under_minimum_age',
          not_entitled_lives_outside: 'auth_lives_outside',
          not_entitled_no_match: 'auth_no_match',
          not_entitled_service_error: 'auth_service_error',
        };

        setCurrentStep('pre-auth:start');
        if (error_code) {
          setError(errorMap[error_code]);
        } else {
          setError('unknown');
        }
      },

      TRIGGER_POST_PARTICIPATION_FLOW: async () => {
        const claimTokens = getClaimTokens();
        updateState({ claimTokens });

        setCurrentStep('post-participation:email');
      },
    },

    success: {
      CONTINUE: async () => {
        invalidateQueryCache();
        setCurrentStep('closed');

        const { successAction } = getAuthenticationData();

        if (successAction) {
          triggerSuccessAction(successAction);
        }
      },
    },

    'access-denied': {
      CLOSE: () => setCurrentStep('closed'),
    },
  };
};
