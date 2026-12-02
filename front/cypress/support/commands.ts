import 'cypress-file-upload';
import './dnd';
import './form-builder';
import './input-form';
import * as moment from 'moment';
import { IUserUpdate } from '../../app/api/users/types';
import { IUpdatedAppConfigurationProperties } from '../../app/api/app_configuration/types';
import { IProjectAttributes } from '../../app/api/projects/types';
import { ICustomFieldInputType } from '../../app/api/custom_fields/types';
import { IGroup } from '../../app/api/groups/types';
import type { TRule } from '../../app/modules/commercial/smart_groups/components/UserFilterConditions/rules';
import { Multiloc } from '../../app/typings';

import { jwtDecode } from 'jwt-decode';
import { ParticipationMethod, VotingMethod } from '../../app/api/phases/types';
import {
  IPermissionUpdate,
  IPhasePermissionAction,
} from '../../app/api/phase_permissions/types';
import { TReactionMode } from '../../app/api/idea_reactions/types';
import {
  IdeaStatusParticipationMethod,
  IIdeaStatusData,
  InputStatusCode,
} from '../../app/api/idea_statuses/types';
// The API hands out the auth token only in this HttpOnly cookie, and reads it from
// there only. Cypress can still read and set HttpOnly cookies itself.
export const AUTH_COOKIE = 'cl2_auth_token';
// Set and cleared by the API together with the auth cookie, for the front-end to
// read (see AuthToken::Cookie). The helpers below keep both in step, as the API does.
const SIGNED_IN_COOKIE = 'cl2_signed_in';

// Reads the auth token the API set in the response's auth cookie.
export function authTokenFromResponse(response: Cypress.Response<unknown>) {
  const setCookie = response.headers['set-cookie'];
  const lines = Array.isArray(setCookie) ? setCookie : [setCookie ?? ''];
  const prefix = `${AUTH_COOKIE}=`;
  const line = lines.find((cookie) => cookie.startsWith(prefix));
  const token = line?.slice(prefix.length).split(';')[0];
  if (!token) throw new Error(`Response did not set the ${AUTH_COOKIE} cookie`);
  return token;
}

/*
  Removes every cookie named `name` from the browser. There can be more than one:
  cookies with the same name but a different domain (host-only `e2e.front` vs
  `.e2e.front`) coexist, and the browser sends all of them.
*/
function clearCookieEverywhere(
  name: string,
  attemptsLeft = 5
): Cypress.Chainable<null> {
  return cy.getCookie(name, { log: false }).then((cookie) => {
    if (!cookie) return cy.wrap(null, { log: false });
    if (attemptsLeft === 0) {
      throw new Error(`Could not clear the ${name} cookie`);
    }
    return cy
      .clearCookie(name, { domain: cookie.domain, log: false })
      .then(() => clearCookieEverywhere(name, attemptsLeft - 1));
  });
}

// Signs the browser out: removes the auth cookie and the signed-in cookie.
function clearAuthCookie(): Cypress.Chainable<null> {
  return clearCookieEverywhere(AUTH_COOKIE).then(() =>
    clearCookieEverywhere(SIGNED_IN_COOKIE)
  );
}

/*
  Signs the browser in with `jwt`, and sets the signed-in cookie next to it. Like the
  API's own Set-Cookie, the cookies are host-only, so they replace the current ones
  in one step. Don't clear the cookies first: a page that is open would send its
  requests in between without one, get a 401 and act as if the user signed out.
*/
function setAuthCookie(jwt: string) {
  return cy
    .setCookie(AUTH_COOKIE, jwt, {
      httpOnly: true,
      hostOnly: true,
      sameSite: 'lax',
    })
    .then(() =>
      cy.setCookie(SIGNED_IN_COOKIE, 'true', {
        hostOnly: true,
        sameSite: 'lax',
      })
    );
}

/*
  cy.request stores the cookies a response sets in the browser, including the auth
  cookie the API sets when signing someone in. Runs `request` without that side
  effect: afterwards, the browser is signed in as the same user as before (if any).
*/
function preservingAuthCookie<T>(
  request: () => Cypress.Chainable<T>
): Cypress.Chainable<T> {
  return cy.getCookie(AUTH_COOKIE).then((previous) =>
    request().then((result) => {
      if (previous) {
        return setAuthCookie(previous.value).then(() =>
          cy.wrap(result, { log: false })
        );
      }
      return clearAuthCookie().then(() => cy.wrap(result, { log: false }));
    })
  );
}

// Makes an API request as the user the auth token `jwt` belongs to.
function requestAs<T = any>(
  jwt: string,
  options: Partial<Cypress.RequestOptions>
): Cypress.Chainable<Cypress.Response<T>> {
  return preservingAuthCookie(() =>
    setAuthCookie(jwt).then(() => cy.request<T>(options))
  );
}

/*
  Makes an API request as a visitor who isn't signed in, whoever the browser is
  signed in as. Some endpoints, such as confirm_code_email, reject signed-in callers.

  cy.request always sends the browser's cookies, after any Cookie header given here.
  Instead of removing the auth cookie (a page that is open would then act as if the
  user signed out), the request sends an empty auth cookie first: the API uses the
  first cookie of a name, so it sees no token. (Saying the request comes from another
  website doesn't work: the API rejects such requests, see CrossSiteRequestGuard.)
*/
function requestAnonymously<T = any>(
  options: Partial<Cypress.RequestOptions>
): Cypress.Chainable<Cypress.Response<T>> {
  return preservingAuthCookie(() =>
    cy.request<T>({
      ...options,
      headers: { ...options.headers, Cookie: `${AUTH_COOKIE}=` },
    })
  );
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      dataCy: typeof dataCy;
      dockProjectCtaBar: typeof dockProjectCtaBar;
      unregisterServiceWorkers: typeof unregisterServiceWorkers;
      goToLandingPage: typeof goToLandingPage;
      signUp: typeof signUp;
      apiLogin: typeof apiLogin;
      requestAs: typeof requestAs;
      apiCreateManualGroup: typeof apiCreateManualGroup;
      apiAddMembership: typeof apiAddMembership;
      setAdminLoginCookie: typeof setAdminLoginCookie;
      setModeratorLoginCookie: typeof setModeratorLoginCookie;
      setConsentCookie: typeof setConsentCookie;
      setConsentAndAdminLoginCookies: typeof setConsentAndAdminLoginCookies;
      setLoginCookie: typeof setLoginCookie;
      apiSignup: typeof apiSignup;
      apiCreateAdmin: typeof apiCreateAdmin;
      apiUpdateCurrentUser: typeof apiUpdateCurrentUser;
      apiRemoveUser: typeof apiRemoveUser;
      apiGetUsersCount: typeof apiGetUsersCount;
      apiGetSeats: typeof apiGetSeats;
      apiGetAppConfiguration: typeof apiGetAppConfiguration;
      apiGetCommunityMonitorProject: typeof apiGetCommunityMonitorProject;
      logout: typeof logout;
      acceptCookies: typeof acceptCookies;
      getIdeaById: typeof getIdeaById;
      getProjectBySlug: typeof getProjectBySlug;
      getProjectById: typeof getProjectById;
      getTopics: typeof getTopics;
      getUserById: typeof getUserById;
      getAuthUser: typeof getAuthUser;
      getAdminAuthUser: typeof getAdminAuthUser;
      getArea: typeof getArea;
      apiCreateIdea: typeof apiCreateIdea;
      apiRemoveIdea: typeof apiRemoveIdea;
      apiSetIdeaStatus: typeof apiSetIdeaStatus;
      apiReactToIdea: typeof apiReactToIdea;
      apiCreateOfficialFeedbackForIdea: typeof apiCreateOfficialFeedbackForIdea;
      apiAddComment: typeof apiAddComment;
      apiRemoveComment: typeof apiRemoveComment;
      apiCreateProject: typeof apiCreateProject;
      apiEditProject: typeof apiEditProject;
      apiEditPhase: typeof apiEditPhase;
      apiCreateFolder: typeof apiCreateFolder;
      apiSetFolderDescription: typeof apiSetFolderDescription;
      apiRemoveFolder: typeof apiRemoveFolder;
      apiRemoveProject: typeof apiRemoveProject;
      apiRemovePhase: typeof apiRemovePhase;
      apiRemoveCustomPage: typeof apiRemoveCustomPage;
      apiCreateCustomPage: typeof apiCreateCustomPage;
      apiUpdateCustomPage: typeof apiUpdateCustomPage;
      apiRemoveCustomPageLayout: typeof apiRemoveCustomPageLayout;
      apiAddFileToCustomPage: typeof apiAddFileToCustomPage;
      apiDeleteCustomPageFile: typeof apiDeleteCustomPageFile;
      apiGetCustomPageBySlug: typeof apiGetCustomPageBySlug;
      apiAddProjectsToFolder: typeof apiAddProjectsToFolder;
      apiCreatePhase: typeof apiCreatePhase;
      apiCreateCustomField: typeof apiCreateCustomField;
      apiCreateCustomFieldOption: typeof apiCreateCustomFieldOption;
      apiGetUserCustomFields: typeof apiGetUserCustomFields;
      apiRemoveCustomField: typeof apiRemoveCustomField;
      apiAddPoll: typeof apiAddPoll;
      apiCreateCause: typeof apiCreateCause;
      apiVerifyBogus: typeof apiVerifyBogus;
      apiCreateEvent: typeof apiCreateEvent;
      apiAttendEvent: typeof apiAttendEvent;
      apiRemoveEvent: typeof apiRemoveEvent;
      apiCreateReportBuilder: typeof apiCreateReportBuilder;
      apiRemoveReportBuilder: typeof apiRemoveReportBuilder;
      apiRemoveAllReports: typeof apiRemoveAllReports;
      apiSetPhasePermission: typeof apiSetPhasePermission;
      apiGetPhasePermission: typeof apiGetPhasePermission;
      apiOverridePhasePermission: typeof apiOverridePhasePermission;
      intersectsViewport: typeof intersectsViewport;
      notIntersectsViewport: typeof notIntersectsViewport;
      apiGetHomepageLayout: typeof apiGetHomepageLayout;
      apiUpdateHomepageLayout: typeof apiUpdateHomepageLayout;
      apiUpdateProjectPageLayout: typeof apiUpdateProjectPageLayout;
      apiUpdateCustomPageLayout: typeof apiUpdateCustomPageLayout;
      apiUpdateFolderLayout: typeof apiUpdateFolderLayout;
      apiCreateArea: typeof apiCreateArea;
      apiRemoveArea: typeof apiRemoveArea;
      apiSetProjectAreas: typeof apiSetProjectAreas;
      apiUpdateAppConfiguration: typeof apiUpdateAppConfiguration;
      clickLocaleSwitcherAndType: typeof clickLocaleSwitcherAndType;
      apiCreateSmartGroup: typeof apiCreateSmartGroup;
      apiCreateSmartGroupCustomField: typeof apiCreateSmartGroupCustomField;
      apiRemoveSmartGroup: typeof apiRemoveSmartGroup;
      apiUpdatePermissionCustomField: typeof apiUpdatePermissionCustomField;
      apiCreateSurveyQuestions: typeof apiCreateSurveyQuestions;
      apiUpdateUserCustomFields: typeof apiUpdateUserCustomFields;
      apiCreateSurveyResponse: typeof apiCreateSurveyResponse;
      uploadSurveyImageQuestionImage: typeof uploadSurveyImageQuestionImage;
      apiGetSurveyFields: typeof apiGetSurveyFields;
      uploadProjectFolderImage: typeof uploadProjectFolderImage;
      uploadProjectImage: typeof uploadProjectImage;
      apiCreateModeratorForProject: typeof apiCreateModeratorForProject;
      apiCreateModeratorForFolder: typeof apiCreateModeratorForFolder;
      apiCreateNativeSurveyPhase: typeof apiCreateNativeSurveyPhase;
      createProjectWithNativeSurveyPhase: typeof createProjectWithNativeSurveyPhase;
      createProjectWithIdeationPhase: typeof createProjectWithIdeationPhase;
      addItemToFormBuilder(
        toolboxSelector: string
      ): Chainable<JQuery<HTMLElement>>;
      dragToolboxItemTo(
        toolboxSelector: string,
        targetSelector: string
      ): Chainable<JQuery<HTMLElement>>;
      clickInputFormPageButton(
        dataCy: 'e2e-next-page' | 'e2e-submit-form'
      ): Chainable<JQuery<HTMLElement>>;
      selectReactSelectOption: typeof selectReactSelectOption;
      apiCreateInputTopic: typeof apiCreateInputTopic;
      deleteEventAttendances: typeof deleteEventAttendances;
      apiRemoveIdeas: typeof apiRemoveIdeas;
      apiRequestProjectReview: typeof apiRequestProjectReview;
    }
  }
}

