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

  it('shows the tones of an unsaved colour and their contrast checks', () => {
    stubThemedWidgetsFlag(true);
    cy.visit('/admin/settings/branding');

    cy.get('#color-input-color_main').click();
    cy.get('.chrome-picker input').first().clear().type('4008ce');

    // The Deep tone of #4008ce, as the design works it out.
    cy.get('[data-cy="e2e-color-tones"]').should('contain', '#1e1c55');

    // The open colour picker covers the page; a click on its backdrop closes it.
    cy.get('body').click('right');
    cy.get('[data-cy="e2e-color-tones"]').contains('Contrast checks').click();
    cy.get('[data-cy="e2e-color-tones"]')
      .contains('tr', 'Button label on Primary')
      .should('contain', ': 1');
  });

  it('flags a failing contrast check and points to the colour to change', () => {
    stubThemedWidgetsFlag(true);
    cy.visit('/admin/settings/branding');

    // The save test leaves Calm saved, which adds checks of its own.
    cy.get('label[for="widget-theme-friendly"]').click();
    // A light text colour is hard to read on the Soft tones, and its grey too.
    cy.get('#color-input-color_text').click();
    cy.get('.chrome-picker input').first().clear().type('eeeeee');
    cy.get('body').click('right');

    cy.get('[data-cy="e2e-color-tones"]')
      .contains('2 checks are below the minimum')
      .should('be.visible')
      .click();
    cy.get('[data-cy="e2e-color-tones"]')
      .contains('button', 'Change the text color')
      .click();
    cy.focused().should('have.id', 'color-input-color_text');
  });

  it('draws the Impact stats and City ambitions samples in the theme being edited, with their checks', () => {
    stubThemedWidgetsFlag(true);
    cy.visit('/admin/settings/branding');

    cy.get('label[for="widget-theme-calm"]').click();
    cy.get('[data-cy="e2e-color-tones"]')
      .find('[data-cy="e2e-themed-impact-stats-calm"]')
      .should('contain', 'Participants');
    cy.get('[data-cy="e2e-color-tones"]')
      .find('[data-cy="e2e-themed-city-ambitions-calm"]')
      .should('contain', '48');
    cy.get('[data-cy="e2e-color-tones"]').contains('Contrast checks').click();
    cy.get('[data-cy="e2e-color-tones"]')
      .contains(
        'tr',
        'Grey heading words in the Calm theme, in every Color option'
      )
      .should('contain', ': 1');
    cy.get('[data-cy="e2e-color-tones"]')
      .contains('tr', 'Button on the Deep-colored widget')
      .should('contain', ': 1');

    cy.get('label[for="widget-theme-civic"]').click();
    cy.get('[data-cy="e2e-themed-impact-stats-civic"]').should('exist');
    cy.get('[data-cy="e2e-themed-city-ambitions-civic"]').should('exist');
    cy.get('[data-cy="e2e-color-tones"]')
      .contains('Grey heading words in the Calm theme, in every Color option')
      .should('not.exist');
  });

  it('shows nothing new when the feature is off', () => {
    stubThemedWidgetsFlag(false);
    cy.visit('/admin/settings/branding');

    cy.get('#color-input-color_secondary').should('exist');
    cy.get('#tenant-logo-dropzone').should('exist');
    cy.get('#widget-theme-friendly').should('not.exist');
    cy.get('[data-cy="e2e-color-tones"]').should('not.exist');
    cy.contains('Themed widgets also use this color').should('not.exist');
    cy.contains('Add your logo and set the platform colors.').should('exist');
  });
});
