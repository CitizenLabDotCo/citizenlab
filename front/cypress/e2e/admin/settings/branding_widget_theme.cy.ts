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
        themed_widgets: { widget_theme: savedWidgetTheme ?? 'editorial' },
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

    cy.contains('Library blocks also use this color').should('be.visible');
    cy.contains('choose a style for Library blocks').should('be.visible');
    // The preview selects its theme too, not only the radio.
    cy.get('[data-cy="e2e-widget-theme-preview-friendly"]').click();
    cy.get('.e2e-submit-wrapper-button').click();
    cy.wait('@saveConfig')
      .its('request.body.settings.themed_widgets.widget_theme')
      .should('eq', 'friendly');

    cy.reload();
    cy.get('#widget-theme-friendly').should('be.checked');
  });

  it('previews an unsaved accent colour', () => {
    stubThemedWidgetsFlag(true);
    cy.visit('/admin/settings/branding');

    cy.get('#color-input-color_secondary').click();
    cy.get('.chrome-picker input').first().clear().type('0000ff');

    // Magazine's dot, between its two lines, is drawn in the accent colour.
    cy.get(
      '[data-cy="e2e-widget-theme-preview-magazine"] [data-cy="e2e-themed-divider-magazine"]'
    )
      .children()
      .eq(1)
      .should('have.css', 'background-color', 'rgb(0, 0, 255)');
  });

  it('shows nothing new when the feature is off', () => {
    stubThemedWidgetsFlag(false);
    cy.visit('/admin/settings/branding');

    cy.get('#color-input-color_secondary').should('exist');
    cy.get('#tenant-logo-dropzone').should('exist');
    cy.get('#widget-theme-editorial').should('not.exist');
    cy.contains('Library blocks also use this color').should('not.exist');
    cy.contains('Add your logo and set the platform colors.').should('exist');
  });
});
