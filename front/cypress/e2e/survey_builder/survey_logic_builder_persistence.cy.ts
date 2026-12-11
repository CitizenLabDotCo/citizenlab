import {
  createSurveyWithFields,
  CustomFieldsResponse,
  endPage,
  fieldByTitle,
  firstPage,
  goToPreviousPage,
  page,
  pickSentiment,
  ratingQuestion,
  SavedLogic,
  sentimentQuestion,
  textQuestion,
  visitSurvey,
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

  it('adds jumps on a sentiment question, and the survey follows them', () => {
    const sentimentTitle = 'How was your visit?';

    createSurveyWithFields(
      [
        firstPage(),
        sentimentQuestion({ title: sentimentTitle }),
        page('Bad visit'),
        textQuestion('What went wrong?'),
        page('Good visit'),
        textQuestion('What did you like?'),
        endPage(),
      ],
      (id) => {
        projectId = id;
      }
    ).then((survey) => {
      const visit = fieldByTitle(survey.fields, sentimentTitle);
      const goodVisit = fieldByTitle(survey.fields, 'Good visit');
      const ending = fieldByTitle(
        survey.fields,
        'Thank you for sharing your input!'
      );
      visitSurveyBuilder(survey);

      cy.contains('[data-cy="e2e-field-row"]', sentimentTitle).click();
      cy.dataCy('e2e-form-builder-logic-tab').click();
      // One rule per point (1 to 5), then "any other answer" and "no answer".
      cy.dataCy('e2e-add-rule-button').should('have.length', 7);
      cy.dataCy('e2e-add-rule-button').last().click();
      cy.dataCy('e2e-rule-input-select').find('select').select('Ending');
      // The "no answer" button is gone, so the fifth one is still point 5.
      cy.dataCy('e2e-add-rule-button').eq(4).click();
      cy.dataCy('e2e-rule-input-select')
        .first()
        .find('select')
        .select(goodVisit.id);

      cy.intercept(
        'PATCH',
        `/web_api/v1/phases/${survey.phaseId}/custom_fields/update_all`
      ).as('updateAll');
      cy.get('form').submit();
      cy.wait('@updateAll').its('response.statusCode').should('eq', 200);

      cy.apiGetSurveyFields(survey.phaseId).then((response) => {
        const body: CustomFieldsResponse = response.body;
        expect(
          fieldByTitle(body, 'Page one').attributes.logic.jumps
        ).to.have.deep.members([
          { when: { field: visit.id, op: 'eq', value: 5 }, goto: goodVisit.id },
          { when: { field: visit.id, op: 'absent' }, goto: ending.id },
        ]);
      });

      visitSurvey(survey);
      // No answer: the survey ends here.
      cy.dataCy('e2e-submit-form').should('exist');
      cy.dataCy('e2e-next-page').should('not.exist');

      pickSentiment(5);
      cy.clickInputFormPageButton('e2e-next-page');
      cy.dataCy('e2e-page-number-3').should('exist');
      cy.contains('What did you like?').should('exist');

      // A point without a rule goes to the next page.
      goToPreviousPage();
      cy.dataCy('e2e-page-number-1').should('exist');
      pickSentiment(1);
      cy.clickInputFormPageButton('e2e-next-page');
      cy.dataCy('e2e-page-number-2').should('exist');
      cy.contains('What went wrong?').should('exist');
    });
  });
});