export function randomString(length = 15) {
  let text = '';
  const possible = 'abcdefghijklmnopqrstuvwxyz0123456789';

  // tslint:disable-next-line
  for (let i = 0; i < length; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }

  return text;
}

export function randomEmail() {
  return `${Math.random()
    .toString(36)
    .substr(2, 12)
    .toLowerCase()}@${Math.random()
    .toString(36)
    .substr(2, 12)
    .toLowerCase()}.com`;
}

export function randomPhoneNumber() {
  // Belgian mobile number, matching the seeded platform country: the phone input
  // pre-selects that country, so the user only types the national part while the
  // API still needs the full E.164 number.
  const operatorDigit = Math.floor(Math.random() * 5) + 5;
  const subscriberDigits = String(
    Math.floor(Math.random() * 10000000)
  ).padStart(7, '0');
  const national = `4${operatorDigit}${subscriberDigits}`;

  return { national, e164: `+32${national}` };
}

// Picks today in the redesigned phase date picker, then closes its calendar.
export function pickTodayInPhaseDatePicker() {
  cy.get('.e2e-date-phase-picker-input button').first().click();
  // The calendar opens on the month the previous phase ends in. When that is
  // last month, today only shows there as a disabled day of the next month.
  const today =
    '[role="dialog"] [role="grid"] [data-today]:not([data-outside-month])';
  cy.get('[role="dialog"] [role="grid"]').then(($grid) => {
    if ($grid.find('[data-today]:not([data-outside-month])').length === 0) {
      cy.get('[role="dialog"] button[aria-label="Next"]').click();
    }
  });
  cy.get(today).click();
  // The pressed day keeps focus, so Escape reaches the calendar popover.
  // Typing into the dialog instead would first click it, pressing another day.
  cy.focused().should('have.attr', 'role', 'button').type('{esc}');
  cy.get('[role="dialog"] [role="grid"]').should('not.exist');
}

function unregisterServiceWorkers() {
  if (navigator.serviceWorker) {
    navigator.serviceWorker.getRegistrations().then((registrations) => {
      registrations.forEach((registration) => {
        registration.unregister();
      });
    });
  }
}

function goToLandingPage() {
  cy.visit('/');
}

function signUp() {
  cy.goToLandingPage();
  cy.get('#e2e-navbar-login-menu-item').click();
  cy.get('#e2e-goto-signup').click();
  cy.get('#e2e-sign-up-container');
  cy.get('#e2e-sign-up-email-password-container');

  const firstName = randomString();
  const lastName = randomString();
  const email = randomEmail();
  const password = randomString();

  cy.get('#firstName').type(firstName);
  cy.get('#lastName').type(lastName);
  cy.get('#email').type(email);
  cy.get('#password').type(password);
  cy.get('.e2e-terms-and-conditions .e2e-checkbox').click();
  cy.get('.e2e-privacy-checkbox .e2e-checkbox').click();
  cy.get('#e2e-signup-password-submit-button').wait(500).click().wait(500);

  cy.get('#e2e-confirmation-code-input').type('123456');
  cy.get('#e2e-confirmation-button').click();

  cy.get('.e2e-signup-success-close-button').wait(500).click();
}

// Gets an auth token for the user, as `body.jwt`, without signing the browser in.
function apiLogin(
  email: string,
  password: string
): Cypress.Chainable<Cypress.Response<any>> {
  return preservingAuthCookie(() =>
    cy.request({
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: 'web_api/v1/user_token',
      body: {
        auth: {
          email,
          password,
        },
      },
    })
  ).then((response) => ({
    ...response,
    body: { jwt: authTokenFromResponse(response) },
  }));
}

function setLoginCookie(email: string, password: string) {
  return cy.apiLogin(email, password).then((res) => {
    setAuthCookie(res.body.jwt);
  });
}

function setAdminLoginCookie() {
  cy.setLoginCookie('admin@govocal.com', 'democracy2.0');
  cy.setConsentCookie();
}

function setModeratorLoginCookie() {
  cy.setLoginCookie('moderator@govocal.com', 'democracy2.0');
}

function setConsentCookie() {
  cy.setCookie(
    'cl2_consent',
    '{%22analytics%22:true%2C%22advertising%22:true%2C%22functional%22:true%2C%22savedChoices%22:{%22google_tag_manager%22:true%2C%22matomo%22:true%2C%22intercom%22:true%2C%22segment%22:true}}'
  );
}

function setConsentAndAdminLoginCookies() {
  cy.setConsentCookie();
  cy.setAdminLoginCookie();
}

// Creates the account as a visitor would, even when the browser is signed in.
function emailSignup(email: string) {
  return requestAnonymously({
    headers: {
      'Content-Type': 'application/json',
    },
    method: 'POST',
    url: 'web_api/v1/users',
    body: {
      user: {
        email,
        locale: 'en',
      },
    },
  });
}

