import {
  createSurveyWithFields,
  CustomFieldsResponse,
  endPage,
  fieldByTitle,
  firstPage,
  page,
  ratingQuestion,
  SavedLogic,
  textQuestion,
  visitSurveyBuilder,
} from './logicUtils';

describe('Survey logic in the builder', () => {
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

  it('keeps the rules of a rating question after saving and reloading', () => {
    const ratingTitle = 'Rate the service';
    const ratingRow = () =>
      cy.contains('[data-cy="e2e-field-row"]', ratingTitle);

    createSurveyWithFields(
      [
        firstPage(),
        ratingQuestion({ title: ratingTitle }),
        page('Page two'),
        textQuestion('Question on page two'),
        endPage(),
      ],
      (id) => {
        projectId = id;
      }
    ).then((survey) => {
      visitSurveyBuilder(survey);
      cy.dataCy('e2e-field-row').should('have.length', 5);

      ratingRow().click();
      cy.dataCy('e2e-form-builder-logic-tab').click();
      cy.dataCy('e2e-add-rule-button').first().click();
      cy.dataCy('e2e-rule-input-select').find('select').select('Ending');

      ratingRow()
        .find('[data-cy="e2e-field-rule-display"]')
        .contains('Ending')
        .should('exist');

      cy.intercept(
        'PATCH',
        `/web_api/v1/phases/${survey.phaseId}/custom_fields/update_all`
      ).as('updateAll');
      cy.get('form').submit();

      cy.wait('@updateAll').then((interception) => {
        const sentFields: {
          id: string;
          title_multiloc: Record<string, string>;
          logic: SavedLogic;
        }[] = interception.request.body.custom_fields;
        const sentRating = sentFields.find(
          (field) => field.title_multiloc.en === ratingTitle
        );
        const sentPage = sentFields.find(
          (field) => field.title_multiloc.en === 'Page one'
        );
        expect(sentRating?.logic).to.deep.equal({});
        expect(
          sentPage?.logic.jumps?.map((jump) => jump.when.field)
        ).to.deep.equal([sentRating?.id]);

        const savedFields: CustomFieldsResponse = interception.response?.body;
        expect(
          fieldByTitle(savedFields, 'Page one').attributes.logic
        ).to.deep.equal(sentPage?.logic);
      });
      cy.get('[data-testid="feedbackSuccessMessage"]').should('exist');

      cy.reload();
      cy.dataCy('e2e-field-row').should('have.length', 5);
      ratingRow()
        .find('[data-cy="e2e-field-rule-display"]')
        .contains('Ending')
        .should('exist');
      ratingRow().click();
      cy.dataCy('e2e-form-builder-logic-tab').click();
      cy.dataCy('e2e-rule-input-select').should('have.length', 1);

      cy.apiGetSurveyFields(survey.phaseId).then((response) => {
        expect(
          fieldByTitle(response.body, 'Page one').attributes.logic.jumps
        ).to.have.length(1);
      });
    });
  });
});
