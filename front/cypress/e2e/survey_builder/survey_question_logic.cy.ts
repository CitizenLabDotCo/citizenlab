import { addJump, closeLogicModal, openLogicModal } from './logicModal';
import { createSurveyProject } from './utils';

describe('Survey question logic', () => {
  let projectId: string | undefined;
  let projectSlug: string | undefined;
  let phaseId: string | undefined;

  beforeEach(() => {
    createSurveyProject(cy).then((res: any) => {
      projectId = res.projectId;
      projectSlug = res.projectSlug;
      phaseId = res.phaseId;
    });
  });

  afterEach(() => {
    if (projectId) {
      cy.apiRemoveProject(projectId);
    }
  });

  it('allows setting logic for select question before the form is saved', () => {
    cy.setAdminLoginCookie();
    cy.visit(`/admin/projects/${projectId}/phases/${phaseId}/survey-form/edit`);
    cy.dataCy('e2e-field-row').should('have.length', 3);

    // The helper moves each new page down after dropping it, which needs the
    // canvas to have settled.
    cy.wait(1000);
    cy.addItemToFormBuilder('#toolbox_page');
    cy.dataCy('e2e-field-row').should('have.length', 4);
    cy.wait(1000);
    cy.addItemToFormBuilder('#toolbox_page');
    cy.dataCy('e2e-field-row').should('have.length', 5);

    // Set the logic of the question before the new pages are saved
    openLogicModal(() => cy.dataCy('e2e-field-row').eq(1));

    // First option goes straight to the ending (a new rule starts on it)
    addJump({ goTo: 'Ending' });

    // No answer goes to page 3
    addJump({ operator: 'is not answered', goTo: 'Page 3' });
    closeLogicModal();

    cy.intercept(
      'PATCH',
      `/web_api/v1/phases/${phaseId}/custom_fields/update_all`
    ).as('updateCustomFields');
    cy.get('form').submit();
    cy.wait('@updateCustomFields').its('response.statusCode').should('eq', 200);
    cy.get('[data-testid="feedbackSuccessMessage"]').should('be.visible');

    // Take the survey
    cy.visit(`/projects/${projectSlug}/surveys/new/${phaseId}`);

    // The first option ends the survey
    cy.get('[data-testid="radio-container"]').first().click();
    cy.dataCy('e2e-submit-form').should('exist');

    // The second option has no rule: the next page is page 2
    cy.get('[data-testid="radio-container"]').eq(1).click();
    cy.dataCy('e2e-next-page').click();
    cy.dataCy('e2e-page-number-2').should('exist');

    // Without an answer, the next page is page 3
    cy.dataCy('e2e-previous-page').click();
    cy.dataCy('e2e-page-number-1').should('exist');
    cy.get('[data-testid="radio-container"]').eq(1).click();
    cy.dataCy('e2e-next-page').click();
    cy.dataCy('e2e-page-number-3').should('exist');
  });
});