/*
  Confirms the email, without signing the browser in. The endpoint rejects signed-in
  callers, so the request is made as a visitor even when the browser is signed in.
*/
function emailConfirmation(
  email: string
): Cypress.Chainable<Cypress.Response<unknown>> {
  return requestAnonymously({
    headers: {
      'Content-Type': 'application/json',
    },
    method: 'POST',
    url: 'web_api/v1/user/confirm_code_email',
    body: {
      confirmation: { email, code: '123456' },
    },
  });
}

function updateProfile(
  id: string,
  jwt: string,
  attributes: Record<string, any>
) {
  return requestAs(jwt, {
    headers: {
      'Content-Type': 'application/json',
    },
    method: 'PATCH',
    url: `web_api/v1/users/${id}`,
    body: {
      user: attributes,
    },
  });
}

function apiSignup(
  first_name: string,
  last_name: string,
  email: string,
  password: string
) {
  return emailSignup(email).then((response) => {
    const id = response.body.data.id;
    return emailConfirmation(email).then((emailConfirmationResponse) => {
      const jwt = authTokenFromResponse(emailConfirmationResponse);

      return updateProfile(id, jwt, {
        first_name,
        last_name,
        password,
      }).then((res: any) => {
        res._jwt = jwt;
        return res;
      });
    });
  });
}

function apiCreateAdmin(
  firstName: string,
  lastName: string,
  email: string,
  password: string
) {
  /*
  IMPORTANT: at the time of writing, this does not increase additional_admins_number in appConfig correctly,
  so it's important to remove admins after creating them in order to not influence other tests.
  */
  return cy
    .apiSignup(firstName, lastName, email, password)
    .then((outerResponse) => {
      return cy
        .apiLogin('admin@govocal.com', 'democracy2.0')
        .then((response) => {
          const adminJwt = response.body.jwt;
          return updateProfile(outerResponse.body.data.id, adminJwt, {
            roles: [{ type: 'admin' }],
          });
        });
    });
}

function apiUpdateCurrentUser(attrs: IUserUpdate) {
  cy.getCookie(AUTH_COOKIE).then((cookie) => {
    if (!cookie) {
      return;
    }
    const jwt = cookie.value;
    const userId = jwtDecode<{ sub: string }>(jwt).sub;

    return requestAs(jwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'PATCH',
      url: `web_api/v1/users/${userId}`,
      body: {
        user: attrs,
      },
    });
  });
}

function apiUpdateUserCustomFields(
  email: string,
  password: string,
  custom_field_values: Record<string, any>,
  jwt?: any
) {
  const makeRequest = (jwt: any) => {
    const userId = jwtDecode<{ sub: string }>(jwt).sub;

    return requestAs(jwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'PATCH',
      url: `web_api/v1/users/${userId}`,
      body: {
        user: {
          custom_field_values,
        },
      },
    });
  };

  if (jwt) {
    return makeRequest(jwt);
  } else {
    return cy.apiLogin(email, password).then((response) => {
      const jwt = response.body.jwt;

      return makeRequest(jwt);
    });
  }
}

function apiRemoveUser(userId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'DELETE',
      url: `web_api/v1/users/${userId}`,
    });
  });
}

function apiGetUsersCount() {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'GET',
      url: `web_api/v1/stats/users_count`,
    });
  });
}

function apiGetSeats() {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'GET',
      url: `web_api/v1/users/seats`,
    });
  });
}

function apiGetAppConfiguration() {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'GET',
      url: `web_api/v1/app_configuration`,
    });
  });
}

function apiGetCommunityMonitorProject() {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'GET',
      url: `web_api/v1/projects/community_monitor`,
    });
  });
}

function apiCreateModeratorForProject({
  firstName,
  lastName,
  email,
  password,
  projectId,
}: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  projectId: string;
}) {
  return cy.apiSignup(firstName, lastName, email, password).then((response) => {
    const userId = response.body.data.id;
    return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
      const adminJwt = response.body.jwt;

      return requestAs(adminJwt, {
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
        url: `web_api/v1/projects/${projectId}/moderators`,
        body: {
          moderator: {
            user_id: userId,
          },
        },
      });
    });
  });
}

function apiCreateModeratorForFolder({
  firstName,
  lastName,
  email,
  password,
  folderId,
}: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  folderId: string;
}) {
  return cy.apiSignup(firstName, lastName, email, password).then((response) => {
    const userId = response.body.data.id;
    return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
      const adminJwt = response.body.jwt;

      return requestAs(adminJwt, {
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
        url: `web_api/v1/project_folders/${folderId}/moderators`,
        body: {
          moderator: {
            user_id: userId,
          },
        },
      });
    });
  });
}

function logout() {
  cy.clearCookies();
  cy.reload();
}

function acceptCookies() {
  cy.dataCy('e2e-accept-cookies-btn').should('be.visible').click();
  cy.wait(200);
}

function getIdeaById(ideaId: string) {
  return cy.request({
    headers: {
      'Content-Type': 'application/json',
    },
    method: 'GET',
    url: `web_api/v1/ideas/${ideaId}`,
  });
}

function getProjectBySlug(projectSlug: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'GET',
      url: `web_api/v1/projects/by_slug/${projectSlug}`,
    });
  });
}

function getProjectById(projectId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'GET',
      url: `web_api/v1/projects/${projectId}`,
    });
  });
}

function getTopics({ excludeCode }: { excludeCode?: string }) {
  return cy.request({
    headers: {
      'Content-Type': 'application/json',
    },
    method: 'GET',
    url: `web_api/v1/topics?exclude_code=${excludeCode}`,
  });
}

// The user the browser is signed in as: cy.request sends the browser's auth cookie.
function getAuthUser() {
  return cy.request({
    headers: {
      'Content-Type': 'application/json',
    },
    method: 'GET',
    url: 'web_api/v1/users/me',
  });
}

function getAdminAuthUser() {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'GET',
      url: 'web_api/v1/users/me',
    });
  });
}

function getArea(areaId: string) {
  return cy.request({
    headers: {
      'Content-Type': 'application/json',
    },
    method: 'GET',
    url: `web_api/v1/areas/${areaId}`,
  });
}

function getUserById(userId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'GET',
      url: `web_api/v1/users/${userId}`,
    });
  });
}

type InputTopicType = {
  projectId: string;
  title: string;
  description?: string;
  icon?: string;
  parentId?: string;
};

function apiCreateInputTopic({
  projectId,
  title,
  description,
  icon,
  parentId,
}: InputTopicType) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/projects/${projectId}/input_topics`,
      body: {
        input_topic: {
          title_multiloc: {
            en: title,
            'nl-BE': title,
          },
          description_multiloc: {
            en: description || '',
            'nl-BE': description || '',
          },
          icon: icon || null,
          parent_id: parentId,
        },
      },
    });
  });
}

type IdeaType = {
  phaseId: string;
  ideaTitle: string;
  ideaContent: string;
  locationGeoJSON?: { type: string; coordinates: number[] };
  locationDescription?: string;
  jwt?: string;
  budget?: number;
  anonymous?: boolean;
  topicIds?: string[];
  customFieldValues?: Record<string, unknown>;
};

function apiCreateIdea({
  phaseId,
  ideaTitle,
  ideaContent,
  locationGeoJSON,
  locationDescription,
  jwt,
  budget,
  anonymous,
  topicIds,
  customFieldValues,
}: IdeaType) {
  const doRequest = (jwt: string) =>
    requestAs(jwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/phases/${phaseId}/inputs`,
      body: {
        idea: {
          publication_status: 'published',
          title_multiloc: {
            en: ideaTitle,
            'nl-BE': ideaTitle,
          },
          body_multiloc: {
            en: ideaContent,
            'nl-BE': ideaContent,
          },
          location_point_geojson: locationGeoJSON,
          location_description: locationDescription,
          budget,
          anonymous,
          topic_ids: topicIds,
          ...customFieldValues,
        },
      },
    });

  if (jwt) {
    return doRequest(jwt);
  }

  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;
    return doRequest(adminJwt);
  });
}

function apiRemoveIdea(ideaId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'DELETE',
      url: `web_api/v1/ideas/${ideaId}`,
    });
  });
}

// Only statuses that `can_manually_transition_to?` are accepted by the API;
// `threshold_reached` and `expired` are reached by the automated transitions only.
function apiSetIdeaStatus({
  ideaId,
  statusCode,
  participationMethod,
}: {
  ideaId: string;
  statusCode: InputStatusCode;
  participationMethod: IdeaStatusParticipationMethod;
}) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return cy
      .requestAs(adminJwt, {
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'GET',
        url: `web_api/v1/idea_statuses?participation_method=${participationMethod}`,
      })
      .then((statuses) => {
        const status = statuses.body.data.find(
          (ideaStatus: IIdeaStatusData) =>
            ideaStatus.attributes.code === statusCode
        );

        return requestAs(adminJwt, {
          headers: {
            'Content-Type': 'application/json',
          },
          method: 'PATCH',
          url: `web_api/v1/ideas/${ideaId}`,
          body: { idea: { idea_status_id: status.id } },
        });
      });
  });
}

