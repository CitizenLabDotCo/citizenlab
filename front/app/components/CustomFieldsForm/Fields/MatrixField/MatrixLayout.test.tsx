import React from 'react';

import { IFlatCustomField } from 'api/custom_fields/types';

import { act, render, screen } from 'utils/testUtils/rtl';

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
// Like a table with a width of 100%: never narrower than the available space
const tableWidth = (element: Element) =>
  Math.max(
    element.innerHTML.includes(TRANSLATED_LABEL)
      ? TRANSLATED_TABLE_WIDTH
      : TABLE_WIDTH,
    availableWidth
  );

type ResizeCallback = (
  entries: {
    target: Element;
    contentRect: { width: number; height: number };
  }[]
) => void;

let observers: FakeResizeObserver[] = [];

// Like the browser: reports a width when it changes, reports 0 for an element
// removed from the page, and is silent after disconnect()
class FakeResizeObserver {
  private reportedWidths = new Map<Element, number | undefined>();

  constructor(private callback: ResizeCallback) {
    observers.push(this);
  }

  observe(target: Element) {
    this.reportedWidths.set(target, undefined);
  }

  unobserve(target: Element) {
    this.reportedWidths.delete(target);
  }

  disconnect() {
    this.reportedWidths.clear();
  }

  deliver() {
    this.reportedWidths.forEach((reportedWidth, target) => {
      let width = 0;
      if (target.isConnected) {
        width = target.tagName === 'TR' ? tableWidth(target) : availableWidth;
      }
      if (width === reportedWidth) return;

      this.reportedWidths.set(target, width);
      this.callback([{ target, contentRect: { width, height: 100 } }]);
    });
  }
}

const deliverResizes = () => {
  act(() => observers.forEach((observer) => observer.deliver()));
};

// Rewrites the text nodes React rendered, as page translation tools do
const translatePage = () => {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    if (walker.currentNode.nodeValue === 'Disagree') {
      walker.currentNode.nodeValue = TRANSLATED_LABEL;
    }
  }
};

const renderMatrix = () =>
  render(<Matrix question={question} onChange={jest.fn()} />);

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
  const originalResizeObserver = window.ResizeObserver;
  const originalWindowWidth = window.innerWidth;

  beforeEach(() => {
    observers = [];
    availableWidth = 600;
    Object.defineProperty(window, 'ResizeObserver', {
      configurable: true,
      writable: true,
      value: FakeResizeObserver,
    });
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get: () => availableWidth,
    });
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
      configurable: true,
      get(this: HTMLElement) {
        return tableWidth(this);
      },
    });
  });

  afterEach(() => {
    jest.useRealTimers();
    window.ResizeObserver = originalResizeObserver;
    setWindowWidth(originalWindowWidth);
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollWidth');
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
});
