import { v4 as uuidv4 } from 'uuid';

import {
  adminRequest,
  createSurveyWithFields,
  CustomFieldsResponse,
  endPage,
  fieldByTitle,
  firstPage,
  LogicSurvey,
  optionByTitle,
  page,
  pickOption,
  selectQuestion,
  textQuestion,
} from './logicUtils';

// "Why red?" shows when Colour is Red; the Blue page only when it is Blue.
const surveyWithDisplayConditions = () => {
  const colour = selectQuestion({
    title: 'Colour',
    options: [
      { id: uuidv4(), title: 'Red' },
      { id: uuidv4(), title: 'Blue' },
    ],
  });
  const [red, blue] = colour.options as { id: string }[];
  const shownFor = (option: { id: string }) => ({
    display: { all: [{ field: colour.id, op: 'one_of', value: [option.id] }] },
  });
  return [
    firstPage(),
    colour,
    { ...textQuestion('Why red?'), logic: shownFor(red) },
    { ...page('Blue page'), logic: shownFor(blue) },
    textQuestion('Why blue?'),
    endPage(),
  ];
};

const displayOf = (fields: CustomFieldsResponse, title: string) =>
  fieldByTitle(fields, title).attributes.logic.display;

const getFields = (phaseId: string) =>
  adminRequest<CustomFieldsResponse>({
    method: 'GET',
    url: `web_api/v1/phases/${phaseId}/custom_fields`,
  }).then((response) => response.body);

// The copy's conditions point at its own question and options, never at the
// source's.
const expectDisplayConditionsCopied = (
  source: CustomFieldsResponse,
  copy: CustomFieldsResponse
) => {
  const copiedColour = fieldByTitle(copy, 'Colour').id;
  expect(copiedColour).not.to.equal(fieldByTitle(source, 'Colour').id);
  expect(displayOf(copy, 'Why red?')).to.deep.equal({
    all: [
      {
        field: copiedColour,
        op: 'one_of',
        value: [optionByTitle(copy, 'Red').id],
      },
    ],
  });
  expect(displayOf(copy, 'Blue page')).to.deep.equal({
    all: [
      {
        field: copiedColour,
        op: 'one_of',
        value: [optionByTitle(copy, 'Blue').id],
      },
    ],
  });
};

describe('Copying survey display conditions', () => {
  const projectIds: string[] = [];
  let source: LogicSurvey;

  beforeEach(() => {
    cy.setAdminLoginCookie();
    createSurveyWithFields(surveyWithDisplayConditions(), (projectId) =>
      projectIds.push(projectId)
    ).then((survey) => {
      source = survey;
    });
  });

  afterEach(() => {
    projectIds.splice(0).forEach((id) => cy.apiRemoveProject(id));
  });

  it('keeps them working when the form is copied into another survey', () => {
    cy.createProjectWithNativeSurveyPhase().then(
      ({ projectId, projectSlug, phaseId }) => {
        projectIds.push(projectId);

        // Where "Use a previous survey" takes the admin once a survey is picked.
        cy.visit(
          `/admin/projects/${projectId}/phases/${phaseId}/survey-form/edit?copy_from=${source.phaseId}`
        );
        cy.dataCy('e2e-field-row').should('contain', 'Why red?');
        cy.intercept(
          'PATCH',
          `/web_api/v1/phases/${phaseId}/custom_fields/update_all`
        ).as('saveCopy');
        cy.get('form').submit();
        cy.wait('@saveCopy').its('response.statusCode').should('eq', 200);

        getFields(phaseId).then((copy) =>
          expectDisplayConditionsCopied(source.fields, copy)
        );

        cy.visit(`/projects/${projectSlug}/surveys/new/${phaseId}`);
        cy.dataCy('e2e-page-number-1').should('exist');
        cy.contains('Why red?').should('not.exist');
        pickOption('Red');
        cy.contains('Why red?').should('exist');
        pickOption('Blue');
        cy.contains('Why red?').should('not.exist');
        cy.dataCy('e2e-next-page').click();
        cy.contains('Why blue?').should('exist');
      }
    );
  });

  it('keeps them working when the project is copied', () => {
    adminRequest<{ data: { id: string } }>({
      method: 'POST',
      url: `web_api/v1/projects/${source.projectId}/copy`,
    })
      .then((response) => {
        const copyId = response.body.data.id;
        projectIds.push(copyId);
        return adminRequest<{ data: { id: string }[] }>({
          method: 'GET',
          url: `web_api/v1/projects/${copyId}/phases`,
        });
      })
      .then((response) => getFields(response.body.data[0].id))
      .then((copy) => expectDisplayConditionsCopied(source.fields, copy));
  });
});
