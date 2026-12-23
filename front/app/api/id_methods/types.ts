import { IconNames } from '@citizenlab/cl2-component-library';
import { Multiloc } from 'typings';

import { Keys } from 'utils/cl-react-query/types';

import idMethodsKeys from './keys';

export type IdMethodsKeys = Keys<typeof idMethodsKeys>;

export const omniauthVerificationTypes = [
  'auth0',
  'id_austria',
  'criipto',
  'bosa_fas',
  'clave_unica',
  'etat_lu',
  'federa',
  'franceconnect',
  'nemlog_in',
  'keycloak',
  'twoday',
  'fake_sso',
];

export type IdMethodName =
  | 'acm'
  | 'auth0'
  | 'azureactivedirectory'
  | 'azureactivedirectory_b2c'
  | 'bogus'
  | 'bosa_fas'
  | 'clave_unica'
  | 'cow'
  | 'criipto'
  | 'etat_lu'
  | 'facebook'
  | 'fake_sso'
  | 'federa'
  | 'franceconnect'
  | 'gent_rrn'
  | 'google'
  | 'hoplr'
  | 'id_austria'
  | 'id_card_lookup'
  | 'keycloak'
  | 'nemlog_in'
  | 'okta'
  | 'oostende_rrn'
  | 'publik'
  | 'twoday'
  | 'vienna_citizen'
  | 'vienna_employee';

export interface IdMethods {
  data: IdMethodData[];
}

export interface IdMethod {
  data: IdMethodData;
}

export type MethodMetadata = {
  allowed_for_verified_actions: boolean;
  name: string; // Readable name to be shown to end user
  locked_attributes: Multiloc[];
  other_attributes: Multiloc[];
  locked_custom_fields: Multiloc[];
  other_custom_fields: Multiloc[];
  confirmed_email_always_present: boolean;
};

// Base shape shared by every id method. Concrete methods are built from this by
// narrowing the `name` and (optionally) merging in method-specific attributes.
type TGenericMethod<
  Name extends IdMethodName = IdMethodName,
  ExtraAttributes = unknown
> = {
  id: string;
  type: 'id_method';
  attributes: {
    name: Name;
    method_metadata?: MethodMetadata;
    authentication_method: boolean;
    verification_method: boolean;
    prompt_verification: boolean;
  } & ExtraAttributes;
};

export type IDAcmMethod = TGenericMethod<'acm', { ui_method_name: string }>;

export type IDAuth0Method = TGenericMethod<
  'auth0',
  { method_name_multiloc: Multiloc }
>;

// Attributes of the methods that city staff sign in with.
type EmployeeSsoAttributes = {
  logo_url?: string;
  login_mechanism_name?: string;
  visibility?: 'show' | 'link' | 'hide';
  enforced_email_domain_error_multiloc?: Multiloc;
};

export type IDAzureAdMethod = TGenericMethod<
  'azureactivedirectory',
  EmployeeSsoAttributes
>;

export type IDAzureAdB2cMethod = TGenericMethod<
  'azureactivedirectory_b2c',
  { logo_url?: string; login_mechanism_name?: string }
>;

// When true, the method is left out of the normal sign-in screen and only
// offered when an action requires verification.
type OnlyShowForVerificationAttributes = {
  only_show_for_verification?: boolean;
};

export type IDCriiptoMethod = TGenericMethod<
  'criipto',
  { ui_method_name: string } & OnlyShowForVerificationAttributes
>;

export type IDFacebookMethod = TGenericMethod<'facebook', { app_id?: string }>;

export type IDIdAustriaMethod = TGenericMethod<
  'id_austria',
  { ui_method_name: string }
>;

export type IDLookupMethod = TGenericMethod<
  'id_card_lookup',
  {
    card_id: string;
    card_id_placeholder: string;
    card_id_tooltip: string;
    explainer_image_url: string;
    ui_method_name: string;
  }
>;

export type IDKeycloakMethod = TGenericMethod<
  'keycloak',
  { ui_method_name: string; provider: IconNames }
>;

export type IDNemlogInMethod = TGenericMethod<
  'nemlog_in',
  OnlyShowForVerificationAttributes
>;

export type IDOktaMethod = TGenericMethod<'okta', EmployeeSsoAttributes>;

export type IDPublikMethod = TGenericMethod<'publik', { logo_url?: string }>;

export type IDTwodayMethod = TGenericMethod<
  'twoday',
  { ui_method_name: string }
>;

// Methods that carry no method-specific attributes beyond the generic ones.
type TOtherMethodName = Exclude<
  IdMethodName,
  | 'acm'
  | 'auth0'
  | 'azureactivedirectory'
  | 'azureactivedirectory_b2c'
  | 'criipto'
  | 'facebook'
  | 'id_austria'
  | 'id_card_lookup'
  | 'keycloak'
  | 'nemlog_in'
  | 'okta'
  | 'publik'
  | 'twoday'
>;

export type IDOtherMethod = TGenericMethod<TOtherMethodName>;

export type IdMethodData =
  | IDAcmMethod
  | IDAuth0Method
  | IDAzureAdMethod
  | IDAzureAdB2cMethod
  | IDCriiptoMethod
  | IDFacebookMethod
  | IDIdAustriaMethod
  | IDKeycloakMethod
  | IDLookupMethod
  | IDNemlogInMethod
  | IDOktaMethod
  | IDPublikMethod
  | IDTwodayMethod
  | IDOtherMethod;
