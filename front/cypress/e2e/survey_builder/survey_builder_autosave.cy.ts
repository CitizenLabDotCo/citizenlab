import {
  createSurveyWithFields,
  CustomFieldsResponse,
  endPage,
  fieldByTitle,
  firstPage,
  textQuestion,
  visitSurveyBuilder,
} from './logicUtils';

describe('Survey builder autosave', () => {
  let projectId: string | undefined;

  beforeEach(() => {
    projectId = undefined;
    cy.setAdminLoginCookie();
  });

  afterEach(() => {
    if (projectId) {
      cy.apiRemoveProject(projectId);
    }
  });

  it('saves a changed question title when the settings panel is closed', () => {
    const oldTitle = 'Old question title';
    const newTitle = 'New question title';

    createSurveyWithFields(
      [firstPage(), textQuestion(oldTitle), endPage()],
      (id) => {
        projectId = id;
      }
    ).then((survey) => {
      cy.intercept(
        'PATCH',
        `/web_api/v1/phases/${survey.phaseId}/custom_fields/update_all`
      ).as('updateAll');

      visitSurveyBuilder(survey);
      cy.dataCy('e2e-field-row').should('have.length', 3);

      cy.contains('[data-cy="e2e-field-row"]', oldTitle).click();
      cy.get('#e2e-title-multiloc').clear().type(newTitle);
      cy.dataCy('e2e-form-builder-close-settings').find('button').click();

      cy.wait('@updateAll', { timeout: 10000 }).then((interception) => {
        const sentFields: { title_multiloc: Record<string, string> }[] =
          interception.request.body.custom_fields;
        expect(sentFields.map((field) => field.title_multiloc.en)).to.include(
          newTitle
        );
        expect(interception.request.body.form_save_type).to.equal('auto');
      });
      cy.get('[data-testid="feedbackSuccessMessage"]').should('exist');

      cy.apiGetSurveyFields(survey.phaseId).then((response) => {
        const fields: CustomFieldsResponse = response.body;
        fieldByTitle(fields, newTitle);
      });

      cy.reload();
      cy.contains('[data-cy="e2e-field-row"]', newTitle).should('exist');
    });
  });

  // Saving changes the form under existing responses, so that is only done
  // with the save button.
  it('does not save when the settings panel is closed once there are responses', () => {
    const oldTitle = 'Old question title';
    const newTitle = 'New question title';

    createSurveyWithFields(
      [firstPage(), textQuestion(oldTitle), endPage()],
      (id) => {
        projectId = id;
      }
    ).then((survey) => {
      const questionKey = fieldByTitle(survey.fields, oldTitle).attributes.key;
      cy.apiCreateSurveyResponse({
        phase_id: survey.phaseId,
        fields: { [questionKey]: 'An answer' },
      });

      cy.intercept(
        'PATCH',
        `/web_api/v1/phases/${survey.phaseId}/custom_fields/update_all`
      ).as('updateAll');

      visitSurveyBuilder(survey);
      cy.dataCy('e2e-field-row').should('have.length', 3);

      cy.contains('[data-cy="e2e-field-row"]', oldTitle).click();
      cy.get('#e2e-title-multiloc').clear().type(newTitle);
      cy.dataCy('e2e-form-builder-close-settings').find('button').click();

      cy.contains('[data-cy="e2e-field-row"]', newTitle).should('exist');
      // Give an autosave the time it would need to be sent.
      cy.wait(3000);
      cy.get('@updateAll.all').should('have.length', 0);

      cy.apiGetSurveyFields(survey.phaseId).then((response) => {
        const fields: CustomFieldsResponse = response.body;
        fieldByTitle(fields, oldTitle);
      });
    });
  });
});
