import { v4 as uuidv4 } from 'uuid';

import {
  createSurveyWithFields,
  endPage,
  fieldByTitle,
  firstPage,
  goToPreviousPage,
  LogicSurvey,
  optionByTitle,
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
  addDisplayCondition,
  addJump,
  closeLogicModal,
  displayRule,
  jumpRule,
  openLogicModalFor,
  pickInSelect,
} from './logicModal';

type FieldParams = Record<string, unknown>;

// Page one: Colour, Pet and "Why?". Second page: "More". Third page: "Last".
// Each test adds its logic to these.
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

// The ids the builder saves for "Colour is Red" and "Pet is Cat".
const savedConditions = (survey: LogicSurvey) => ({
  isRed: {
    field: fieldByTitle(survey.fields, 'Colour').id,
    op: 'one_of',
    value: [optionByTitle(survey.fields, 'Red').id],
  },
  isCat: {
    field: fieldByTitle(survey.fields, 'Pet').id,
    op: 'one_of',
    value: [optionByTitle(survey.fields, 'Cat').id],
  },
});

// Adds a second condition to the rule card, on Pet (the new one starts on the
// first question it can use), and makes either condition enough.
const addPetIsCatAsAlternative = (card: () => Cypress.Chainable<JQuery>) => {
  card().find('[data-cy="e2e-logic-add-rule-condition"]').click();
  pickInSelect(
    card().find('[data-cy="e2e-logic-condition-question"]').eq(1),
    'Pet'
  );
  pickInSelect(
    card().find('[data-cy="e2e-logic-condition-match"]'),
    'At least one condition must be true'
  );
  card().should('contain', 'Or');
};

const goToNextPage = () => cy.clickInputFormPageButton('e2e-next-page');

