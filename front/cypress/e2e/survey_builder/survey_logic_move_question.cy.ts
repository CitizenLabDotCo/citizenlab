import { v4 as uuidv4 } from 'uuid';

import {
  createSurveyWithFields,
  CustomFieldsResponse,
  endPage,
  fieldByTitle,
  firstPage,
  goToPreviousPage,
  LogicSurvey,
  moveQuestionToPage,
  optionId,
  page,
  pickOption,
  savedFields,
  saveSurveyBuilder,
  selectQuestion,
  textQuestion,
  visitSurvey,
  visitSurveyBuilder,
} from './logicUtils';
import {
  closeLogicModal,
  displayRule,
  logicModal,
  openLogicModalFor,
  showLogicTab,
} from './logicModal';

type FieldParams = Record<string, unknown>;

// What happens to logic when a question is dragged to another page in the
// builder:
// - A page's jumps only use questions on that page. A jump that only uses the
//   moved question moves with it to its new page when saving, keeping its
//   order. A jump on several questions can't follow them all, so it is
//   dropped as soon as they are no longer on the same page.
// - A show/hide condition belongs to the question or page it shows, so it
//   moves with that question. It is never dropped silently: when the
//   question it uses no longer comes before it, the builder asks to pick
//   another one.

// Page one: Colour, Pet and "Why?". Second page: "More". Third page: "Last".
const buildForm = () => {
  const colour = selectQuestion({
    title: 'Colour',
    options: [
      { id: uuidv4(), title: 'Red' },
      { id: uuidv4(), title: 'Blue' },
    ],
  });
  const pet = selectQuestion({
    title: 'Pet',
    options: [
      { id: uuidv4(), title: 'Cat' },
      { id: uuidv4(), title: 'Dog' },
    ],
  });
  const thirdPageId = uuidv4();
  const isRed = {
    field: colour.id,
    op: 'one_of',
    value: [optionId(colour, 'Red')],
  };
  const isCat = { field: pet.id, op: 'one_of', value: [optionId(pet, 'Cat')] };

  const fields = ({
    firstPageLogic = {},
    whyLogic = {},
    secondPageLogic = {},
  }: {
    firstPageLogic?: FieldParams;
    whyLogic?: FieldParams;
    secondPageLogic?: FieldParams;
  } = {}) => [
    { ...firstPage(), logic: firstPageLogic },
    colour,
    pet,
    { ...textQuestion('Why?'), logic: whyLogic },
    { ...page('Second page'), logic: secondPageLogic },
    textQuestion('More'),
    page('Third page', { id: thirdPageId }),
    textQuestion('Last'),
    endPage(),
  ];

  return { fields, isRed, isCat, thirdPageId };
};

const logicOf = (fields: CustomFieldsResponse, title: string) =>
  fieldByTitle(fields, title).attributes.logic;

const QUESTION_ERROR = 'Pick a question that comes before this one';

