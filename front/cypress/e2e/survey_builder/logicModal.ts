// Drives the logic modal of the survey builder (advanced_survey_logic, which
// the e2e seeds turn on).

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const exactly = (text: string) => new RegExp(`^\\s*${escapeRegExp(text)}\\s*$`);

export const logicModal = () => cy.dataCy('e2e-logic-modal');

// Opens the logic of a row on the canvas from its settings panel.
export const openLogicModal = (row: () => Cypress.Chainable<JQuery>) => {
  row().click();
  cy.dataCy('e2e-form-builder-close-settings')
    .parent()
    .find('[data-cy="e2e-show-logic"]')
    .click();
  logicModal().should('be.visible');
};

export const openLogicModalFor = (title: string) =>
  openLogicModal(() => cy.contains('[data-cy="e2e-field-row"]', title));

export const closeLogicModal = () => {
  logicModal().find('[data-cy="e2e-modal-close-button"]').click();
  logicModal().should('not.exist');
};

export const showLogicTab = (name: 'Go to' | 'Show and hide') => {
  logicModal().contains('[role="tab"]', name).click();
};

// Picks an option of a design-system Select or MultiSelect. A MultiSelect's
// list stays open, so it is closed afterwards.
export const pickInSelect = (
  select: Cypress.Chainable<JQuery>,
  labels: string | string[]
) => {
  select.find('button').first().click();
  (Array.isArray(labels) ? labels : [labels]).forEach((label) => {
    cy.contains('[role="option"]', exactly(label)).click();
  });
  closeList();
};

// A Select closes on a pick, a MultiSelect only on Escape. The list fades in
// from opacity 0, so a `:visible` check can miss one that just opened, and
// focus can sit outside it after a re-render: Escape goes to the list itself.
const closeList = () => {
  cy.get('body').then(($body) => {
    if (
      $body.find('[role="listbox"][aria-multiselectable="true"]').length > 0
    ) {
      cy.get('[role="listbox"]').should('be.visible').trigger('keydown', {
        key: 'Escape',
        code: 'Escape',
        keyCode: 27,
        eventConstructor: 'KeyboardEvent',
      });
    }
  });
  cy.get('[role="listbox"]').should('not.exist');
};

// Leaves only this answer picked in a MultiSelect: a new condition starts with
// the first answer picked.
const pickOnly = (select: Cypress.Chainable<JQuery>, label: string) => {
  select.find('button').first().click();
  cy.get('[role="listbox"] [role="option"]').then(($options) => {
    const toggled = $options
      .toArray()
      .filter(
        (option) =>
          exactly(label).test(option.textContent ?? '') !==
          (option.getAttribute('aria-selected') === 'true')
      )
      .map((option) => (option.textContent ?? '').trim());
    toggled.forEach((text) => {
      cy.contains('[role="option"]', exactly(text)).click();
    });
  });
  closeList();
};

export const jumpRule = (index: number) =>
  logicModal().find('[data-cy="e2e-logic-jump-rule"]').eq(index);

export const displayRule = (index = 0) =>
  logicModal().find('[data-cy="e2e-logic-display-rule"]').eq(index);

export const addJumpRule = () => {
  logicModal().find('[data-cy="e2e-logic-add-rule"]').click();
};

type RuleChoice = {
  question?: string;
  operator?: string;
  answer?: string;
  answers?: string[];
  number?: number;
  goTo?: string;
};

// Sets the fields of a rule card that is open; what isn't given stays.
export const setCondition = (
  card: () => Cypress.Chainable<JQuery>,
  { question, operator, answer, answers, number }: RuleChoice
) => {
  if (question) {
    pickInSelect(
      card().find('[data-cy="e2e-logic-condition-question"]'),
      question
    );
  }
  if (operator) {
    pickInSelect(
      card().find('[data-cy="e2e-logic-condition-operator"]'),
      operator
    );
  }
  if (answer) {
    pickOnly(card().find('[data-cy="e2e-logic-condition-answers"]'), answer);
  }
  if (answers) {
    pickInSelect(
      card().find('[data-cy="e2e-logic-condition-answers"]'),
      answers
    );
  }
  if (number !== undefined) {
    card()
      .find('input[aria-label="Number"]')
      .clear()
      .type(String(number))
      .blur();
  }
};

// Adds a rule on the Go to tab and sets it up. A new rule starts on the
// question the modal was opened from.
export const addJump = (choice: RuleChoice) => {
  logicModal()
    .then(($modal) => $modal.find('[data-cy="e2e-logic-jump-rule"]').length)
    .then((before) => {
      addJumpRule();
      logicModal()
        .find('[data-cy="e2e-logic-jump-rule"]')
        .should('have.length', before + 1);
      const card = () => jumpRule(before);
      setCondition(card, choice);
      if (choice.goTo) {
        pickInSelect(
          card().find('[data-cy="e2e-logic-jump-target"]'),
          choice.goTo
        );
      }
    });
};

// "After this page, go to" without rules, "Otherwise, go to" with them.
export const setPageNext = (target: string) => {
  pickInSelect(logicModal().find('[data-cy="e2e-logic-otherwise"]'), target);
};

export const pageNextShows = (target: string) => {
  logicModal()
    .find('[data-cy="e2e-logic-otherwise"] button')
    .first()
    .should('contain', target);
};

// Adds a show/hide condition for a question (or 'This page') of the page.
export const addDisplayCondition = (
  forField: string,
  choice: Omit<RuleChoice, 'goTo'>
) => {
  showLogicTab('Show and hide');
  logicModal().find('[data-cy="e2e-logic-add-condition"]').click();
  cy.contains('[role="menuitem"]', exactly(forField)).click();
  const card = () =>
    logicModal()
      .find('[data-cy="e2e-logic-display-rule"]')
      .filter(
        forField === 'This page'
          ? ':contains("Show this page")'
          : `:contains("Show ${forField}")`
      );
  setCondition(card, choice);
};

// Adds answers to the first show/hide condition, which must take several.
export const addDisplayAnswers = (...labels: string[]) => {
  pickInSelect(
    displayRule().find('[data-cy="e2e-logic-condition-answers"]'),
    labels
  );
};

export const deleteDisplayCondition = (index = 0) => {
  displayRule(index).find('[aria-label="Condition actions"]').click();
  cy.contains('[role="menuitem"]', 'Delete').click();
};
