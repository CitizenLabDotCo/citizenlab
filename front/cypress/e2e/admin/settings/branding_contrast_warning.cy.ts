describe('Branding settings: contrast warning', () => {
  beforeEach(() => {
    cy.setAdminLoginCookie();
  });

  it('warns about a saved low-contrast colour on page load', () => {
    // Only the response is changed, so the platform's real colours stay as they are.
    cy.intercept('GET', '**/web_api/v1/app_configuration', (request) => {
      request.continue((response) => {
        response.body.data.attributes.settings.core.color_text = '#dddddd';
      });
    });
    cy.visit('/admin/settings/branding');

    cy.get('#color-input-color_text').should('exist');
    cy.contains("doesn't have a high enough contrast").should('be.visible');
  });
});