describe('Survey logic on several conditions', () => {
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

  describe('at least one condition (or)', () => {
    it('jumps when either condition is true', () => {
      const { fields, isRed, isCat, thirdPageId } = buildForm();
      create(
        fields({
          firstPageLogic: {
            jumps: [{ when: { any: [isRed, isCat] }, goto: thirdPageId }],
          },
        })
      ).then((survey) => {
        visitSurvey(survey);

        pickOption('Red');
        pickOption('Dog');
        goToNextPage();
        cy.contains('Last').should('exist');
        cy.contains('More').should('not.exist');

        goToPreviousPage();
        pickOption('Blue');
        pickOption('Cat');
        goToNextPage();
        cy.contains('Last').should('exist');
        cy.contains('More').should('not.exist');

        goToPreviousPage();
        pickOption('Dog');
        goToNextPage();
        cy.contains('More').should('exist');
        cy.contains('Last').should('not.exist');
      });
    });

    it('shows a question when either condition is true', () => {
      const { fields, isRed, isCat } = buildForm();
      create(fields({ whyLogic: { display: { any: [isRed, isCat] } } })).then(
        (survey) => {
          visitSurvey(survey);
          cy.contains('Why?').should('not.exist');

          pickOption('Blue');
          pickOption('Dog');
          cy.contains('Why?').should('not.exist');

          pickOption('Red');
          cy.contains('Why?').should('exist');

          pickOption('Blue');
          cy.contains('Why?').should('not.exist');

          pickOption('Cat');
          cy.contains('Why?').should('exist');
        }
      );
    });

    it('shows a page when either condition is true, and skips it otherwise', () => {
      const { fields, isRed, isCat } = buildForm();
      create(
        fields({ secondPageLogic: { display: { any: [isRed, isCat] } } })
      ).then((survey) => {
        visitSurvey(survey);

        pickOption('Blue');
        pickOption('Dog');
        goToNextPage();
        cy.contains('Last').should('exist');
        cy.contains('More').should('not.exist');

        goToPreviousPage();
        pickOption('Cat');
        goToNextPage();
        cy.contains('More').should('exist');

        goToPreviousPage();
        pickOption('Red');
        pickOption('Dog');
        goToNextPage();
        cy.contains('More').should('exist');
      });
    });

    it('sets up a jump on either of two questions in the builder', () => {
      const { fields } = buildForm();
      create(fields()).then((survey) => {
        const { isRed, isCat } = savedConditions(survey);
        visitSurveyBuilder(survey);

        openLogicModalFor('Colour');
        addJump({ answer: 'Red', goTo: 'Page 3: Third page' });
        addPetIsCatAsAlternative(() => jumpRule(0));
        closeLogicModal();

        saveSurveyBuilder(survey);
        savedFields(survey).then((saved) => {
          expect(
            fieldByTitle(saved, 'Page one').attributes.logic
          ).to.deep.equal({
            jumps: [
              {
                when: { any: [isRed, isCat] },
                goto: fieldByTitle(survey.fields, 'Third page').id,
              },
            ],
          });
        });

        visitSurvey(survey);
        pickOption('Blue');
        pickOption('Cat');
        goToNextPage();
        cy.contains('Last').should('exist');
      });
    });

    it('sets up a question shown for either of two answers in the builder, and removes a condition', () => {
      const { fields } = buildForm();
      create(fields()).then((survey) => {
        const { isRed, isCat } = savedConditions(survey);
        visitSurveyBuilder(survey);

        openLogicModalFor('Why?');
        addDisplayCondition('Why?', {
          question: 'Colour',
          operator: 'is one of',
        });
        addPetIsCatAsAlternative(() => displayRule());
        // A third condition, removed again.
        displayRule().find('[data-cy="e2e-logic-add-rule-condition"]').click();
        displayRule()
          .find('[data-cy="e2e-logic-remove-condition"]')
          .should('have.length', 3)
          .eq(2)
          .click();
        displayRule()
          .find('[data-cy="e2e-logic-remove-condition"]')
          .should('have.length', 2);
        closeLogicModal();

        saveSurveyBuilder(survey);
        savedFields(survey).then((saved) => {
          expect(
            fieldByTitle(saved, 'Why?').attributes.logic.display
          ).to.deep.equal({ any: [isRed, isCat] });
        });

        visitSurvey(survey);
        cy.contains('Why?').should('not.exist');
        pickOption('Cat');
        cy.contains('Why?').should('exist');
      });
    });

    it('sets up a page shown for either of two answers in the builder', () => {
      const { fields } = buildForm();
      create(fields()).then((survey) => {
        const { isRed, isCat } = savedConditions(survey);
        visitSurveyBuilder(survey);

        openLogicModalFor('Second page');
        addDisplayCondition('This page', {
          question: 'Colour',
          operator: 'is one of',
        });
        addPetIsCatAsAlternative(() => displayRule());
        closeLogicModal();

        saveSurveyBuilder(survey);
        savedFields(survey).then((saved) => {
          expect(
            fieldByTitle(saved, 'Second page').attributes.logic.display
          ).to.deep.equal({ any: [isRed, isCat] });
        });

        visitSurvey(survey);
        pickOption('Blue');
        pickOption('Dog');
        goToNextPage();
        cy.contains('Last').should('exist');
      });
    });
  });

  describe('all conditions (and)', () => {
    it('jumps only when both conditions are true', () => {
      const { fields, isRed, isCat, thirdPageId } = buildForm();
      create(
        fields({
          firstPageLogic: {
            jumps: [{ when: { all: [isRed, isCat] }, goto: thirdPageId }],
          },
        })
      ).then((survey) => {
        visitSurvey(survey);
        pickOption('Red');
        pickOption('Dog');
        goToNextPage();
        cy.contains('More').should('exist');

        goToPreviousPage();
        pickOption('Cat');
        goToNextPage();
        cy.contains('Last').should('exist');
        cy.contains('More').should('not.exist');
      });
    });

    it('shows a question only when both conditions are true', () => {
      const { fields, isRed, isCat } = buildForm();
      create(fields({ whyLogic: { display: { all: [isRed, isCat] } } })).then(
        (survey) => {
          visitSurvey(survey);
          pickOption('Red');
          cy.contains('Why?').should('not.exist');
          pickOption('Cat');
          cy.contains('Why?').should('exist');
          pickOption('Blue');
          cy.contains('Why?').should('not.exist');
        }
      );
    });
  });
});