function apiReactToIdea(
  email: string,
  password: string,
  ideaId: string,
  mode: TReactionMode | 'neutral'
) {
  return cy.apiLogin(email, password).then((response) => {
    const jwt = response.body.jwt;

    return requestAs(jwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/ideas/${ideaId}/reactions`,
      body: {
        reaction: {
          mode,
        },
      },
    });
  });
}

function apiCreateOfficialFeedbackForIdea(
  ideaId: string,
  officialFeedbackContent: string,
  officialFeedbackAuthor: string
) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/ideas/${ideaId}/official_feedback`,
      body: {
        official_feedback: {
          body_multiloc: {
            en: officialFeedbackContent,
            'nl-BE': officialFeedbackContent,
          },
          author_multiloc: {
            en: officialFeedbackAuthor,
            'nl-BE': officialFeedbackAuthor,
          },
        },
      },
    });
  });
}

function apiAddComment(
  postId: string,
  commentContent: string,
  commentParentId?: string,
  jwt?: string
) {
  if (jwt) {
    return requestAs(jwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/ideas/${postId}/comments`,
      body: {
        comment: {
          body_multiloc: {
            en: commentContent,
            'nl-BE': commentContent,
          },
          parent_id: commentParentId,
        },
      },
    });
  } else {
    return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
      const adminJwt = response.body.jwt;

      return requestAs(adminJwt, {
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
        url: `web_api/v1/ideas/${postId}/comments`,
        body: {
          comment: {
            body_multiloc: {
              en: commentContent,
              'nl-BE': commentContent,
            },
            parent_id: commentParentId,
          },
        },
      });
    });
  }
}

function apiRemoveComment(commentId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/comments/${commentId}/mark_as_deleted`,
      body: {
        comment: {
          reason_code: 'irrelevant',
        },
      },
    });
  });
}

function apiCreateProject({
  title,
  descriptionPreview,
  publicationStatus = 'published',
  assigneeId,
  visibleTo,
  folderId,
}: {
  title: string;
  descriptionPreview?: string;
  publicationStatus?: IProjectAttributes['publication_status'];
  assigneeId?: string;
  visibleTo?: IProjectAttributes['visible_to'];
  folderId?: string;
}) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: 'web_api/v1/projects',
      body: {
        project: {
          admin_publication_attributes: {
            publication_status: publicationStatus,
          },
          title_multiloc: {
            en: title,
            'nl-BE': title,
            'nl-NL': title,
            'fr-BE': title,
          },
          description_preview_multiloc: {
            en: descriptionPreview,
            'nl-BE': descriptionPreview,
          },
          default_assignee_id: assigneeId,
          visible_to: visibleTo,
          folder_id: folderId,
        },
      },
    });
  });
}

// apiEditPhase can be extended with other phase attributes as needed.
function apiEditPhase({
  phaseId,
  submission_enabled,
  user_fields_in_form,
  placement_type,
}: {
  phaseId: string;
  submission_enabled?: boolean;
  user_fields_in_form?: boolean;
  placement_type?: 'on_timeline' | 'standalone';
}) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'PATCH',
      url: `web_api/v1/phases/${phaseId}`,
      body: {
        phase: {
          submission_enabled,
          user_fields_in_form,
          placement_type,
        },
      },
    });
  });
}

function apiEditProject({
  projectId,
  title,
  descriptionPreview,
  publicationStatus = 'published',
  assigneeId,
  submission_enabled,
}: {
  projectId: string;
  title?: string;
  descriptionPreview?: string;
  publicationStatus?: IProjectAttributes['publication_status'];
  assigneeId?: string;
  surveyUrl?: string;
  votingMaxTotal?: number;
  submission_enabled?: boolean;
  surveyService?: 'typeform' | 'survey_monkey' | 'google_forms';
}) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'PATCH',
      url: `web_api/v1/projects/${projectId}`,
      body: {
        project: {
          ...(publicationStatus && {
            admin_publication_attributes: {
              publication_status: publicationStatus,
            },
            submission_enabled,
          }),
          ...(title && {
            title_multiloc: {
              en: title,
              'nl-BE': title,
            },
          }),
          ...(descriptionPreview && {
            description_preview_multiloc: {
              en: descriptionPreview,
              'nl-BE': descriptionPreview,
            },
          }),
          ...(submission_enabled && {
            submission_enabled,
          }),
          ...(assigneeId && { default_assignee_id: assigneeId }),
        },
      },
    });
  });
}

// Authors a folder's description in the Content Builder, where folder descriptions live.
// Replaces the description text of the folder's default layout, keeping its other widgets.
function apiSetFolderDescription(folderId: string, description: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const authHeaders = {
      'Content-Type': 'application/json',
    };
    const layoutPath = `web_api/v1/project_folders/${folderId}/content_builder_layouts/project_folder_description`;

    return cy
      .requestAs(response.body.jwt, {
        headers: authHeaders,
        method: 'GET',
        url: layoutPath,
      })
      .then((layout) => {
        const craftjs = layout.body.data.attributes.craftjs_json;
        const textId = Object.keys(craftjs).find(
          (id) => craftjs[id]?.type?.resolvedName === 'TextMultiloc'
        );
        if (!textId) {
          throw new Error(`folder ${folderId} has no description text widget`);
        }
        craftjs[textId].props.text = {
          en: `<p>${description}</p>`,
          'nl-BE': `<p>${description}</p>`,
          'nl-NL': `<p>${description}</p>`,
          'fr-BE': `<p>${description}</p>`,
        };

        return requestAs(response.body.jwt, {
          headers: authHeaders,
          method: 'POST',
          url: `${layoutPath}/upsert`,
          body: {
            content_builder_layout: { enabled: true, craftjs_json: craftjs },
          },
        });
      });
  });
}

function apiCreateFolder({
  title,
  descriptionPreview = randomString(),
  publicationStatus = 'published',
  spaceId,
}: {
  title: string;
  descriptionPreview?: string;
  publicationStatus?: 'draft' | 'published' | 'archived';
  spaceId?: string;
}) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: 'web_api/v1/project_folders',
      body: {
        project_folder: {
          admin_publication_attributes: {
            publication_status: publicationStatus,
          },
          title_multiloc: {
            en: title,
            'nl-BE': title,
            'nl-NL': title,
            'fr-BE': title,
          },
          description_preview_multiloc: {
            en: descriptionPreview,
            'nl-BE': descriptionPreview,
            'nl-NL': descriptionPreview,
            'fr-BE': descriptionPreview,
          },
          space_id: spaceId,
        },
      },
    });
  });
}

function apiAddProjectsToFolder(projectIds: string[], folderId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    projectIds.map((projectId) => {
      requestAs(adminJwt, {
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'PATCH',
        url: `web_api/v1/projects/${projectId}`,
        body: { project: { folder_id: folderId } },
      });
    });
  });
}
function apiRemoveProject(projectId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'DELETE',
      url: `web_api/v1/projects/${projectId}`,
    });
  });
}

function apiRemovePhase(phaseId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'DELETE',
      url: `web_api/v1/phases/${phaseId}`,
    });
  });
}

function apiRemoveEvent(eventId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'DELETE',
      url: `web_api/v1/events/${eventId}`,
    });
  });
}

function apiRemoveFolder(folderId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'DELETE',
      url: `web_api/v1/project_folders/${folderId}`,
    });
  });
}

