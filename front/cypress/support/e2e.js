import 'cypress-axe';

import './commands';
import { stubGeocoder } from './geocoder';

Cypress.on('uncaught:exception', (error) => {
  // don't fail test when cypress encounteres a "ResizeObserver loop limit exceeded" uncaught exception
  if (/^[^(ResizeObserver loop limit exceeded)]/.test(error.message)) {
    return false;
  }

  return true;
});

// The seeded admin counts as Go Vocal staff, so the classic back office invites
// them to try the new one in a modal that covers the page. Specs that test the
// invitation stub this request again, and the later stub wins.
const skipEarlyAccessInvitation = () => {
  cy.intercept('GET', '**/web_api/v1/users/me', (request) => {
    request.continue((response) => {
      const attributes = response.body?.data?.attributes;
      if (attributes) attributes.early_access_prompts_due = [];
    });
  });
};

// Some specs visit the back office in their own before() hooks, which run ahead
// of any beforeEach.
before(skipEarlyAccessInvitation);

beforeEach(() => {
  cy.intercept('**track_pageview**', {
    statusCode: 201,
    body: {
      success: true,
    },
  });
  cy.setConsentCookie();
  skipEarlyAccessInvitation();
  stubGeocoder();
});
