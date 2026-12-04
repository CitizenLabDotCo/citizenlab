// Changes the app configuration the front end receives. Only the flag is stubbed: the
// block style still comes from the server, so a saved style shows after a reload.
const stubBlockLibraryFlag = (enabled: boolean) => {
  cy.intercept('GET', '**/web_api/v1/app_configuration', (request) => {
    request.continue((response) => {
      const settings = response.body.data.attributes.settings;
      settings.block_library = {
        ...settings.block_library,
        allowed: true,
        enabled,
      };
    });
  });
};

describe('Branding settings: block style', () => {
  let savedBrandStyle: string | undefined;

  before(() => {
    cy.apiGetAppConfiguration().then((response) => {
      savedBrandStyle =
        response.body.data.attributes.settings.block_library?.brand_style;
    });
  });

  // The save test changes the platform's real style. With no style saved before,
  // it goes back to the default.
  after(() => {
    cy.apiUpdateAppConfiguration({
      settings: {
        block_library: { brand_style: savedBrandStyle ?? 'editorial' },
      },
    });
  });

  beforeEach(() => {
    cy.setAdminLoginCookie();
  });

  it('saves the chosen style', () => {
    stubBlockLibraryFlag(true);
    cy.intercept('PATCH', '**/web_api/v1/app_configuration').as('saveConfig');
    cy.visit('/admin/settings/branding');

    cy.contains('Library blocks also use this color').should('be.visible');
    cy.contains('choose a style for Library blocks').should('be.visible');
    // The preview selects its style too, not only the radio.
    cy.get('[data-cy="e2e-block-style-preview-friendly"]').click();
    cy.get('.e2e-submit-wrapper-button').click();
    cy.wait('@saveConfig')
      .its('request.body.settings.block_library.brand_style')
      .should('eq', 'friendly');

    cy.reload();
    cy.get('#block-style-friendly').should('be.checked');
  });

  it('previews an unsaved accent colour', () => {
    stubBlockLibraryFlag(true);
    cy.visit('/admin/settings/branding');

    cy.get('#color-input-color_secondary').click();
    cy.get('.chrome-picker input').first().clear().type('0000ff');

    // Magazine's dot, between its two lines, is drawn in the accent colour.
    cy.get(
      '[data-cy="e2e-block-style-preview-magazine"] [data-cy="e2e-library-divider-magazine"]'
    )
      .children()
      .eq(1)
      .should('have.css', 'background-color', 'rgb(0, 0, 255)');
  });

  it('shows nothing new when the feature is off', () => {
    stubBlockLibraryFlag(false);
    cy.visit('/admin/settings/branding');

    cy.get('#color-input-color_secondary').should('exist');
    cy.get('#tenant-logo-dropzone').should('exist');
    cy.get('#block-style-editorial').should('not.exist');
    cy.contains('Library blocks also use this color').should('not.exist');
    cy.contains('Add your logo and set the platform colors.').should('exist');
  });
});
