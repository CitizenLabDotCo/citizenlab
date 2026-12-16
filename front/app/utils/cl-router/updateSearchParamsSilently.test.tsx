import { createBrowserHistory } from '@tanstack/react-router';

import { updateSearchParamsSilently } from './updateSearchParamsSilently';

// The router re-renders only when its browser history notifies subscribers.
// The history patches window.history.replaceState to do so, as in the app.
const watchHistory = () => {
  const history = createBrowserHistory();
  const notify = jest.fn();
  const unsubscribe = history.subscribe(notify);

  const stop = () => {
    unsubscribe();
    history.destroy();
  };

  return { history, notify, stop };
};

describe('updateSearchParamsSilently', () => {
  let stopWatching: (() => void) | undefined;

  beforeEach(() => {
    window.history.replaceState(null, '', '/en/admin/projects/p1?keep=1#top');
  });

  afterEach(() => {
    stopWatching?.();
    stopWatching = undefined;
  });

  it('sets the params and keeps the rest of the URL', () => {
    updateSearchParamsSilently({ project_status: 'draft' });

    expect(window.location.pathname).toBe('/en/admin/projects/p1');
    expect(window.location.search).toBe('?keep=1&project_status=draft');
    expect(window.location.hash).toBe('#top');
  });

  it('replaces the value of a param that is already set', () => {
    updateSearchParamsSilently({ project_status: 'draft' });
    updateSearchParamsSilently({ project_status: 'published' });

    expect(window.location.search).toBe('?keep=1&project_status=published');
  });

  it('keeps the history entry and its state', () => {
    window.history.replaceState({ key: 'k1' }, '', window.location.href);
    const length = window.history.length;

    updateSearchParamsSilently({ project_status: 'draft' });

    expect(window.history.length).toBe(length);
    expect(window.history.state).toEqual({ key: 'k1' });
  });

  it('does not notify the router', () => {
    const { history, notify, stop } = watchHistory();
    stopWatching = stop;

    updateSearchParamsSilently({ project_status: 'draft' });

    expect(window.location.search).toContain('project_status=draft');
    expect(notify).not.toHaveBeenCalled();
    expect(history.location.search).not.toHaveProperty('project_status');
  });

  it('is needed: a plain replaceState does notify the router', () => {
    const { notify, stop } = watchHistory();
    stopWatching = stop;

    window.history.replaceState(
      window.history.state,
      '',
      '/en/admin/projects/p1?keep=1&project_status=draft'
    );

    expect(notify).toHaveBeenCalledTimes(1);
  });
});