function apiCreateCustomPage(title: string, projectId?: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/static_pages`,
      body: {
        static_page: {
          projects_filter_type: 'no_filter',
          topic_ids: [],
          title_multiloc: {
            en: title,
            'nl-BE': title,
            'nl-NL': title,
            'fr-BE': title,
          },
          ...(projectId && { project_id: projectId }),
        },
      },
    });
  });
}
function apiRemoveCustomPage(customPageId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'DELETE',
      url: `web_api/v1/static_pages/${customPageId}`,
    });
  });
}

function apiRemoveCustomPageLayout(customPageId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'DELETE',
      url: `web_api/v1/static_pages/${customPageId}/content_builder_layouts/custom_page`,
    });
  });
}

function apiUpdateCustomPage(
  customPageId: string,
  attributes: Record<string, unknown>
) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'PATCH',
      url: `web_api/v1/static_pages/${customPageId}`,
      body: { static_page: attributes },
    });
  });
}

// `fixture` is a filename under cypress/fixtures, read as base64.
function apiAddFileToCustomPage(
  customPageId: string,
  name: string,
  fixture: string
) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return cy.fixture(fixture, 'base64').then((content) =>
      requestAs(adminJwt, {
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
        url: `web_api/v1/static_pages/${customPageId}/files`,
        body: {
          file: { name, file: `data:application/pdf;base64,${content}` },
        },
      })
    );
  });
}

// Deletes the attachment's file from the file library, which deletes the attachment too.
function apiDeleteCustomPageFile(attachmentId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      method: 'GET',
      url: `web_api/v1/file_attachments/${attachmentId}`,
    }).then((attachment) =>
      requestAs(adminJwt, {
        method: 'DELETE',
        url: `web_api/v1/files/${attachment.body.data.relationships.file.data.id}`,
      })
    );
  });
}

function apiGetCustomPageBySlug(slug: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'GET',
      url: `web_api/v1/static_pages/by_slug/${slug}`,
    });
  });
}

function apiAddPoll(
  phaseId: string,
  questions: { title: string; type: 'single_option' | 'multiple_options' }[],
  options: string[][]
) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    questions.forEach((question, index) => {
      requestAs(adminJwt, {
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'POST',
        url: 'web_api/v1/poll_questions',
        body: {
          phase_id: phaseId,
          title_multiloc: { en: question.title },
          question_type: question.type,
          max_options: question.type === 'single_option' ? null : '2',
        },
      }).then((question) => {
        options[index].forEach((option) => {
          requestAs(adminJwt, {
            headers: {
              'Content-Type': 'application/json',
            },
            method: 'POST',
            url: `web_api/v1/poll_questions/${question.body.data.id}/poll_options`,
            body: {
              title_multiloc: { en: option },
            },
          });
        });
      });
    });
  });
}

function apiCreateCause(phaseId: string, title: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: 'web_api/v1/causes',
      body: {
        cause: {
          phase_id: phaseId,
          title_multiloc: { en: title },
          description_multiloc: { en: title },
        },
      },
    });
  });
}

function apiCreatePhase({
  projectId,
  title,
  startAt,
  endAt,
  participationMethod,
  canPost,
  canReact,
  canComment,
  description,
  surveyUrl,
  surveyService,
  documentAnnotationUrl,
  votingMaxTotal,
  allow_anonymous_participation,
  allow_multiple_responses,
  votingMethod,
  votingMaxVotesPerIdea,
  votingMinTotal,
  nativeSurveyButtonMultiloc,
  nativeSurveyTitleMultiloc,
  presentation_mode,
  reacting_dislike_enabled,
  reactingThreshold,
  expireDaysLimit,
  available_views = ['card', 'map'],
  placementType,
}: {
  projectId: string;
  title: string;
  startAt: string;
  endAt?: string;
  participationMethod: ParticipationMethod;
  canPost?: boolean;
  canReact?: boolean;
  canComment?: boolean;
  description?: string;
  surveyUrl?: string;
  surveyService?: 'typeform' | 'survey_monkey' | 'google_forms';
  documentAnnotationUrl?: string;
  presentation_mode?: 'card' | 'map' | 'feed';
  available_views?: ('card' | 'map' | 'feed')[];
  votingMaxTotal?: number;
  allow_anonymous_participation?: boolean;
  allow_multiple_responses?: boolean;
  votingMethod?: VotingMethod;
  votingMaxVotesPerIdea?: number;
  votingMinTotal?: number;
  nativeSurveyButtonMultiloc?: Multiloc;
  nativeSurveyTitleMultiloc?: Multiloc;
  reacting_dislike_enabled?: boolean;
  reactingThreshold?: number;
  expireDaysLimit?: number;
  placementType?: 'on_timeline' | 'standalone';
}) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/projects/${projectId}/phases`,
      body: {
        phase: {
          start_at: startAt,
          end_at: endAt,
          title_multiloc: {
            en: title,
            'nl-BE': title,
          },
          participation_method: participationMethod,
          voting_method: votingMethod,
          submission_enabled: canPost,
          reacting_enabled: canReact,
          reacting_threshold: reactingThreshold,
          expire_days_limit: expireDaysLimit,
          commenting_enabled: canComment,
          presentation_mode,
          available_views,
          description_multiloc: { en: description },
          survey_embed_url: surveyUrl,
          survey_service: surveyService,
          document_annotation_embed_url: documentAnnotationUrl,
          voting_max_total: votingMaxTotal,
          allow_anonymous_participation: allow_anonymous_participation,
          allow_multiple_responses: allow_multiple_responses,
          voting_max_votes_per_idea: votingMaxVotesPerIdea,
          voting_min_total: votingMinTotal,
          native_survey_button_multiloc: nativeSurveyButtonMultiloc,
          native_survey_title_multiloc: nativeSurveyTitleMultiloc,
          reacting_dislike_enabled,
          placement_type: placementType,
        },
      },
    });
  });
}

function apiCreateCustomField(
  fieldName: string,
  required: boolean,
  input_type = 'text'
) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: 'web_api/v1/users/custom_fields',
      body: {
        custom_field: {
          // this should be false! otherwise,
          // these fields will be added to the global sign up flow
          // and tests will start failing
          enabled: false,
          required,
          input_type,
          title_multiloc: {
            en: fieldName,
            'nl-BE': fieldName,
          },
        },
      },
    });
  });
}

function apiCreateCustomFieldOption(optionName: string, customFieldId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/custom_fields/${customFieldId}/custom_field_options`,
      body: {
        title_multiloc: {
          en: optionName,
          'nl-BE': optionName,
        },
      },
    });
  });
}

function apiGetUserCustomFields() {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'GET',
      url: 'web_api/v1/users/custom_fields',
    });
  });
}

function apiRemoveCustomField(fieldId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'DELETE',
      url: `web_api/v1/users/custom_fields/${fieldId}`,
    });
  });
}

function apiVerifyBogus(jwt: string, error?: string) {
  return requestAs(jwt, {
    headers: {
      'Content-Type': 'application/json',
    },
    method: 'POST',
    url: 'web_api/v1/id_methods/bogus/verification',
    body: {
      verification: {
        desired_error: error || '',
      },
    },
  });
}

function apiAttendEvent(eventId: string, jwt: string) {
  return requestAs(jwt, {
    headers: {
      'Content-Type': 'application/json',
    },
    method: 'POST',
    url: `web_api/v1/events/${eventId}/attendances`,
  });
}

function apiCreateEvent({
  projectId,
  title,
  description,
  includeLocation,
  location,
  startDate,
  endDate,
  onlineLink,
  maximumAttendees,
}: {
  projectId: string;
  title: string;
  description: string;
  location: string;
  startDate: Date;
  endDate: Date;
  includeLocation?: boolean;
  onlineLink?: string;
  maximumAttendees?: number;
}) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/projects/${projectId}/events`,
      body: {
        event: {
          project_id: projectId,
          title_multiloc: {
            en: title,
            'nl-BE': title,
          },
          description_multiloc: {
            en: description,
            'nl-BE': description,
          },
          address_1: location,
          location_point_geojson: includeLocation
            ? {
                type: 'Point',
                coordinates: [4.418731568531502, 50.86899604801978],
              }
            : undefined,
          start_at: startDate.toJSON(),
          end_at: endDate.toJSON(),
          online_link: onlineLink,
          maximum_attendees: maximumAttendees,
        },
      },
    });
  });
}

function apiCreateReportBuilder(phaseId?: string, visible: boolean = true) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: 'web_api/v1/reports',
      body: {
        report: {
          name: phaseId ? undefined : randomString(),
          phase_id: phaseId,
          visible: phaseId ? visible : undefined,
        },
      },
    });
  });
}

function removeReport(reportId: string, jwt: any) {
  return requestAs(jwt, {
    headers: {
      'Content-Type': 'application/json',
    },
    method: 'DELETE',
    url: `web_api/v1/reports/${reportId}`,
  });
}

function apiRemoveReportBuilder(reportId?: string, jwt?: any) {
  if (!reportId) return;

  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return removeReport(reportId, jwt || adminJwt);
  });
}

function apiRemoveAllReports() {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return cy
      .requestAs(adminJwt, {
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'GET',
        url: 'web_api/v1/reports',
      })
      .then((response) => {
        return Promise.all(
          response.body.data.map((report: any) =>
            removeReport(report.id, adminJwt)
          )
        );
      });
  });
}

type ApiSetPermissionTypeProps = {
  phaseId: string;
  // Rails auto-wraps flat scalar attributes in `permission`, but array
  // attributes like group_ids only arrive when wrapped explicitly.
  permissionBody?:
    | Partial<IPermissionUpdate>
    | { permission: Partial<IPermissionUpdate> };
  action: IPhasePermissionAction;
};
// A phase action has no permission of its own until it is overridden: until
// then it follows the global 'visiting' permission and there is nothing to
// PATCH. Overriding is idempotent, so this can be called unconditionally.
function apiOverridePhasePermission({
  phaseId,
  action,
}: {
  phaseId: string;
  action: IPhasePermissionAction;
}) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'PATCH',
      url: `web_api/v1/phases/${phaseId}/permissions/${action}/override`,
    });
  });
}

