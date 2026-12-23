import {
  IdMethods,
  IDAzureAdMethod,
  IDAzureAdB2cMethod,
  IDCriiptoMethod,
  IDFacebookMethod,
  IDNemlogInMethod,
  IDOktaMethod,
  IDPublikMethod,
  IdMethodName,
  IdMethodData,
} from './types';

export const getAzureConfig = (idMethods?: IdMethods) => {
  const azureAdConfig = idMethods?.data.find(
    (idMethod) => idMethod.attributes.name === 'azureactivedirectory'
  ) as IDAzureAdMethod | undefined;

  return azureAdConfig;
};

export const getAzureB2cConfig = (idMethods?: IdMethods) => {
  const azureAdB2cConfig = idMethods?.data.find(
    (idMethod) => idMethod.attributes.name === 'azureactivedirectory_b2c'
  ) as IDAzureAdB2cMethod | undefined;

  return azureAdB2cConfig;
};

export const getPublikConfig = (idMethods?: IdMethods) => {
  const publikConfig = idMethods?.data.find(
    (method): method is IDPublikMethod => method.attributes.name === 'publik'
  );

  return publikConfig;
};

export const getOktaConfig = (idMethods?: IdMethods) => {
  const oktaConfig = idMethods?.data.find(
    (method): method is IDOktaMethod => method.attributes.name === 'okta'
  );

  return oktaConfig;
};

// The methods city staff sign in with. They can be hidden from residents and
// can force staff email domains to use them.
export const isEmployeeSsoMethod = (
  method: IdMethodData
): method is IDAzureAdMethod | IDOktaMethod =>
  method.attributes.name === 'azureactivedirectory' ||
  method.attributes.name === 'okta';

// Callers treat these methods as one group: the enforced-domain error message
// and the SSO link don't know which method enforces the user's domain. We
// accept this on purpose, as a platform with both Azure AD and Okta enabled is
// very unlikely.
export const getEmployeeSsoConfigs = (idMethods?: IdMethods) =>
  idMethods?.data.filter(isEmployeeSsoMethod) ?? [];

export const getFacebookConfig = (idMethods?: IdMethods) => {
  const facebookConfig = idMethods?.data.find(
    (method): method is IDFacebookMethod =>
      method.attributes.name === 'facebook'
  );

  return facebookConfig;
};

export function isLastIdMethod(
  idMethodName: IdMethodName,
  idMethods: IdMethodData[]
) {
  return (
    idMethods.map((vm) => vm.attributes.name).indexOf(idMethodName) ===
    idMethods.length - 1
  );
}

const canBeOnlyShownForVerification = (
  method: IdMethodData
): method is IDCriiptoMethod | IDNemlogInMethod =>
  method.attributes.name === 'criipto' ||
  method.attributes.name === 'nemlog_in';

export const isOnlyShownForVerification = (method: IdMethodData) =>
  canBeOnlyShownForVerification(method) &&
  method.attributes.only_show_for_verification === true;

// Same rule as the verification banner on the homepage (`needs_verification?` in
// the back end's OnboardingService).
export const canResidentsVerify = (idMethods?: IdMethods) =>
  idMethods?.data.some(
    ({ attributes }) =>
      attributes.verification_method && !attributes.employee_only
  ) ?? false;
