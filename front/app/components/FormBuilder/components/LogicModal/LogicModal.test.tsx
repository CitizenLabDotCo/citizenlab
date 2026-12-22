import React, { useState } from 'react';

import { IFlatCustomField } from 'api/custom_fields/types';

import { jumpsOf } from 'components/FormBuilder/edit/jumps';

import { Condition, Rule, Jump } from 'utils/formLogic/types';
import { makeCustomField } from 'utils/testUtils/customFields';
import { render, screen, userEvent, within } from 'utils/testUtils/rtl';

import LogicModal, { LogicModalTarget } from '.';

const option = (id: string, title: string) => ({
  id,
  title_multiloc: { en: title },
});

const page = (id: string, title: string, jumps: Jump[] = []) =>
  makeCustomField({
    id,
    input_type: 'page',
    title_multiloc: { en: title },
    logic: jumps.length > 0 ? { jumps } : {},
  });

const question = (id: string, title: string) =>
  makeCustomField({
    id,
    input_type: 'select',
    title_multiloc: { en: title },
    options: [option(`${id}-yes`, 'Yes'), option(`${id}-no`, 'No')],
  });

const form = (jumps: Jump[]) => [
  page('p1', 'About you', jumps),
  question('car', 'Do you own a car?'),
  question('bike', 'Do you cycle?'),
  page('p2', 'Driving'),
  page('p3', 'Cycling'),
  makeCustomField({
    id: 'end',
    key: 'form_end',
    input_type: 'page',
    title_multiloc: { en: 'Thank you' },
  }),
];

const carIsYes: Condition = { field: 'car', op: 'one_of', value: ['car-yes'] };
const bikeIsYes: Condition = {
  field: 'bike',
  op: 'one_of',
  value: ['bike-yes'],
};
const carYes: Jump = { when: { all: [carIsYes] }, goto: 'p2' };
const bikeYes: Jump = { when: { all: [bikeIsYes] }, goto: 'p3' };

let latest: IFlatCustomField[] = [];

const Harness = ({
  initial,
  target,
}: {
  initial: IFlatCustomField[];
  target: LogicModalTarget;
}) => {
  const [fields, setFields] = useState(initial);
  latest = fields;
  return (
    <LogicModal
      fields={fields}
      target={target}
      onFieldsChange={(update) => setFields(update)}
      onClose={() => {}}
    />
  );
};

const gotos = () => {
  const p1 = latest.find(({ id }) => id === 'p1');
  return p1 ? jumpsOf(p1).map(({ goto }) => goto) : [];
};

const rules = () =>
  Array.from(
    document.querySelectorAll<HTMLElement>('[data-cy="e2e-logic-jump-rule"]')
  );

// jsdom has no Web Animations; the segmented tabs animate their indicator.
beforeAll(() => {
  Element.prototype.getAnimations = () => [];
});

