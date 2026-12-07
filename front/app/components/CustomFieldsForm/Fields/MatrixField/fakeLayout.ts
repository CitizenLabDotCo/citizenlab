import { act } from 'utils/testUtils/rtl';

// jsdom has no layout engine, so the Matrix tests describe the widths
// themselves. The global ResizeObserver mock (internals/jest/setup.js) reports
// sizes from inline styles as soon as an element is observed; these tests need
// to choose the widths and when they are reported.

interface Widths {
  // The space the matrix has: clientWidth and the container's reported width
  availableWidth: () => number;
  // The space the table needs: scrollWidth and the header row's reported width
  contentWidth: (element: Element) => number;
  // The width the page's vertical scrollbar takes from the layout, which the
  // page's clientWidth leaves out. No scrollbar by default.
  pageScrollbarWidth?: () => number;
}

type ResizeCallback = (
  entries: {
    target: Element;
    contentRect: { width: number; height: number };
  }[]
) => void;

export const installFakeLayout = ({
  availableWidth,
  contentWidth,
  pageScrollbarWidth = () => 0,
}: Widths) => {
  const observers: FakeResizeObserver[] = [];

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
            target.tagName === 'TR' ? contentWidth(target) : availableWidth();
        }
        if (width === reportedWidth) return;

        this.reportedWidths.set(target, width);
        this.callback([{ target, contentRect: { width, height: 100 } }]);
      });
    }
  }

  const originalResizeObserver = window.ResizeObserver;
  Object.defineProperty(window, 'ResizeObserver', {
    configurable: true,
    writable: true,
    value: FakeResizeObserver,
  });
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get(this: HTMLElement) {
      return this === document.documentElement
        ? window.innerWidth - pageScrollbarWidth()
        : availableWidth();
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
    configurable: true,
    get(this: HTMLElement) {
      return contentWidth(this);
    },
  });

  return {
    deliverResizes: () => {
      act(() => observers.forEach((observer) => observer.deliver()));
    },
    uninstall: () => {
      window.ResizeObserver = originalResizeObserver;
      Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth');
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollWidth');
    },
  };
};

// Rewrites the text nodes React rendered, as page translation tools such as
// Weglot do
export const translatePage = (from: string, to: string) => {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    if (walker.currentNode.nodeValue === from) {
      walker.currentNode.nodeValue = to;
    }
  }
};