describe('Survey builder: logic of a question that moves to another page', () => {
  let projectId: string | undefined;

  beforeEach(() => {
    projectId = undefined;
    cy.setAdminLoginCookie();
  });

  afterEach(() => {
    if (projectId) cy.apiRemoveProject(projectId);
  });

  const create = (fields: FieldParams[]) =>
    createSurveyWithFields(fields, (id) => {
      projectId = id;
    });

  describe('jumps', () => {
    it("moves a question's jump with it to its new page", () => {
      const { fields, isRed, thirdPageId } = buildForm();
      const jump = { when: { all: [isRed] }, goto: thirdPageId };
      create(fields({ firstPageLogic: { jumps: [jump] } })).then(
        (survey: LogicSurvey) => {
          visitSurveyBuilder(survey);
          moveQuestionToPage(survey, 'Colour', 'Second page');
          saveSurveyBuilder(survey);

          savedFields(survey).then((saved) => {
            expect(logicOf(saved, 'Page one')).to.deep.equal({});
            expect(logicOf(saved, 'Second page')).to.deep.equal({
              jumps: [jump],
            });
          });
        }
      );
    });

    it('moves a jump on several conditions of the moved question with it', () => {
      const { fields, isRed, thirdPageId } = buildForm();
      const colourId = isRed.field;
      const jump = {
        when: { any: [isRed, { field: colourId, op: 'absent' }] },
        goto: thirdPageId,
      };
      create(fields({ firstPageLogic: { jumps: [jump] } })).then((survey) => {
        visitSurveyBuilder(survey);
        moveQuestionToPage(survey, 'Colour', 'Second page');
        saveSurveyBuilder(survey);

        savedFields(survey).then((saved) => {
          expect(logicOf(saved, 'Page one')).to.deep.equal({});
          expect(logicOf(saved, 'Second page')).to.deep.equal({
            jumps: [jump],
          });
        });
      });
    });

    it("keeps a page's jumps when a question they don't use moves", () => {
      const { fields, isRed, thirdPageId } = buildForm();
      const jump = { when: { all: [isRed] }, goto: thirdPageId };
      create(fields({ firstPageLogic: { jumps: [jump] } })).then((survey) => {
        visitSurveyBuilder(survey);
        moveQuestionToPage(survey, 'Pet', 'Second page');
        saveSurveyBuilder(survey);

        savedFields(survey).then((saved) => {
          expect(logicOf(saved, 'Page one')).to.deep.equal({ jumps: [jump] });
          expect(logicOf(saved, 'Second page')).to.deep.equal({});
        });
      });
    });

    it('drops a jump on two questions as soon as one of them moves to another page', () => {
      const { fields, isRed, isCat, thirdPageId } = buildForm();
      const jump = { when: { any: [isRed, isCat] }, goto: thirdPageId };
      create(fields({ firstPageLogic: { jumps: [jump] } })).then((survey) => {
        visitSurveyBuilder(survey);
        moveQuestionToPage(survey, 'Pet', 'Second page');

        // Gone before saving: the first page has no rules left.
        openLogicModalFor('Page one');
        showLogicTab('Go to');
        logicModal()
          .find('[data-cy="e2e-logic-jump-rule"]')
          .should('not.exist');
        closeLogicModal();

        saveSurveyBuilder(survey);
        savedFields(survey).then((saved) => {
          expect(logicOf(saved, 'Page one')).to.deep.equal({});
          expect(logicOf(saved, 'Second page')).to.deep.equal({});
        });
      });
    });

    it('does not bring a dropped jump on two questions back when the question moves back', () => {
      const { fields, isRed, isCat, thirdPageId } = buildForm();
      const jump = { when: { all: [isRed, isCat] }, goto: thirdPageId };
      create(fields({ firstPageLogic: { jumps: [jump] } })).then((survey) => {
        visitSurveyBuilder(survey);
        moveQuestionToPage(survey, 'Pet', 'Second page');
        moveQuestionToPage(survey, 'Pet', 'Page one');
        saveSurveyBuilder(survey);

        savedFields(survey).then((saved) => {
          expect(logicOf(saved, 'Page one')).to.deep.equal({});
        });
      });
    });

    it('keeps a jump on a single question that moves away and back before saving', () => {
      const { fields, isRed, thirdPageId } = buildForm();
      const jump = { when: { all: [isRed] }, goto: thirdPageId };
      create(fields({ firstPageLogic: { jumps: [jump] } })).then((survey) => {
        visitSurveyBuilder(survey);
        moveQuestionToPage(survey, 'Colour', 'Second page');
        moveQuestionToPage(survey, 'Colour', 'Page one');
        saveSurveyBuilder(survey);

        savedFields(survey).then((saved) => {
          expect(logicOf(saved, 'Page one')).to.deep.equal({ jumps: [jump] });
          expect(logicOf(saved, 'Second page')).to.deep.equal({});
        });
      });
    });
  });

  describe('show/hide conditions', () => {
    it('keeps the condition of a question that moves to a later page', () => {
      const { fields, isRed, isCat } = buildForm();
      const display = { any: [isRed, isCat] };
      create(fields({ whyLogic: { display } })).then((survey) => {
        visitSurveyBuilder(survey);
        moveQuestionToPage(survey, 'Why?', 'Second page');
        saveSurveyBuilder(survey);

        savedFields(survey).then((saved) => {
          expect(logicOf(saved, 'Why?')).to.deep.equal({ display });
        });

        // "Why?" is on the second page now, still only for red or cats.
        visitSurvey(survey);
        pickOption('Blue');
        pickOption('Dog');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.contains('More').should('exist');
        cy.contains('Why?').should('not.exist');
        goToPreviousPage();
        pickOption('Cat');
        cy.clickInputFormPageButton('e2e-next-page');
        cy.contains('Why?').should('exist');
      });
    });

    it("keeps a page's condition when one of the page's questions moves to another page", () => {
      const { fields, isRed } = buildForm();
      create(fields({ secondPageLogic: { display: { all: [isRed] } } })).then(
        (survey) => {
          visitSurveyBuilder(survey);
          moveQuestionToPage(survey, 'More', 'Third page');
          saveSurveyBuilder(survey);

          savedFields(survey).then((saved) => {
            expect(logicOf(saved, 'Second page')).to.deep.equal({
              display: { all: [isRed] },
            });
          });
        }
      );
    });

    it('asks for another question when the question a condition uses moves after it', () => {
      const { fields, isRed, isCat } = buildForm();
      create(fields({ whyLogic: { display: { all: [isRed, isCat] } } })).then(
        (survey) => {
          visitSurveyBuilder(survey);
          moveQuestionToPage(survey, 'Pet', 'Second page');

          // Kept, so the admin sees what to fix, with an error on Pet only.
          openLogicModalFor('Why?');
          displayRule()
            .find('[data-cy="e2e-logic-condition-question"]')
            .should('have.length', 2);
          displayRule().should('contain', QUESTION_ERROR);
          displayRule()
            .find('[data-cy="e2e-logic-condition-question"]')
            .eq(0)
            .should('not.contain', QUESTION_ERROR);

          // Without the Pet condition, Why? is shown for red only.
          displayRule()
            .find('[data-cy="e2e-logic-remove-condition"]')
            .eq(1)
            .click();
          displayRule().should('not.contain', QUESTION_ERROR);
          closeLogicModal();

          saveSurveyBuilder(survey);
          savedFields(survey).then((saved) => {
            expect(logicOf(saved, 'Why?')).to.deep.equal({
              display: { all: [isRed] },
            });
          });
        }
      );
    });

    it('asks for another question when a page condition uses a question moved onto that page', () => {
      const { fields, isRed } = buildForm();
      create(fields({ secondPageLogic: { display: { all: [isRed] } } })).then(
        (survey) => {
          visitSurveyBuilder(survey);
          moveQuestionToPage(survey, 'Colour', 'Second page');

          openLogicModalFor('Second page');
          showLogicTab('Show and hide');
          displayRule().should('contain', QUESTION_ERROR);
        }
      );
    });
  });
});
