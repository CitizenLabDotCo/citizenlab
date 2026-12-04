import React from 'react';

import { IFlatCustomField } from 'api/custom_fields/types';

import { act, render, screen } from 'utils/testUtils/rtl';

import { installFakeLayout, translatePage as translate } from './fakeLayout';
import Matrix from './Matrix';

const question: IFlatCustomField = {
  id: 'agreement-id',
  type: 'custom_field',
  key: 'agreement',
  title_multiloc: { en: 'Do you agree?' },
  description_multiloc: {},
  input_type: 'matrix_linear_scale',
  required: false,
  answers_visible_to: 'moderators',
  show_as_filter: false,
  enabled: true,
  ordering: 0,
  created_at: '',
  updated_at: '',
  logic: {},
  maximum: 1,
  linear_scale_label_1_multiloc: { en: 'Disagree' },
  matrix_statements: [
    { id: '1', key: 'statement_1', title_multiloc: { en: 'Statement 1' } },
  ],
};

const TABLE_WIDTH = 500;
const TRANSLATED_TABLE_WIDTH = 900;
const TRANSLATED_LABEL = 'Ich stimme nicht zu';

// jsdom has no layout, so the tests set the widths
let availableWidth = 600;
// Lets a test make the available width depend on what is rendered
let getAvailableWidth = () => availableWidth;
let getPageScrollbarWidth = () => 0;
// Like a table with a width of 100%: never narrower than the available space
const tableWidth = (element: Element) =>
  Math.max(
    element.innerHTML.includes(TRANSLATED_LABEL)
      ? TRANSLATED_TABLE_WIDTH
      : TABLE_WIDTH,
    getAvailableWidth()
  );

let deliverResizes: () => void;

const translatePage = () => translate('Disagree', TRANSLATED_LABEL);

const renderMatrix = (matrixQuestion = question) =>
  render(<Matrix question={matrixQuestion} onChange={jest.fn()} />);

const setWindowWidth = (width: number) => {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  });
};

const expectList = () => {
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
  expect(
    screen.getByRole('group', { name: 'Statement 1' })
  ).toBeInTheDocument();
};

describe('Matrix layout', () => {
  const originalWindowWidth = window.innerWidth;
  let uninstallFakeLayout: () => void;

  beforeEach(() => {
    availableWidth = 600;
    getAvailableWidth = () => availableWidth;
    getPageScrollbarWidth = () => 0;
    ({ deliverResizes, uninstall: uninstallFakeLayout } = installFakeLayout({
      availableWidth: () => getAvailableWidth(),
      pageScrollbarWidth: () => getPageScrollbarWidth(),
      contentWidth: tableWidth,
    }));
  });

  afterEach(() => {
    jest.useRealTimers();
    uninstallFakeLayout();
    setWindowWidth(originalWindowWidth);
  });

  it('shows the list for a table that never fits, until there is room', () => {
    availableWidth = 400;
    renderMatrix();

    deliverResizes();
    deliverResizes();
    expectList();

    availableWidth = 600;
    deliverResizes();
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('shows the list when the container gets too narrow for the table', () => {
    renderMatrix();
    deliverResizes();
    deliverResizes();
    expect(screen.getByRole('table')).toBeInTheDocument();

    availableWidth = 400;
    deliverResizes();
    deliverResizes();
    expectList();
  });

  it('keeps the list when a scrollbar narrows the container and goes away again', () => {
    renderMatrix();
    deliverResizes();
    translatePage();
    deliverResizes();
    expectList();

    // The list is taller than the table, so it can make a scrollbar appear
    availableWidth = 585;
    deliverResizes();
    deliverResizes();
    deliverResizes();
    expectList();

    availableWidth = 600;
    deliverResizes();
    deliverResizes();
    deliverResizes();
    expectList();
  });

  it('tries the table again in a wider container and settles on the list if the translation still does not fit', () => {
    renderMatrix();
    deliverResizes();
    translatePage();
    deliverResizes();
    deliverResizes();
    expectList();

    availableWidth = 700;
    deliverResizes();
    deliverResizes();
    expect(screen.getByRole('table')).toBeInTheDocument();

    translatePage();
    deliverResizes();
    deliverResizes();
    expectList();
  });

  it('tries the table again when only the window width changes', () => {
    jest.useFakeTimers();
    renderMatrix();
    deliverResizes();
    translatePage();
    deliverResizes();
    deliverResizes();
    expectList();

    setWindowWidth(originalWindowWidth + 200);
    act(() => {
      window.dispatchEvent(new Event('resize'));
      // The window size hook is debounced
      jest.advanceTimersByTime(500);
    });

    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('keeps the translated table while it still fits', () => {
    availableWidth = 1000;
    renderMatrix();
    deliverResizes();

    translatePage();
    deliverResizes();
    deliverResizes();

    expect(screen.getByRole('table')).toHaveTextContent(TRANSLATED_LABEL);
  });

  it('settles on the list when showing it removes the page scrollbar', () => {
    // The table is taller than the list here (long statements wrap in the
    // statement column), so the page only has a scrollbar while the table is
    // shown. It takes 30px, as a classic scrollbar does at about 55% zoom.
    const tableShown = () => !!document.querySelector('table');
    getAvailableWidth = () => (tableShown() ? 570 : 600);
    getPageScrollbarWidth = () => (tableShown() ? 30 : 0);
    renderMatrix();
    deliverResizes();

    // The translation tool rewrites every table it sees. Count how often the
    // table comes back after the first switch to the list.
    let tableReappearances = 0;
    for (let cycle = 0; cycle < 5; cycle++) {
      if (screen.queryByRole('table')) {
        if (cycle > 0) tableReappearances++;
        translatePage();
      }
      deliverResizes();
      deliverResizes();
      deliverResizes();
    }

    expect(tableReappearances).toBe(0);
    expectList();
  });

  it('shows the table again when the content changes and the table fits', () => {
    const longLabelQuestion: IFlatCustomField = {
      ...question,
      linear_scale_label_1_multiloc: { en: TRANSLATED_LABEL },
    };
    const { rerender } = renderMatrix(longLabelQuestion);
    deliverResizes();
    deliverResizes();
    expectList();

    // e.g. the user switches to a locale with shorter labels
    rerender(<Matrix question={question} onChange={jest.fn()} />);
    deliverResizes();
    deliverResizes();

    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('tries the table again when the translation tool switches language', () => {
    let currentLang = 'de';
    const handlers: (() => void)[] = [];
    window.Weglot = {
      initialized: true,
      initialize: jest.fn(),
      getCurrentLang: () => currentLang,
      getAvailableLanguages: () => ['en', 'de'],
      switchTo: jest.fn(),
      on: (_event: string, handler: () => void) => handlers.push(handler),
      off: jest.fn(),
      translate: jest.fn(),
    };

    try {
      renderMatrix();
      deliverResizes();
      translatePage();
      deliverResizes();
      deliverResizes();
      expectList();

      // Back to the source language, which fits
      currentLang = 'en';
      act(() => handlers.forEach((handler) => handler()));
      deliverResizes();
      deliverResizes();

      expect(screen.getByRole('table')).toBeInTheDocument();
    } finally {
      delete window.Weglot;
    }
  });
});