describe('Bug: ambiguity around missing values in survey logic', () => {
  let projectId: string | undefined;
  let projectSlug: string | undefined;
  let phaseId: string | undefined;

  before(() => {
    createSurveyProject(cy).then((res: any) => {
      projectId = res.projectId;
      projectSlug = res.projectSlug;
      phaseId = res.phaseId;

      return cy
        .apiLogin('admin@govocal.com', 'democracy2.0')
        .then((response) => {
          const adminJwt = response.body.jwt;
          const body = {
            custom_fields: [
              {
                id: 'd99d4aaf-0b15-4b49-b9dc-58be06c66560',
                input_type: 'page',
                logic: {
                  jumps: [
                    {
                      when: {
                        all: [
                          {
                            field: 'e774c58b-6738-43ea-a977-6703c6b6fc58',
                            op: 'one_of',
                            value: ['77a32dd4-3eb7-4e91-9983-8a224d797f86'],
                          },
                        ],
                      },
                      goto: '1dac0123-3bd6-454a-b12f-4c4e59945b4c',
                    },
                    {
                      when: {
                        all: [
                          {
                            field: 'e774c58b-6738-43ea-a977-6703c6b6fc58',
                            op: 'absent',
                          },
                        ],
                      },
                      goto: '1dac0123-3bd6-454a-b12f-4c4e59945b4c',
                    },
                    {
                      when: {
                        all: [
                          {
                            field: 'e774c58b-6738-43ea-a977-6703c6b6fc58',
                            op: 'one_of',
                            value: ['dc68d260-730e-4fd7-994e-3cea20709608'],
                          },
                        ],
                      },
                      goto: '7e39d151-59c5-4a78-9b88-30cabbd200ca',
                    },
                  ],
                },
                required: false,
                enabled: true,
                title_multiloc: {},
                key: 'page1',
                code: null,
                page_layout: 'default',
                description_multiloc: {},
              },
              {
                id: 'e774c58b-6738-43ea-a977-6703c6b6fc58',
                input_type: 'select',
                logic: {},
                required: false,
                enabled: true,
                title_multiloc: {
                  en: 'Your question',
                  'fr-BE': 'Votre question',
                  'nl-BE': 'Jouw vraag',
                  'nl-NL': 'Jouw vraag',
                },
                key: 'your_question_cf8',
                code: null,
                description_multiloc: {},
                options: [
                  {
                    id: 'dc68d260-730e-4fd7-994e-3cea20709608',
                    title_multiloc: {
                      en: 'Option 1',
                      'fr-BE': 'Option 1',
                      'nl-BE': 'Optie 1',
                      'nl-NL': 'Optie 1',
                    },
                    other: false,
                  },
                  {
                    id: '77a32dd4-3eb7-4e91-9983-8a224d797f86',
                    title_multiloc: {
                      en: 'Option 2',
                      'fr-BE': 'Option 2',
                      'nl-BE': 'Optie 2',
                      'nl-NL': 'Optie 2',
                    },
                    other: false,
                  },
                ],
                maximum_select_count: null,
                minimum_select_count: null,
                random_option_ordering: false,
                dropdown_layout: false,
              },
              {
                id: '7e39d151-59c5-4a78-9b88-30cabbd200ca',
                input_type: 'page',
                logic: {
                  jumps: [
                    {
                      when: {
                        all: [
                          {
                            field: 'ea9a7e74-87c5-444f-9518-7587b5e1bda7',
                            op: 'none_of',
                            value: ['1b09aea8-6943-409c-9581-83f6b51a3d47'],
                          },
                        ],
                      },
                      goto: '47e3750c-29ef-4d00-ac12-33f6ee58960b',
                    },
                    {
                      when: {
                        all: [
                          {
                            field: 'ea9a7e74-87c5-444f-9518-7587b5e1bda7',
                            op: 'absent',
                          },
                        ],
                      },
                      goto: 'c5e6be59-54dd-4a24-851a-ee8dad15ac5a',
                    },
                    {
                      when: {
                        all: [
                          {
                            field: 'ea9a7e74-87c5-444f-9518-7587b5e1bda7',
                            op: 'one_of',
                            value: ['1b09aea8-6943-409c-9581-83f6b51a3d47'],
                          },
                        ],
                      },
                      goto: '1dac0123-3bd6-454a-b12f-4c4e59945b4c',
                    },
                  ],
                },
                required: false,
                enabled: true,
                title_multiloc: {
                  en: 'Page 2',
                  'fr-BE': '',
                  'nl-BE': '',
                  'nl-NL': '',
                },
                key: null,
                code: null,
                page_layout: 'default',
                description_multiloc: {},
              },
              {
                id: 'ea9a7e74-87c5-444f-9518-7587b5e1bda7',
                input_type: 'select',
                logic: {},
                required: false,
                enabled: true,
                title_multiloc: {
                  en: 'Another single choice',
                  'fr-BE': 'Another single choice',
                  'nl-BE': 'Another single choice',
                  'nl-NL': 'Another single choiceAnother single choice',
                },
                key: 'another_single_choice_nfi',
                code: null,
                description_multiloc: {},
                options: [
                  {
                    id: '1b09aea8-6943-409c-9581-83f6b51a3d47',
                    title_multiloc: {
                      en: 'Option 1',
                      'fr-BE': 'Option 1',
                      'nl-BE': 'Option 1',
                      'nl-NL': 'Option 1',
                    },
                    other: false,
                  },
                  {
                    id: '529897f6-e7fb-4c84-b99b-cca70967149b',
                    title_multiloc: {
                      en: 'Option 2',
                      'fr-BE': 'Option 2',
                      'nl-BE': 'Option 2',
                      'nl-NL': 'Option 2',
                    },
                    other: false,
                  },
                ],
                maximum_select_count: null,
                minimum_select_count: null,
                random_option_ordering: false,
                dropdown_layout: false,
              },
              {
                id: '1dac0123-3bd6-454a-b12f-4c4e59945b4c',
                input_type: 'page',
                logic: {},
                required: false,
                enabled: true,
                title_multiloc: {
                  en: 'Page 3',
                  'fr-BE': '',
                  'nl-BE': '',
                  'nl-NL': '',
                },
                key: null,
                code: null,
                page_layout: 'default',
                description_multiloc: {},
              },
              {
                id: 'c5e6be59-54dd-4a24-851a-ee8dad15ac5a',
                input_type: 'page',
                logic: {},
                required: false,
                enabled: true,
                title_multiloc: {
                  en: 'Page 4',
                  'fr-BE': '',
                  'nl-BE': '',
                  'nl-NL': '',
                },
                key: null,
                code: null,
                page_layout: 'default',
                description_multiloc: {},
              },
              {
                id: '47e3750c-29ef-4d00-ac12-33f6ee58960b',
                input_type: 'page',
                logic: {},
                required: false,
                enabled: true,
                title_multiloc: {
                  en: 'Thank you for sharing your input!',
                  'fr-BE': 'Merci pour votre participation !',
                  'nl-BE': 'Bedankt voor het delen van je invoer!',
                  'nl-NL': 'Bedankt voor het delen van je invoer!',
                },
                key: 'form_end',
                code: null,
                page_layout: 'default',
                description_multiloc: {
                  en: 'Your input has been successfully submitted.',
                  'fr-BE': 'Votre contribution a été soumise avec succès.',
                  'nl-BE': 'Je invoer is succesvol ingediend.',
                  'nl-NL': 'Je invoer is succesvol ingediend.',
                },
              },
            ],
          };

          return cy.requestAs(adminJwt, {
            headers: {
              'Content-Type': 'application/json',
            },
            method: 'PATCH',
            url: `web_api/v1/phases/${phaseId}/custom_fields/update_all`,
            body,
          });
        });
    });
  });

  after(() => {
    if (projectId) {
      cy.apiRemoveProject(projectId);
    }
  });

  it('navigates through the survey correctly (question skipped)', () => {
    cy.setAdminLoginCookie();
    cy.visit(`/projects/${projectSlug}/surveys/new/${phaseId}`);

    // Go to next page
    cy.wait(5000);
    cy.dataCy('e2e-next-page').click();

    // Expect to be on page 3
    cy.dataCy('e2e-page-number-3');
  });

  it('navigates through the survey correctly (option 1)', () => {
    cy.setAdminLoginCookie();
    cy.visit(`/projects/${projectSlug}/surveys/new/${phaseId}`);

    // Select first option
    cy.get('[data-testid="radio-container"]').first();
    cy.wait(1000);
    cy.get('[data-testid="radio-container"]').first().click();
    cy.get('[data-testid="radio-container"]')
      .first()
      .find('input')
      .should('be.checked');

    // Go to next page
    cy.wait(1000);
    cy.dataCy('e2e-next-page');
    cy.wait(1000);
    cy.dataCy('e2e-next-page').click();

    // Option 1 goes to page 2
    cy.dataCy('e2e-page-number-2').should('exist');
  });
});
