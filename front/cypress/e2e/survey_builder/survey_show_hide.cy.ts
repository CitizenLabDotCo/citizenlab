import { v4 as uuidv4 } from 'uuid';

import {
  createSurveyWithFields,
  endPage,
  fieldByTitle,
  firstPage,
  goToPreviousPage,
  LogicSurvey,
  multiselectQuestion,
  optionId,
  page,
  pickOption,
  requiredTextQuestion,
  selectQuestion,
  shownWhen,
  textQuestion,
  toggleOption,
  visitSurvey,
} from './logicUtils';

type Idea = Record<string, unknown>;

const keyOf = (survey: LogicSurvey, title: string) =>
  fieldByTitle(survey.fields, title).attributes.key;

const options = (...titles: string[]) =>
  titles.map((title) => ({ id: uuidv4(), title }));

const inputOf = (survey: LogicSurvey, title: string) =>
  cy.get(`#${keyOf(survey, title)}`);

const interceptSaves = () => {
  cy.intercept('POST', '**/phases/*/inputs').as('addIdea');
};

// Every Next saves the response as a draft with a PATCH as well, so wait for
// the one that publishes it, not for the first PATCH that wasn't waited for.
const submit = () => {
  cy.intercept('PATCH', '**/ideas/*', (request) => {
    if (request.body.idea?.publication_status === 'published') {
      request.alias = 'publishIdea';
    }
  });
  cy.clickInputFormPageButton('e2e-submit-form');
  return cy.wait('@publishIdea').then((interception) => {
    const idea: Idea = interception.request.body.idea;
    return idea;
  });
};

