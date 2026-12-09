// Changes the app configuration the front end receives. Only the flag is stubbed: the
// widget theme still comes from the server, so a saved theme shows after a reload.
const stubThemedWidgetsFlag = (enabled: boolean) => {
  cy.intercept('GET', '**/web_api/v1/app_configuration', (request) => {
    request.continue((response) => {
      const settings = response.body.data.attributes.settings;
      settings.themed_widgets = {
        ...settings.themed_widgets,
        allowed: true,
        enabled,
      };
    });
  });
};

describe('Branding settings: widget theme', () => {
  let savedWidgetTheme: string | undefined;

  before(() => {
    cy.apiGetAppConfiguration().then((response) => {
      savedWidgetTheme =
        response.body.data.attributes.settings.themed_widgets?.widget_theme;
    });
  });

  // The save test changes the platform's real theme. With no theme saved before,
  // it goes back to the default.
  after(() => {
    cy.apiUpdateAppConfiguration({
      settings: {
        themed_widgets: { widget_theme: savedWidgetTheme ?? 'friendly' },
      },
    });
  });

  beforeEach(() => {
    cy.setAdminLoginCookie();
  });

  it('saves the chosen theme', () => {
    stubThemedWidgetsFlag(true);
    cy.intercept('PATCH', '**/web_api/v1/app_configuration').as('saveConfig');
    cy.visit('/admin/settings/branding');

    cy.contains('Themed widgets also use this color').should('be.visible');
    cy.contains('choose a theme for themed widgets').should('be.visible');
    cy.get('label[for="widget-theme-calm"]').click();
    cy.get('.e2e-submit-wrapper-button').click();
    cy.wait('@saveConfig')
      .its('request.body.settings.themed_widgets.widget_theme')
      .should('eq', 'calm');

    cy.reload();
    cy.get('#widget-theme-calm').should('be.checked');
  });

  it('shows nothing new when the feature is off', () => {
    stubThemedWidgetsFlag(false);
    cy.visit('/admin/settings/branding');

    cy.get('#color-input-color_secondary').should('exist');
    cy.get('#tenant-logo-dropzone').should('exist');
    cy.get('#widget-theme-friendly').should('not.exist');
    cy.contains('Themed widgets also use this color').should('not.exist');
    cy.contains('Add your logo and set the platform colors.').should('exist');
  });
});