function apiSetPhasePermission({
  phaseId,
  permissionBody,
  action,
}: ApiSetPermissionTypeProps) {
  return cy
    .apiOverridePhasePermission({ phaseId, action })
    .then(() => cy.apiLogin('admin@govocal.com', 'democracy2.0'))
    .then((response) => {
      const adminJwt = response.body.jwt;

      return requestAs(adminJwt, {
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'PATCH',
        url: `web_api/v1/phases/${phaseId}/permissions/${action}`,
        body: permissionBody,
      });
    });
}

function apiGetPhasePermission({ phaseId, action }: ApiSetPermissionTypeProps) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'GET',
      url: `web_api/v1/phases/${phaseId}/permissions/${action}`,
    });
  });
}

function apiUpdatePermissionCustomField(
  permissionId: string,
  action: IPhasePermissionAction,
  custom_field_id: string
) {}

function apiCreateManualGroup({ title }: { title: Multiloc }) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs<IGroup>(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: 'web_api/v1/groups',
      body: {
        group: {
          title_multiloc: title,
          membership_type: 'manual',
        },
      },
    });
  });
}

function apiAddMembership({
  userId,
  groupId,
}: {
  userId: string;
  groupId: string;
}) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/groups/${groupId}/memberships`,
      body: {
        membership: {
          user_id: userId,
        },
      },
    });
  });
}

function apiUpdateAppConfiguration(
  updatedAttributes: IUpdatedAppConfigurationProperties
) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'PATCH',
      url: `web_api/v1/app_configuration/`,
      body: {
        app_configuration: updatedAttributes,
      },
    });
  });
}

// Fills a multiloc field in every locale of the tenant, through its locale switcher.
// Pass `field` on forms holding more than one multiloc field: the switcher and the
// input are then looked up inside that field instead of page-wide. `input` is a
// selector within it ('input', 'textarea', '.ql-editor', …).
function clickLocaleSwitcherAndType(
  text: string,
  field?: { container: string; input: string }
) {
  if (!field) {
    cy.wait(1000);
    cy.get('.e2e-localeswitcher').each((button) => {
      cy.wrap(button).click();
      cy.get('#title_multiloc').clear().type(text);
    });
    return;
  }

  cy.get(`${field.container} .e2e-localeswitcher`).each((button) => {
    cy.wrap(button).click();
    cy.wrap(button).should('have.class', 'selected');
    cy.get(field.container).find(field.input).first().clear().type(text);
    cy.wrap(button).find('div').should('have.class', 'notEmpty');
  });
}

function apiGetHomepageLayout() {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'GET',
      url: `web_api/v1/home_pages/content_builder_layouts/homepage`,
    });
  });
}
function apiUpdateHomepageLayout({
  craftjs_json,
}: {
  craftjs_json: Record<string, any>;
}) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/home_pages/content_builder_layouts/homepage/upsert`,
      body: {
        content_builder_layout: {
          enabled: true,
          craftjs_json,
        },
      },
    });
  });
}

function apiRemoveArea(areaId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'DELETE',
      url: `web_api/v1/areas/${areaId}`,
    });
  });
}

function apiCreateArea(title: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: 'web_api/v1/areas',
      body: {
        area: {
          title_multiloc: { en: title, 'nl-BE': title },
          description_multiloc: { en: title, 'nl-BE': title },
        },
      },
    });
  });
}

function apiSetProjectAreas(projectId: string, areaIds: string[]) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'PATCH',
      url: `web_api/v1/projects/${projectId}`,
      body: { project: { area_ids: areaIds } },
    });
  });
}

function apiUpdateProjectPageLayout(
  projectId: string,
  craftjs_json: Record<string, unknown>
) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/projects/${projectId}/content_builder_layouts/project_page/upsert`,
      body: {
        content_builder_layout: {
          enabled: true,
          craftjs_json,
        },
      },
    });
  });
}

function apiUpdateCustomPageLayout(
  customPageId: string,
  craftjs_json: Record<string, unknown>
) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/static_pages/${customPageId}/content_builder_layouts/custom_page/upsert`,
      body: {
        content_builder_layout: {
          enabled: true,
          craftjs_json,
        },
      },
    });
  });
}

function apiUpdateFolderLayout(
  folderId: string,
  craftjs_json: Record<string, unknown>
) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/project_folders/${folderId}/content_builder_layouts/project_folder_description/upsert`,
      body: {
        content_builder_layout: {
          enabled: true,
          craftjs_json,
        },
      },
    });
  });
}

function apiCreateSmartGroup(groupName: string, rules: TRule[]) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: 'web_api/v1/groups',
      body: {
        group: {
          membership_type: 'rules',
          membership_counts: 0,
          title_multiloc: {
            en: groupName,
            'nl-BE': groupName,
          },
          rules,
        },
      },
    });
  });
}

function apiCreateSmartGroupCustomField(
  groupName: string,
  customFieldId: string,
  customFieldOptionId: string
) {
  return cy.apiCreateSmartGroup(groupName, [
    {
      customFieldId,
      predicate: 'has_value',
      ruleType: 'custom_field_select',
      value: customFieldOptionId,
    },
  ]);
}

function apiRemoveSmartGroup(smartGroupId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'DELETE',
      url: `web_api/v1/groups/${smartGroupId}`,
    });
  });
}

const createBaseCustomField =
  (imageId?: string, optionCount?: number) =>
  (input_type: ICustomFieldInputType, i: number) => ({
    title_multiloc:
      input_type === 'page' ? {} : { en: `Question: ${input_type}` },
    description_multiloc: {},
    enabled: true,
    id: randomString(),
    key: input_type === 'page' ? 'page_1' : randomString(),
    page_layout: input_type === 'page' ? 'default' : undefined,
    logic: {},
    required: false,
    input_type,
    options: getOptions(input_type, imageId, optionCount),
    ordering: i,
    ...(input_type === 'linear_scale'
      ? {
          maximum: 5,
          linear_scale_label_1_multiloc: { en: 'Min label' },
          linear_scale_label_5_multiloc: { en: 'Max label' },
        }
      : {}),
  });

const getOptions = (input_type: string, imageId?: string, optionCount = 2) => {
  if (['select', 'multiselect', 'multiselect_image'].indexOf(input_type) > -1) {
    return Array.from({ length: optionCount }, (_, index) => ({
      temp_id: `TEMP-ID-${randomString()}`,
      title_multiloc: { en: `${input_type}: Option ${index + 1}` },
      ...(imageId ? { image_id: imageId } : {}),
    }));
  }

  return undefined;
};

function apiCreateSurveyQuestions(
  phaseId: string,
  inputTypes: ICustomFieldInputType[],
  imageId?: string,
  optionCount?: number
) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'PATCH',
      url: `web_api/v1/phases/${phaseId}/custom_fields/update_all`,
      body: {
        custom_fields: [
          ...inputTypes.map(createBaseCustomField(imageId, optionCount)),
          {
            id: randomString(),
            input_type: 'page',
            logic: {},
            required: false,
            enabled: true,
            title_multiloc: {
              en: 'Thank you for sharing your input!',
            },
            key: 'form_end',
            code: null,
            page_layout: 'default',
            description_multiloc: {
              en: 'Your input has been successfully submitted.',
            },
          },
        ],
      },
    });
  });
}

function apiCreateSurveyResponse(
  {
    email,
    password,
    phase_id,
    fields,
  }: {
    email?: string;
    password?: string;
    phase_id: string;
    fields: Record<string, any>;
  },
  jwt?: any
) {
  const makeRequest = (jwt: any) => {
    return requestAs(jwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/phases/${phase_id}/inputs`,
      body: {
        idea: {
          publication_status: 'published',
          ...fields,
        },
      },
    });
  };

  if (jwt) {
    return makeRequest(jwt);
  } else {
    return cy
      .apiLogin(email || 'admin@govocal.com', password || 'democracy2.0')
      .then((response) => {
        const jwt = response.body.jwt;
        return makeRequest(jwt);
      });
  }
}

function uploadSurveyImageQuestionImage(base64: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: 'web_api/v1/custom_field_option_images',
      body: {
        image: { image: base64 },
      },
    });
  });
}

function apiGetSurveyFields(phaseId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'GET',
      url: `web_api/v1/phases/${phaseId}/custom_fields`,
    });
  });
}

function uploadProjectFolderImage(folderId: string, base64: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/project_folders/${folderId}/images`,
      body: {
        image: { image: base64 },
      },
    });
  });
}

function uploadProjectImage(projectId: string, base64: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return requestAs(adminJwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/projects/${projectId}/images`,
      body: {
        image: { image: base64 },
      },
    });
  });
}