describe('LogicModal', () => {
  it('opens and highlights the rules of the question it was opened from', () => {
    render(
      <Harness
        initial={form([carYes, bikeYes])}
        target={{ pageId: 'p1', questionId: 'bike' }}
      />
    );

    const [first, second] = rules();
    expect(first).not.toHaveAttribute('data-expanded');
    expect(first).not.toHaveAttribute('data-highlighted');
    expect(second).toHaveAttribute('data-expanded');
    expect(second).toHaveAttribute('data-highlighted');
  });

  it('opens a rule whose page is no longer after it, and still shows that page', () => {
    const carToP1: Jump = { when: { all: [carIsYes] }, goto: 'p1' };
    render(
      <Harness initial={form([carToP1, bikeYes])} target={{ pageId: 'p1' }} />
    );

    const [invalid, valid] = rules();
    expect(invalid).toHaveAttribute('data-expanded');
    expect(invalid).toHaveTextContent('About you');
    expect(invalid).not.toHaveTextContent('…');
    expect(
      within(invalid).getAllByText('Pick a page after this one').length
    ).toBeGreaterThan(0);
    expect(valid).not.toHaveAttribute('data-expanded');
  });

  it('keeps every rule closed when opened from the page', () => {
    render(
      <Harness initial={form([carYes, bikeYes])} target={{ pageId: 'p1' }} />
    );

    rules().forEach((rule) =>
      expect(rule).not.toHaveAttribute('data-expanded')
    );
  });

  it('sums up a rule on several answers, worded as in display conditions', () => {
    const carAny: Jump = {
      when: {
        all: [{ field: 'car', op: 'one_of', value: ['car-yes', 'car-no'] }],
      },
      goto: 'p2',
    };
    render(<Harness initial={form([carAny])} target={{ pageId: 'p1' }} />);

    expect(
      screen.getByText('If Do you own a car? is one of Yes or No')
    ).toBeInTheDocument();
  });

  it('lets a rule pick several answers', async () => {
    const user = userEvent.setup();
    render(
      <Harness
        initial={form([carYes])}
        target={{ pageId: 'p1', questionId: 'car' }}
      />
    );

    await user.click(screen.getByRole('button', { name: /Answers/ }));
    await user.click(await screen.findByRole('option', { name: 'No' }));

    const p1 = latest.find(({ id }) => id === 'p1');
    expect(p1 && jumpsOf(p1)[0].when).toEqual({
      all: [{ field: 'car', op: 'one_of', value: ['car-yes', 'car-no'] }],
    });
  });

  it('adds a rule at the end', async () => {
    const user = userEvent.setup();
    render(<Harness initial={form([carYes])} target={{ pageId: 'p1' }} />);

    await user.click(screen.getByRole('button', { name: 'Add rule' }));

    expect(gotos()).toHaveLength(2);
    expect(gotos()[0]).toBe('p2');
  });

  it('moves a rule down from its menu', async () => {
    const user = userEvent.setup();
    render(
      <Harness initial={form([carYes, bikeYes])} target={{ pageId: 'p1' }} />
    );

    const [first] = rules();
    await user.click(
      within(first).getByRole('button', { name: 'Rule actions' })
    );
    await user.click(screen.getByRole('menuitem', { name: 'Move down' }));

    expect(gotos()).toEqual(['p3', 'p2']);
  });

  it('says which rule runs first and lets a later rule go first', async () => {
    const user = userEvent.setup();
    const carGoesToEnd = { ...carYes, goto: 'end' };
    render(
      <Harness
        initial={form([carYes, carGoesToEnd])}
        target={{ pageId: 'p1', questionId: 'car' }}
      />
    );

    expect(
      screen.getByText('Rule 1 runs first when both apply.')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Run this first' }));

    expect(gotos()).toEqual(['end', 'p2']);
  });

  describe('a rule on several conditions', () => {
    const p1Jumps = () => {
      const p1 = latest.find(({ id }) => id === 'p1');
      return p1 ? jumpsOf(p1) : [];
    };

    it('adds a condition, makes any of them enough, and removes one', async () => {
      const user = userEvent.setup();
      render(
        <Harness
          initial={form([carYes])}
          target={{ pageId: 'p1', questionId: 'car' }}
        />
      );

      await user.click(
        screen.getByRole('button', { name: 'Add another condition' })
      );
      expect(p1Jumps()[0].when).toEqual({
        all: [carIsYes, carIsYes],
      });
      expect(screen.getByText('And')).toBeInTheDocument();

      await user.click(
        screen.getByRole('button', { name: /Which conditions must be true/ })
      );
      await user.click(
        await screen.findByRole('option', {
          name: 'At least one condition must be true',
        })
      );
      expect(p1Jumps()[0].when).toEqual({
        any: [carIsYes, carIsYes],
      });
      expect(screen.getByText('Or')).toBeInTheDocument();

      await user.click(
        screen.getAllByRole('button', { name: 'Remove condition' })[1]
      );
      expect(p1Jumps()[0].when).toEqual(carYes.when);
      expect(
        screen.queryByRole('button', { name: 'Remove condition' })
      ).not.toBeInTheDocument();
    });

    it('sums up a rule by its first condition and how many more it has', () => {
      const both: Jump = {
        when: { all: [carIsYes, bikeIsYes] },
        goto: 'p3',
      };
      render(<Harness initial={form([both])} target={{ pageId: 'p1' }} />);

      expect(
        screen.getByText(
          'If Do you own a car? is one of Yes, and 1 more condition'
        )
      ).toBeInTheDocument();
    });

    it('allows no more than 20 conditions', () => {
      const many: Jump = {
        when: { all: Array.from({ length: 20 }, () => carIsYes) },
        goto: 'p3',
      };
      render(
        <Harness
          initial={form([many])}
          target={{ pageId: 'p1', questionId: 'car' }}
        />
      );

      expect(
        screen.getByRole('button', { name: 'Add another condition' })
      ).toHaveAttribute('aria-disabled', 'true');
    });

    it('says which rule runs first when their conditions can match together', () => {
      const both: Jump = {
        when: { all: [carIsYes, bikeIsYes] },
        goto: 'end',
      };
      render(
        <Harness
          initial={form([carYes, both])}
          target={{ pageId: 'p1', questionId: 'car' }}
        />
      );

      expect(
        screen.getByText('Rule 1 runs first when both apply.')
      ).toBeInTheDocument();
    });
  });

  describe('on a matrix question', () => {
    const matrix = makeCustomField({
      id: 'matrix',
      input_type: 'matrix_linear_scale',
      title_multiloc: { en: 'Your street' },
      maximum: 3,
      linear_scale_label_1_multiloc: { en: 'Very poor' },
      matrix_statements: [
        { id: 'safety', key: 'safety', title_multiloc: { en: 'Safety' } },
        { id: 'clean', key: 'clean', title_multiloc: { en: 'Cleanliness' } },
      ],
    });
    const withMatrix = (jumps: Jump[]) => [
      page('p1', 'About you', jumps),
      matrix,
      ...form([]).slice(3),
    ];
    const cleanIsPoor: Jump = {
      when: {
        all: [
          { field: 'matrix', statement: 'clean', op: 'one_of', value: [1] },
        ],
      },
      goto: 'p2',
    };

    it('sums up a rule with its statement and the label of its answer', () => {
      render(
        <Harness
          initial={withMatrix([cleanIsPoor])}
          target={{ pageId: 'p1' }}
        />
      );

      expect(
        screen.getByText('If Your street: Cleanliness is one of 1 - Very poor')
      ).toBeInTheDocument();
    });

    it('moves a rule to another statement, keeping its answer', async () => {
      const user = userEvent.setup();
      render(
        <Harness
          initial={withMatrix([cleanIsPoor])}
          target={{ pageId: 'p1', questionId: 'matrix' }}
        />
      );

      await user.click(screen.getByRole('button', { name: /Statement$/ }));
      await user.click(await screen.findByRole('option', { name: 'Safety' }));

      const p1 = latest.find(({ id }) => id === 'p1');
      expect(p1 && jumpsOf(p1)[0].when).toEqual({
        all: [
          { field: 'matrix', statement: 'safety', op: 'one_of', value: [1] },
        ],
      });
    });
  });

  describe('Show and hide', () => {
    const shownWhenCarIsYes: Rule = { all: [carIsYes] };
    const shownWhenCar = (fields: IFlatCustomField[]) =>
      fields.map((field) =>
        field.id === 'bike'
          ? { ...field, logic: { display: shownWhenCarIsYes } }
          : field
      );

    const display = (id: string) =>
      latest.find((field) => field.id === id)?.logic.display;

    it('opens on the condition of the question it was opened from', () => {
      render(
        <Harness
          initial={shownWhenCar(form([]))}
          target={{ pageId: 'p1', questionId: 'bike' }}
        />
      );

      expect(
        screen.getByRole('tab', { name: 'Show and hide (1)' })
      ).toHaveAttribute('aria-selected', 'true');
      const card = document.querySelector('[data-cy="e2e-logic-display-rule"]');
      expect(card).toHaveAttribute('data-expanded');
      expect(card).toHaveAttribute('data-highlighted');
    });

    it('opens on Show and hide for a question that cannot jump', () => {
      const withText = [
        ...form([]).slice(0, 3),
        makeCustomField({ id: 'notes', input_type: 'text' }),
        ...form([]).slice(3),
      ];
      render(
        <Harness
          initial={withText}
          target={{ pageId: 'p1', questionId: 'notes' }}
        />
      );

      expect(
        screen.getByRole('tab', { name: 'Show and hide (0)' })
      ).toHaveAttribute('aria-selected', 'true');
    });

    it('opens on Go to for a number question, which can jump', () => {
      const withNumber = [
        ...form([]).slice(0, 3),
        makeCustomField({ id: 'age', input_type: 'number' }),
        ...form([]).slice(3),
      ];
      render(
        <Harness
          initial={withNumber}
          target={{ pageId: 'p1', questionId: 'age' }}
        />
      );

      expect(screen.getByRole('tab', { name: 'Go to (0)' })).toHaveAttribute(
        'aria-selected',
        'true'
      );
    });

    it('adds a condition to a question that has an earlier one', async () => {
      const user = userEvent.setup();
      render(<Harness initial={form([])} target={{ pageId: 'p1' }} />);

      await user.click(screen.getByRole('tab', { name: 'Show and hide (0)' }));
      await user.click(screen.getByRole('button', { name: 'Add rule' }));
      await user.click(screen.getByRole('menuitem', { name: 'Do you cycle?' }));

      expect(display('bike')).toEqual({ all: [carIsYes] });
    });

    it('numbers the questions that have no title', async () => {
      const user = userEvent.setup();
      const untitled = form([]).map((field) =>
        field.input_type === 'page' ? field : { ...field, title_multiloc: {} }
      );
      render(<Harness initial={untitled} target={{ pageId: 'p1' }} />);

      await user.click(screen.getByRole('tab', { name: 'Show and hide (0)' }));
      await user.click(screen.getByRole('button', { name: 'Add rule' }));
      expect(
        screen.getByRole('menuitem', { name: '<Question 1>' })
      ).toBeInTheDocument();
      await user.click(screen.getByRole('menuitem', { name: '<Question 2>' }));

      expect(display('bike')).toEqual({ all: [carIsYes] });
      expect(
        screen.getByRole('button', { name: /Show <Question 2>/ })
      ).toBeInTheDocument();
    });

    it('shows a question only when all of several conditions are true', async () => {
      const user = userEvent.setup();
      render(
        <Harness
          initial={shownWhenCar(form([]))}
          target={{ pageId: 'p1', questionId: 'bike' }}
        />
      );

      await user.click(
        screen.getByRole('button', { name: 'Add another condition' })
      );

      expect(display('bike')).toEqual({ all: [carIsYes, carIsYes] });
    });

    it('deletes a condition', async () => {
      const user = userEvent.setup();
      render(
        <Harness
          initial={shownWhenCar(form([]))}
          target={{ pageId: 'p1', questionId: 'bike' }}
        />
      );

      await user.click(
        screen.getByRole('button', { name: 'Condition actions' })
      );
      await user.click(screen.getByRole('menuitem', { name: 'Delete' }));

      expect(display('bike')).toBeUndefined();
    });
  });
});
