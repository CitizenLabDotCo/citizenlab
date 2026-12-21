import React from 'react';

import { render, screen, waitFor } from 'utils/testUtils/rtl';

import FullPageFocusOn from '.';

// The app root holds the page beneath the view and the portal the view
// renders into; a layer above the view lives at body level, outside the root.
const mountPage = () => {
  const appRoot = document.createElement('div');
  appRoot.id = 'app';
  appRoot.innerHTML =
    '<nav id="beneath"><button>Beneath</button></nav><div id="portal"></div>';

  const layer = document.createElement('div');
  layer.innerHTML = '<button>Above</button>';

  document.body.append(appRoot, layer);

  return {
    beneath: appRoot.querySelector('nav') as HTMLElement,
    portal: appRoot.querySelector('#portal') as HTMLElement,
    layer,
    cleanup: () => {
      appRoot.remove();
      layer.remove();
    },
  };
};

const isHidden = (element: HTMLElement) =>
  element.getAttribute('aria-hidden') === 'true';

describe('FullPageFocusOn', () => {
  let page: ReturnType<typeof mountPage>;

  beforeEach(() => {
    page = mountPage();
  });

  afterEach(() => {
    page.cleanup();
  });

  it('hides the page beneath the view and leaves a layer above it usable', () => {
    const { unmount } = render(
      <FullPageFocusOn>
        <button>Inside</button>
      </FullPageFocusOn>,
      { container: page.portal }
    );

    expect(isHidden(page.beneath)).toBe(true);
    expect(isHidden(page.layer)).toBe(false);

    unmount();

    expect(isHidden(page.beneath)).toBe(false);
  });

  it('keeps focus in a layer above the view and reclaims focus from beneath it', async () => {
    render(
      <FullPageFocusOn>
        <button>Inside</button>
      </FullPageFocusOn>,
      { container: page.portal }
    );
    const inside = screen.getByRole('button', { name: 'Inside' });
    await waitFor(() => expect(inside).toHaveFocus());

    const above = page.layer.querySelector('button') as HTMLElement;
    above.focus();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(above).toHaveFocus();

    const beneath = page.beneath.querySelector('button') as HTMLElement;
    beneath.focus();
    await waitFor(() => expect(inside).toHaveFocus());
  });

  it('does nothing while disabled', () => {
    render(
      <FullPageFocusOn enabled={false}>
        <button>Inside</button>
      </FullPageFocusOn>,
      { container: page.portal }
    );

    expect(isHidden(page.beneath)).toBe(false);
  });
});