// https://stackoverflow.com/a/16012490
interface Bbox {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function bboxesIntersect(a: Bbox, b: Bbox) {
  return (
    a.right >= b.left &&
    a.left <= b.right &&
    a.top <= b.bottom &&
    a.bottom >= b.top
  );
}

function intersectsViewport(subject?: any) {
  const viewportWidth = Cypress.config('viewportWidth');
  const viewportHeight = Cypress.config('viewportHeight');

  const bboxElement: Bbox = subject[0].getBoundingClientRect();
  const bboxViewport: Bbox = {
    left: 0,
    right: viewportWidth,
    top: 0,
    bottom: viewportHeight,
  };

  expect(bboxesIntersect(bboxElement, bboxViewport)).to.be.true;
}

function notIntersectsViewport(subject?: any) {
  const viewportWidth = Cypress.config('viewportWidth');
  const viewportHeight = Cypress.config('viewportHeight');

  const bboxElement: Bbox = subject[0].getBoundingClientRect();
  const bboxViewport: Bbox = {
    left: 0,
    right: viewportWidth,
    top: 0,
    bottom: viewportHeight,
  };

  expect(bboxesIntersect(bboxElement, bboxViewport)).to.be.false;
}

function apiCreateNativeSurveyPhase({
  projectId,
  title,
  startAt,
  endAt,
  canPost = true,
  canReact = true,
  canComment = true,
  description,
  nativeSurveyButtonMultiloc = { en: 'Take the survey' },
  nativeSurveyTitleMultiloc = { en: 'Survey' },
  allow_anonymous_participation,
  presentation_mode,
  placementType,
}: {
  projectId: string;
  title: string;
  startAt: string;
  endAt?: string;
  canPost?: boolean;
  canReact?: boolean;
  canComment?: boolean;
  description?: string;
  nativeSurveyButtonMultiloc?: Multiloc;
  nativeSurveyTitleMultiloc?: Multiloc;
  allow_anonymous_participation?: boolean;
  presentation_mode?: 'card' | 'map';
  placementType?: 'on_timeline' | 'standalone';
}) {
  return cy.apiCreatePhase({
    projectId,
    title,
    startAt,
    endAt,
    participationMethod: 'native_survey',
    canPost,
    canReact,
    canComment,
    description,
    nativeSurveyButtonMultiloc,
    nativeSurveyTitleMultiloc,
    allow_anonymous_participation,
    presentation_mode,
    placementType,
  });
}

type NativeSurveyPhaseResult = {
  projectId: string;
  projectSlug: string;
  phaseId: string;
};

function createProjectWithNativeSurveyPhase({
  projectTitle = randomString(),
  projectDescriptionPreview = randomString(30),
  publicationStatus = 'published',
  phaseTitle = randomString(),
  phaseStartAt = moment().subtract(9, 'month').format('DD/MM/YYYY'),
  phaseEndAt,
  canPost = true,
  canReact = true,
  canComment = true,
  description,
  nativeSurveyButtonMultiloc = { en: 'Take the survey' },
  nativeSurveyTitleMultiloc = { en: 'Survey' },
  presentation_mode,
}: {
  projectTitle?: string;
  projectDescriptionPreview?: string;
  publicationStatus?: IProjectAttributes['publication_status'];
  phaseTitle?: string;
  phaseStartAt?: string;
  phaseEndAt?: string;
  canPost?: boolean;
  canReact?: boolean;
  canComment?: boolean;
  description?: string;
  nativeSurveyButtonMultiloc?: Multiloc;
  nativeSurveyTitleMultiloc?: Multiloc;
  allow_anonymous_participation?: boolean;
  presentation_mode?: 'card' | 'map';
} = {}): Cypress.Chainable<NativeSurveyPhaseResult> {
  return cy
    .apiCreateProject({
      title: projectTitle,
      descriptionPreview: projectDescriptionPreview,
      publicationStatus,
    })
    .then((project) => {
      const projectId = project.body.data.id;
      const projectSlug = project.body.data.attributes.slug;

      return cy
        .apiCreateNativeSurveyPhase({
          projectId,
          title: phaseTitle,
          startAt: phaseStartAt,
          endAt: phaseEndAt,
          canPost,
          canReact,
          canComment,
          description,
          nativeSurveyButtonMultiloc,
          nativeSurveyTitleMultiloc,
          presentation_mode,
        })
        .then((phase) => {
          const phaseId = phase.body.data.id;

          return {
            projectId,
            projectSlug,
            phaseId,
          };
        });
    });
}

function createProjectWithIdeationPhase({
  projectTitle = randomString(),
  projectDescription = randomString(),
  projectDescriptionPreview = projectDescription,
  projectPublicationStatus = 'published',
  phaseTitle = 'Ideation phase',
  phaseStartAt = moment().subtract(9, 'month').format('DD/MM/YYYY'),
  phaseEndAt = moment().add(3, 'month').format('DD/MM/YYYY'),
  canPost = true,
  canReact = true,
  canComment = true,
}: {
  projectTitle?: string;
  projectDescription?: string;
  projectDescriptionPreview?: string;
  projectPublicationStatus?: 'draft' | 'published' | 'archived';
  phaseTitle?: string;
  phaseStartAt?: string;
  phaseEndAt?: string;
  canPost?: boolean;
  canReact?: boolean;
  canComment?: boolean;
} = {}) {
  return cy
    .apiCreateProject({
      title: projectTitle,
      descriptionPreview: projectDescriptionPreview,
      publicationStatus: projectPublicationStatus,
    })
    .then((project) => {
      const projectId = project.body.data.id;
      const projectSlug = project.body.data.attributes.slug;

      return cy
        .apiCreatePhase({
          projectId,
          title: phaseTitle,
          startAt: phaseStartAt,
          endAt: phaseEndAt,
          participationMethod: 'ideation',
          canPost,
          canReact,
          canComment,
        })
        .then((phase) => {
          const phaseId = phase.body.data.id;

          return {
            projectId,
            projectSlug,
            phaseId,
            phaseTitle,
          };
        });
    });
}

function apiRequestProjectReview(
  projectId: string,
  email: string,
  password: string
) {
  return cy.apiLogin(email, password).then((response) => {
    return requestAs(response.body.jwt, {
      headers: {
        'Content-Type': 'application/json',
      },
      method: 'POST',
      url: `web_api/v1/projects/${projectId}/review`,
      body: {},
    });
  });
}

/**
 * Get an element by its data-cy attribute.
 * This is a utility function to make it easier to find elements by their data-cy attribute.
 * @param {string} dataCyValue - The value of the data-cy attribute
 * @returns Cypress chainable object representing the element with the specified data-cy attribute
 * @example cy.dataCy('e2e-after-submission')
 */
function dataCy(dataCyValue: string): Cypress.Chainable<JQuery<HTMLElement>> {
  return cy.get(`[data-cy="${dataCyValue}"]`);
}

function dockProjectCtaBar() {
  const scrollUntilDocked = () =>
    cy.get('[data-project-page-phases]').should(($phases) => {
      const el = $phases[0];
      el.scrollIntoView();
      expect(
        el.ownerDocument.querySelector('[data-cy="project-cta-bar-top"]'),
        'docked CTA bar'
      ).to.exist;
    });

  scrollUntilDocked();
  cy.wait(500);
  return scrollUntilDocked();
}

function deleteEventAttendances(
  email: string,
  password: string,
  eventIdNoCoordinates: string
) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return cy
      .requestAs(adminJwt, {
        headers: {
          'Content-Type': 'application/json',
        },
        method: 'GET',
        url: `web_api/v1/events/${eventIdNoCoordinates}/attendances`,
      })
      .then((response) => {
        const attendances = response.body.data;
        if (attendances.length !== 0) {
          attendances.forEach((attendance: any) => {
            requestAs(adminJwt, {
              headers: {
                'Content-Type': 'application/json',
              },
              method: 'DELETE',
              url: `web_api/v1/event_attendances/${attendance.id}`,
            });
          });
        }
      });
  });
}

// projectId is required on purpose: scoping the deletion to one project is the
// only safe form. A tenant-wide delete would also remove seeded fixtures (e.g.
// the "Verified Idea") that other specs rely on, and because specs share one
// backend it would break them from a different parallel node.
function apiRemoveIdeas(projectId: string) {
  return cy.apiLogin('admin@govocal.com', 'democracy2.0').then((response) => {
    const adminJwt = response.body.jwt;

    return cy
      .requestAs(adminJwt, {
        method: 'GET',
        url: `/web_api/v1/ideas`,
        qs: { 'projects[]': projectId },
        headers: {
          'Content-Type': 'application/json',
        },
      })
      .then((response) => {
        const ideas = response.body.data;
        if (ideas.length !== 0) {
          ideas.forEach((idea: any) => {
            cy.apiRemoveIdea(idea.id);
          });
        }
      });
  });
}

