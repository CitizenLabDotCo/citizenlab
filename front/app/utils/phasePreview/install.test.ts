import React from 'react';

import { phasesData } from 'api/phases/__mocks__/_mockServer';
import { project1 } from 'api/projects/__mocks__/_mockServer';

import { act, renderHook } from 'utils/testUtils/rtl';

import { PREVIEW_FRAME_NAME, PreviewSnapshot } from './types';

const snapshot: PreviewSnapshot = {
  project: project1,
  phase: phasesData[0],
  draft: {},
  lifecycle: 'open',
};

const editor = { postMessage: jest.fn() };

const sendSnapshot = (next: PreviewSnapshot) => {
  const event = new MessageEvent('message', {
    origin: window.location.origin,
    data: { type: 'phase-preview-snapshot', snapshot: next },
  });
  Object.defineProperty(event, 'source', { value: editor });
  window.dispatchEvent(event);
};

// A fresh module copy, since the frame check runs once at import. It shares the
// test's React so its hook can render.
const loadRuntime = () => {
  let runtime: typeof import('./runtime') | undefined;
  jest.isolateModules(() => {
    jest.doMock('react', () => React);
    runtime = jest.requireActual<typeof import('./runtime')>('./runtime');
  });
  if (!runtime) throw new Error('runtime did not load');
  return runtime;
};

const loadInFrame = () => {
  window.name = PREVIEW_FRAME_NAME;
  Object.defineProperty(window, 'parent', {
    configurable: true,
    value: editor,
  });

  const runtime = loadRuntime();
  runtime.installPhasePreview();
  return runtime;
};

const originalFetch = window.fetch;
const { pushState, replaceState, back } = window.history;

afterEach(() => {
  window.history.pushState = pushState;
  window.history.replaceState = replaceState;
  window.history.back = back;
  window.history.replaceState(null, '', '/');
  window.name = '';
  Object.defineProperty(window, 'parent', {
    configurable: true,
    value: window,
  });
  window.fetch = originalFetch;
  document
    .querySelectorAll('meta[http-equiv="Content-Security-Policy"]')
    .forEach((meta) => meta.remove());
});

it('stays inactive outside the preview frame', () => {
  const runtime = loadRuntime();
  runtime.installPhasePreview();

  expect(runtime.isPhasePreviewFrame()).toBe(false);
  expect(runtime.phasePreviewReady()).toBeUndefined();
  expect(window.fetch).toBe(originalFetch);
});

it('keeps links, navigation and going back inside the phase', () => {
  window.history.replaceState(null, '', '/en/projects/park/1');
  loadInFrame();
  editor.postMessage.mockClear();

  // A click the guard lets through reaches this listener, which stops it so
  // jsdom doesn't try to navigate.
  const passed: string[] = [];
  const record = (event: Event) => {
    if (event.target instanceof HTMLAnchorElement) {
      passed.push(new URL(event.target.href).pathname);
    }
    event.preventDefault();
  };
  document.addEventListener('click', record);
  const click = (href: string) => {
    const link = document.createElement('a');
    link.href = href;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  click('/en/');
  click('/en/pages/terms-and-conditions');
  click('/en/projects/park/ideas/new/1');
  click('/en/ideas/bike-lanes');
  document.removeEventListener('click', record);
  expect(passed).toEqual([
    '/en/projects/park/ideas/new/1',
    '/en/ideas/bike-lanes',
  ]);
  expect(editor.postMessage).toHaveBeenCalledTimes(2);

  window.history.pushState(null, '', '/en/');
  expect(window.location.pathname).toBe('/en/projects/park/1');
  window.history.pushState(null, '', '/en/ideas/bike-lanes');
  expect(window.location.pathname).toBe('/en/ideas/bike-lanes');

  window.history.replaceState(null, '', '/en/projects/park/1');
  editor.postMessage.mockClear();
  window.history.back();
  expect(editor.postMessage).toHaveBeenCalledWith(
    { type: 'phase-preview-blocked' },
    window.location.origin
  );
});

it('holds requests until the first snapshot and re-renders on updates', async () => {
  const network = jest.fn(
    async () =>
      new Response('{}', { headers: { 'Content-Type': 'text/plain' } })
  );
  window.fetch = network;
  const runtime = loadInFrame();

  const early = window.fetch('/web_api/v1/app_configuration');
  await Promise.resolve();
  expect(network).not.toHaveBeenCalled();
  expect(editor.postMessage).toHaveBeenCalledWith(
    { type: 'phase-preview-ready' },
    window.location.origin
  );

  sendSnapshot(snapshot);
  await runtime.phasePreviewReady();
  await early;
  expect(network).toHaveBeenCalledTimes(1);

  const { result } = renderHook(() => runtime.usePhasePreview());
  expect(result.current?.lifecycle).toBe('open');

  act(() => sendSnapshot({ ...snapshot, lifecycle: 'ended' }));
  expect(result.current?.lifecycle).toBe('ended');
});

it('allows map workers and video embeds, but no same-origin frames', () => {
  loadInFrame();

  const policy =
    document
      .querySelector('meta[http-equiv="Content-Security-Policy"]')
      ?.getAttribute('content') ?? '';
  const frameSrc = policy
    .split('; ')
    .find((directive) => directive.startsWith('frame-src'));

  expect(policy).toContain("worker-src 'self' blob:");
  expect(frameSrc).toContain('https://www.youtube.com');
  expect(frameSrc).not.toContain("'self'");
});