describe('Survey show/hide conditions (respondent form)', () => {
  let projectId: string | undefined;

  beforeEach(() => {
    projectId = undefined;
    cy.setAdminLoginCookie();
  });

  afterEach(() => {
    if (projectId) cy.apiRemoveProject(projectId);
  });

  const create = (fields: Record<string, unknown>[]) =>
    createSurveyWithFields(fields, (id) => {
      projectId = id;
    });

  describe('a question and a page that depend on one answer', () => {
    // Page 1: Colour, and "Why red?" (required) only for Red.
    // Page 2: only for Blue. Page 3: everyone.
    // Built per test: field ids are unique across projects.
    const fields = () => {
      const colour = selectQuestion({
        title: 'Colour',
        options: options('Red', 'Blue', 'Green'),
      });
      return [
        firstPage(),
        colour,
        shownWhen(requiredTextQuestion('Why red?'), colour, 'one_of', [
          optionId(colour, 'Red'),
        ]),
        shownWhen(page('Blue page'), colour, 'one_of', [
          optionId(colour, 'Blue'),
        ]),
        textQuestion('About blue'),
        page('Last page'),
        textQuestion('Last question'),
        endPage(),
      ];
    };

    it('shows and hides a question on the same page as the answer changes, and tells screen readers', () => {
      create(fields()).then((survey) => {
        visitSurvey(survey);
        cy.contains('Why red?').should('not.exist');

        pickOption('Red');
        cy.contains('Why red?').should('exist');
        cy.contains('[role="status"]', '1 question was added below.').should(
          'exist'
        );

        inputOf(survey, 'Why red?').type('Cherries');
        pickOption('Blue');
        cy.contains('Why red?').should('not.exist');
        cy.contains(
          '[role="status"]',
          '1 question you answered was removed, and your answer to it was cleared.'
        ).should('exist');

        // Shown again, it starts empty.
        pickOption('Red');
        inputOf(survey, 'Why red?').should('have.value', '');
      });
    });

    it('requires a shown required question, but not a hidden one', () => {
      create(fields()).then((survey) => {
        interceptSaves();
        visitSurvey(survey);

        pickOption('Red');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-1').should('exist');
        cy.contains('Why red?').should('exist');

        pickOption('Green');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-3').should('exist');
      });
    });

    it('skips a hidden page in both directions', () => {
      create(fields()).then((survey) => {
        interceptSaves();
        visitSurvey(survey);

        pickOption('Green');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-3').should('exist');
        cy.contains('About blue').should('not.exist');

        goToPreviousPage();
        cy.dataCy('e2e-page-number-1').should('exist');

        pickOption('Blue');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-2').should('exist');
        cy.contains('About blue').should('exist');
      });
    });

    it('does not send the answer of a question that was hidden again', () => {
      create(fields()).then((survey) => {
        const whyRed = keyOf(survey, 'Why red?');
        interceptSaves();
        visitSurvey(survey);

        pickOption('Red');
        inputOf(survey, 'Why red?').type('Cherries');
        pickOption('Green');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.wait('@addIdea').then((interception) => {
          expect(interception.request.body.idea).not.to.have.property(whyRed);
        });
        cy.dataCy('e2e-page-number-3').should('exist');

        submit().then((idea) => {
          expect(idea).not.to.have.property(whyRed);
        });
        cy.dataCy('e2e-after-submission').should('exist');
      });
    });

    it('does not send the answers of a page that a changed answer hides', () => {
      create(fields()).then((survey) => {
        const aboutBlue = keyOf(survey, 'About blue');
        interceptSaves();
        visitSurvey(survey);

        pickOption('Blue');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-2').should('exist');
        inputOf(survey, 'About blue').type('Like the sea');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-3').should('exist');

        goToPreviousPage();
        goToPreviousPage();
        cy.dataCy('e2e-page-number-1').should('exist');
        pickOption('Green');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-3').should('exist');

        submit().then((idea) => {
          expect(idea).not.to.have.property(aboutBlue);
        });
      });
    });
  });

  describe('display conditions together with jumps', () => {
    // Page 1: Route (Short jumps to the dog page) and Pet.
    // Detour page: Detour.
    // Dog page: only for Dog; ends the survey.
    // Final page: one question for those who answered Detour, one for those
    // who didn't.
    const fields = () => {
      const dogPage = uuidv4();
      const [short, long] = options('Short', 'Long');
      const route = selectQuestion({
        title: 'Route',
        options: [short, long],
        rules: [{ if: short.id, goto: dogPage }],
      });
      const pet = selectQuestion({
        title: 'Pet',
        options: options('Dog', 'Cat'),
      });
      const detour = selectQuestion({
        title: 'Detour',
        options: options('Yes', 'No'),
      });
      return [
        firstPage(),
        route,
        pet,
        page('Detour page'),
        detour,
        shownWhen(
          page('Dog page', { id: dogPage, nextPageId: 'end' }),
          pet,
          'one_of',
          [optionId(pet, 'Dog')]
        ),
        textQuestion('About your dog'),
        page('Final page'),
        shownWhen(textQuestion('Tell us about the detour'), detour, 'present'),
        shownWhen(textQuestion('Why no detour?'), detour, 'absent'),
        endPage(),
      ];
    };

    it('continues after a hidden page that a jump goes to', () => {
      create(fields()).then((survey) => {
        interceptSaves();
        visitSurvey(survey);

        pickOption('Short');
        pickOption('Cat');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-4').should('exist');
        cy.contains('About your dog').should('not.exist');

        goToPreviousPage();
        cy.dataCy('e2e-page-number-1').should('exist');
      });
    });

    it("follows a shown page's own logic, and ignores a hidden page's", () => {
      create(fields()).then((survey) => {
        interceptSaves();
        visitSurvey(survey);

        // Shown, the dog page ends the survey.
        pickOption('Short');
        pickOption('Dog');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-3').should('exist');
        cy.contains('About your dog').should('exist');
        cy.dataCy('e2e-submit-form').should('exist');

        // Hidden, its jump to the end doesn't count.
        goToPreviousPage();
        pickOption('Cat');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-4').should('exist');
      });
    });

    it('treats the answer on a page that a jump now skips as unanswered', () => {
      create(fields()).then((survey) => {
        const detourKey = keyOf(survey, 'Detour');
        interceptSaves();
        visitSurvey(survey);

        pickOption('Long');
        pickOption('Cat');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-2').should('exist');
        pickOption('Yes');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-4').should('exist');
        cy.contains('Tell us about the detour').should('exist');
        cy.contains('Why no detour?').should('not.exist');

        goToPreviousPage();
        goToPreviousPage();
        cy.dataCy('e2e-page-number-1').should('exist');
        pickOption('Short');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-4').should('exist');
        cy.contains('Why no detour?').should('exist');
        cy.contains('Tell us about the detour').should('not.exist');

        submit().then((idea) => {
          expect(idea).not.to.have.property(detourKey);
        });
      });
    });
  });

  describe('a multiple choice question', () => {
    // Page 1: Toppings, "Why cheese?" only when Cheese is among the
    // toppings. Page 2: only when answered without Cheese. Page 3: everyone.
    const fields = () => {
      const toppings = multiselectQuestion({
        title: 'Toppings',
        options: options('Cheese', 'Olives', 'Basil'),
      });
      const cheese = [optionId(toppings, 'Cheese')];
      return [
        firstPage(),
        toppings,
        shownWhen(
          textQuestion('Why cheese?'),
          toppings,
          'contains_any',
          cheese
        ),
        shownWhen(page('No cheese page'), toppings, 'none_of', cheese),
        textQuestion('Why no cheese?'),
        page('Last page'),
        textQuestion('Last question'),
        endPage(),
      ];
    };

    it('shows a question while one of its options is ticked', () => {
      create(fields()).then((survey) => {
        visitSurvey(survey);
        cy.contains('Why cheese?').should('not.exist');

        toggleOption('Olives');
        cy.contains('Why cheese?').should('not.exist');
        toggleOption('Cheese');
        cy.contains('Why cheese?').should('exist');

        toggleOption('Cheese');
        cy.contains('Why cheese?').should('not.exist');
      });
    });

    it('shows a page only when answered without the excluded option', () => {
      create(fields()).then((survey) => {
        interceptSaves();
        visitSurvey(survey);

        // Unanswered: "none of" doesn't match.
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-3').should('exist');
        goToPreviousPage();
        cy.dataCy('e2e-page-number-1').should('exist');

        // Cheese among other toppings: still hidden.
        toggleOption('Olives');
        toggleOption('Cheese');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-3').should('exist');
        goToPreviousPage();
        cy.dataCy('e2e-page-number-1').should('exist');

        toggleOption('Cheese');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.dataCy('e2e-page-number-2').should('exist');
        cy.contains('Why no cheese?').should('exist');
      });
    });
  });

  it('turns Next into Submit when every page left is hidden', () => {
    const more = selectQuestion({
      title: 'Do you want to tell us more?',
      options: options('Yes', 'No'),
    });
    create([
      firstPage(),
      more,
      shownWhen(page('More page'), more, 'one_of', [optionId(more, 'Yes')]),
      textQuestion('Tell us more'),
      endPage(),
    ]).then((survey) => {
      interceptSaves();
      visitSurvey(survey);

      pickOption('No');
      cy.dataCy('e2e-submit-form').should('exist');
      cy.dataCy('e2e-next-page').should('not.exist');

      pickOption('Yes');
      cy.dataCy('e2e-next-page').should('exist');
      cy.clickInputFormPageButton('e2e-next-page');
      cy.contains('Tell us more').should('exist');
    });
  });
});