Cypress.Commands.add('dataCy', dataCy);
Cypress.Commands.add('dockProjectCtaBar', dockProjectCtaBar);
Cypress.Commands.add('unregisterServiceWorkers', unregisterServiceWorkers);
Cypress.Commands.add('goToLandingPage', goToLandingPage);
Cypress.Commands.add('signUp', signUp);
Cypress.Commands.add('apiLogin', apiLogin);
Cypress.Commands.add('requestAs', requestAs);
Cypress.Commands.add('apiSignup', apiSignup);
Cypress.Commands.add('apiCreateAdmin', apiCreateAdmin);
Cypress.Commands.add('apiUpdateCurrentUser', apiUpdateCurrentUser);
Cypress.Commands.add('apiRemoveUser', apiRemoveUser);
Cypress.Commands.add('apiGetUsersCount', apiGetUsersCount);
Cypress.Commands.add('apiGetSeats', apiGetSeats);
Cypress.Commands.add('apiGetAppConfiguration', apiGetAppConfiguration);
Cypress.Commands.add(
  'apiGetCommunityMonitorProject',
  apiGetCommunityMonitorProject
);
Cypress.Commands.add('apiUpdateAppConfiguration', apiUpdateAppConfiguration);
Cypress.Commands.add('apiGetPhasePermission', apiGetPhasePermission);
Cypress.Commands.add('apiSetPhasePermission', apiSetPhasePermission);
Cypress.Commands.add('apiOverridePhasePermission', apiOverridePhasePermission);
Cypress.Commands.add('logout', logout);
Cypress.Commands.add('acceptCookies', acceptCookies);
Cypress.Commands.add('getIdeaById', getIdeaById);
Cypress.Commands.add('getProjectBySlug', getProjectBySlug);
Cypress.Commands.add('getProjectById', getProjectById);
Cypress.Commands.add('getTopics', getTopics);
Cypress.Commands.add('getUserById', getUserById);
Cypress.Commands.add('getAuthUser', getAuthUser);
Cypress.Commands.add('getAdminAuthUser', getAdminAuthUser);
Cypress.Commands.add('getArea', getArea);
Cypress.Commands.add('apiCreateIdea', apiCreateIdea);
Cypress.Commands.add('apiRemoveIdea', apiRemoveIdea);
Cypress.Commands.add('apiSetIdeaStatus', apiSetIdeaStatus);
Cypress.Commands.add('apiReactToIdea', apiReactToIdea);
Cypress.Commands.add(
  'apiCreateOfficialFeedbackForIdea',
  apiCreateOfficialFeedbackForIdea
);
Cypress.Commands.add('apiAddComment', apiAddComment);
Cypress.Commands.add('apiRemoveComment', apiRemoveComment);
Cypress.Commands.add('apiCreateProject', apiCreateProject);
Cypress.Commands.add('apiEditProject', apiEditProject);
Cypress.Commands.add('apiEditPhase', apiEditPhase);
Cypress.Commands.add('apiCreateFolder', apiCreateFolder);
Cypress.Commands.add('apiSetFolderDescription', apiSetFolderDescription);
Cypress.Commands.add('apiRemoveFolder', apiRemoveFolder);
Cypress.Commands.add('apiRemoveProject', apiRemoveProject);
Cypress.Commands.add('apiRemovePhase', apiRemovePhase);
Cypress.Commands.add('apiAddProjectsToFolder', apiAddProjectsToFolder);
Cypress.Commands.add('apiCreatePhase', apiCreatePhase);
Cypress.Commands.add('apiCreateCustomField', apiCreateCustomField);
Cypress.Commands.add('apiCreateCustomFieldOption', apiCreateCustomFieldOption);
Cypress.Commands.add('apiGetUserCustomFields', apiGetUserCustomFields);
Cypress.Commands.add('apiRemoveCustomField', apiRemoveCustomField);
Cypress.Commands.add('apiAddPoll', apiAddPoll);
Cypress.Commands.add('apiCreateCause', apiCreateCause);
Cypress.Commands.add('setAdminLoginCookie', setAdminLoginCookie);
Cypress.Commands.add('setModeratorLoginCookie', setModeratorLoginCookie);
Cypress.Commands.add(
  'setConsentAndAdminLoginCookies',
  setConsentAndAdminLoginCookies
);
Cypress.Commands.add('setConsentCookie', setConsentCookie);
Cypress.Commands.add('setLoginCookie', setLoginCookie);
Cypress.Commands.add('apiVerifyBogus', apiVerifyBogus);
Cypress.Commands.add('apiCreateEvent', apiCreateEvent);
Cypress.Commands.add('apiAttendEvent', apiAttendEvent);
Cypress.Commands.add('apiRemoveEvent', apiRemoveEvent);
Cypress.Commands.add('apiCreateReportBuilder', apiCreateReportBuilder);
Cypress.Commands.add('apiRemoveReportBuilder', apiRemoveReportBuilder);
Cypress.Commands.add('apiRemoveAllReports', apiRemoveAllReports);
Cypress.Commands.add(
  'intersectsViewport',
  { prevSubject: true },
  intersectsViewport
);
Cypress.Commands.add(
  'notIntersectsViewport',
  { prevSubject: true },
  notIntersectsViewport
);
Cypress.Commands.add('apiGetHomepageLayout', apiGetHomepageLayout);
Cypress.Commands.add('apiUpdateHomepageLayout', apiUpdateHomepageLayout);
Cypress.Commands.add('apiUpdateProjectPageLayout', apiUpdateProjectPageLayout);
Cypress.Commands.add('apiUpdateCustomPageLayout', apiUpdateCustomPageLayout);
Cypress.Commands.add('apiUpdateFolderLayout', apiUpdateFolderLayout);
Cypress.Commands.add('apiCreateArea', apiCreateArea);
Cypress.Commands.add('apiRemoveArea', apiRemoveArea);
Cypress.Commands.add('apiSetProjectAreas', apiSetProjectAreas);
Cypress.Commands.add('apiRemoveCustomPage', apiRemoveCustomPage);
Cypress.Commands.add('apiCreateCustomPage', apiCreateCustomPage);
Cypress.Commands.add('apiUpdateCustomPage', apiUpdateCustomPage);
Cypress.Commands.add('apiRemoveCustomPageLayout', apiRemoveCustomPageLayout);
Cypress.Commands.add('apiAddFileToCustomPage', apiAddFileToCustomPage);
Cypress.Commands.add('apiDeleteCustomPageFile', apiDeleteCustomPageFile);
Cypress.Commands.add('apiGetCustomPageBySlug', apiGetCustomPageBySlug);
Cypress.Commands.add('clickLocaleSwitcherAndType', clickLocaleSwitcherAndType);
Cypress.Commands.add('apiCreateSmartGroup', apiCreateSmartGroup);
Cypress.Commands.add(
  'apiCreateSmartGroupCustomField',
  apiCreateSmartGroupCustomField
);
Cypress.Commands.add('apiRemoveSmartGroup', apiRemoveSmartGroup);
Cypress.Commands.add(
  'apiUpdatePermissionCustomField',
  apiUpdatePermissionCustomField
);
Cypress.Commands.add('apiCreateSurveyQuestions', apiCreateSurveyQuestions);
Cypress.Commands.add('apiUpdateUserCustomFields', apiUpdateUserCustomFields);
Cypress.Commands.add('apiCreateSurveyResponse', apiCreateSurveyResponse);
Cypress.Commands.add(
  'uploadSurveyImageQuestionImage',
  uploadSurveyImageQuestionImage
);
Cypress.Commands.add('apiGetSurveyFields', apiGetSurveyFields);
Cypress.Commands.add('uploadProjectFolderImage', uploadProjectFolderImage);
Cypress.Commands.add('uploadProjectImage', uploadProjectImage);
Cypress.Commands.add(
  'apiCreateModeratorForProject',
  apiCreateModeratorForProject
);
Cypress.Commands.add(
  'apiCreateModeratorForFolder',
  apiCreateModeratorForFolder
);
Cypress.Commands.add('apiCreateNativeSurveyPhase', apiCreateNativeSurveyPhase);
Cypress.Commands.add(
  'createProjectWithNativeSurveyPhase',
  createProjectWithNativeSurveyPhase
);
Cypress.Commands.add('apiCreateManualGroup', apiCreateManualGroup);
Cypress.Commands.add('apiAddMembership', apiAddMembership);
Cypress.Commands.add('deleteEventAttendances', deleteEventAttendances);
Cypress.Commands.add('apiRemoveIdeas', apiRemoveIdeas);

// ReactSelect helper function
const selectReactSelectOption = (selector: string, label: string) => {
  cy.get(selector).click();
  cy.get(`${selector} input[id$='-input']`).type(`${label}{enter}`, {
    force: true,
  });
  cy.get(selector).should('contain.text', label);
};

Cypress.Commands.add('selectReactSelectOption', selectReactSelectOption);

Cypress.Commands.add(
  'createProjectWithIdeationPhase',
  createProjectWithIdeationPhase
);
Cypress.Commands.add('apiCreateInputTopic', apiCreateInputTopic);
Cypress.Commands.add('apiRequestProjectReview', apiRequestProjectReview);
