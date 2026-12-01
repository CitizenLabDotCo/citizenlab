import React from 'react';

import { IFlatCustomField } from 'api/custom_fields/types';

import { act, render, screen, userEvent } from 'utils/testUtils/rtl';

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
  maximum: 3,
  matrix_statements: [
    { id: '1', key: 'statement_1', title_multiloc: { en: 'Statement 1' } },
  ],
};

describe('Matrix', () => {
  it('selects a column by click and offers Clear all', async () => {
    const onChange = jest.fn();
    render(
      <Matrix
        question={question}
        value={{ statement_1: 2 }}
        onChange={onChange}
      />
    );

    await userEvent.click(screen.getAllByRole('radio')[2]);

    expect(onChange).toHaveBeenCalledWith({ statement_1: 3 });
    expect(screen.getByText('Clear all')).toBeInTheDocument();
  });

  it('ignores clicks and hides Clear all when disabled', async () => {
    const onChange = jest.fn();
    render(
      <Matrix
        question={question}
        value={{ statement_1: 2 }}
        onChange={onChange}
        disabled
      />
    );

    const [first, second, third] = screen.getAllByRole('radio');
    await userEvent.click(third);

    expect(onChange).not.toHaveBeenCalled();
    expect(second).toBeChecked();
    expect(first).toBeDisabled();
    expect(screen.queryByText('Clear all')).not.toBeInTheDocument();
  });

  describe('when a translation tool rewrites the page', () => {
    const AVAILABLE_WIDTH = 600;
    const TRANSLATED_TABLE_WIDTH = 900;
    const TRANSLATED_LABEL = 'Ich stimme nicht zu';

    // jsdom has no layout, so only translated content is too wide here
    const contentWidth = (element: Element) =>
      element.innerHTML.includes(TRANSLATED_LABEL)
        ? TRANSLATED_TABLE_WIDTH
        : AVAILABLE_WIDTH;

    type ResizeCallback = (
      entries: {
        target: Element;
        contentRect: { width: number; height: number };
      }[]
    ) => void;

    let observers: FakeResizeObserver[] = [];

    // Like the browser: reports a width when it changes, reports 0 for an
    // element removed from the page, and is silent after disconnect()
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
            width =
              target.tagName === 'TR' ? contentWidth(target) : AVAILABLE_WIDTH;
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

    // Rewrites the text nodes React rendered, as Weglot does
    const translatePage = () => {
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT
      );
      while (walker.nextNode()) {
        if (walker.currentNode.nodeValue === 'Disagree') {
          walker.currentNode.nodeValue = TRANSLATED_LABEL;
        }
      }
    };

    const originalResizeObserver = window.ResizeObserver;

    beforeEach(() => {
      observers = [];
      Object.defineProperty(window, 'ResizeObserver', {
        configurable: true,
        writable: true,
        value: FakeResizeObserver,
      });
      Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
        configurable: true,
        get: () => AVAILABLE_WIDTH,
      });
      Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
        configurable: true,
        get(this: HTMLElement) {
          return contentWidth(this);
        },
      });
    });

    afterEach(() => {
      window.ResizeObserver = originalResizeObserver;
      Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollWidth');
    });

    it('keeps showing the list once the translated table no longer fits', () => {
      render(
        <Matrix
          question={{
            ...question,
            linear_scale_label_1_multiloc: { en: 'Disagree' },
            linear_scale_label_2_multiloc: { en: 'Neutral' },
            linear_scale_label_3_multiloc: { en: 'Agree' },
          }}
          onChange={jest.fn()}
        />
      );

      // Let the untranslated table fit and settle
      deliverResizes();
      deliverResizes();
      expect(screen.getByRole('table')).toBeInTheDocument();

      translatePage();
      deliverResizes();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();

      // The available space is unchanged, so the layout must not switch back
      deliverResizes();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(
        screen.getByRole('group', { name: 'Statement 1' })
      ).toBeInTheDocument();
    });
  });
});
