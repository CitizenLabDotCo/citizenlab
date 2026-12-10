import React, { ReactNode } from 'react';

import { act, renderHook } from 'utils/testUtils/rtl';

import {
  PageSaveProvider,
  SaveReason,
  usePageSave,
  useRegisterPageSaver,
} from '.';

type Saver = { dirty: boolean; save: (reason: SaveReason) => Promise<void> };

const wrapper = ({ children }: { children: ReactNode }) => (
  <PageSaveProvider>{children}</PageSaveProvider>
);

const clean: Saver = { dirty: false, save: () => Promise.resolve() };

type Panels = { build?: Saver; settings?: Saver };

const renderPanels = (panels: Panels) =>
  renderHook(
    ({ build = clean, settings = clean }: Panels) => {
      useRegisterPageSaver('build', build);
      useRegisterPageSaver('settings', settings);
      return usePageSave();
    },
    { wrapper, initialProps: panels }
  );

describe('PageSaveContext', () => {
  it('is dirty while any panel has changes', () => {
    const save = jest.fn().mockResolvedValue(undefined);
    const { result, rerender } = renderPanels({
      build: { dirty: false, save },
      settings: { dirty: false, save },
    });

    expect(result.current?.dirty).toBe(false);

    rerender({
      build: { dirty: true, save },
      settings: { dirty: false, save },
    });
    expect(result.current?.dirty).toBe(true);

    rerender({
      build: { dirty: false, save },
      settings: { dirty: false, save },
    });
    expect(result.current?.dirty).toBe(false);
  });

  it('saves only the panels with changes, passing the reason on', async () => {
    const saveBuild = jest.fn().mockResolvedValue(undefined);
    const saveSettings = jest.fn().mockResolvedValue(undefined);
    const { result } = renderPanels({
      build: { dirty: true, save: saveBuild },
      settings: { dirty: false, save: saveSettings },
    });

    let failed: string[] | undefined;
    await act(async () => {
      failed = await result.current?.saveAll('button');
    });

    expect(failed).toEqual([]);
    expect(saveBuild).toHaveBeenCalledWith('button');
    expect(saveSettings).not.toHaveBeenCalled();
  });

  it('can save a clean panel when an action requires it', async () => {
    const save = jest.fn().mockResolvedValue(undefined);
    const { result } = renderPanels({ build: { dirty: false, save } });

    await act(async () => {
      await result.current?.saveAll('leave', 'build');
    });

    expect(save).toHaveBeenCalledWith('leave');
  });

  it('can save one panel and leave the other changes alone', async () => {
    const saveBuild = jest.fn().mockResolvedValue(undefined);
    const saveSettings = jest.fn().mockResolvedValue(undefined);
    const { result } = renderPanels({
      build: { dirty: true, save: saveBuild },
      settings: { dirty: true, save: saveSettings },
    });

    expect(result.current?.dirtyKeys).toEqual(['build', 'settings']);

    let failed: string[] | undefined;
    await act(async () => {
      failed = await result.current?.save(['build'], 'leave');
    });

    expect(failed).toEqual([]);
    expect(saveBuild).toHaveBeenCalledWith('leave');
    expect(saveSettings).not.toHaveBeenCalled();
  });

  it('reports a failure when one of the panels fails to save', async () => {
    const { result } = renderPanels({
      build: { dirty: true, save: jest.fn().mockResolvedValue(undefined) },
      settings: {
        dirty: true,
        save: jest.fn().mockRejectedValue(new Error('invalid')),
      },
    });

    let failed: string[] | undefined;
    await act(async () => {
      failed = await result.current?.saveAll('leave');
    });

    expect(failed).toEqual(['settings']);
    expect(result.current?.saving).toBe(false);
  });

  it('drops every change and bumps the revision on discard', () => {
    const save = jest.fn().mockResolvedValue(undefined);
    const { result } = renderPanels({ build: { dirty: true, save } });

    expect(result.current?.dirty).toBe(true);
    expect(result.current?.revision).toBe(0);

    act(() => {
      result.current?.discardAll();
    });

    expect(result.current?.dirty).toBe(false);
    expect(result.current?.revision).toBe(1);
  });

  it('answers isDirty from the latest panel changes, for navigation guards', () => {
    const save = jest.fn().mockResolvedValue(undefined);
    const { result, rerender, unmount } = renderPanels({
      build: { dirty: true, save },
    });

    const isDirty = result.current?.isDirty;
    expect(isDirty?.()).toBe(true);

    // A guard holding an older context value still sees the saved page.
    rerender({ build: { dirty: false, save } });
    expect(isDirty?.()).toBe(false);

    rerender({ build: { dirty: true, save } });
    act(() => {
      result.current?.discardAll();
    });
    expect(isDirty?.()).toBe(false);

    rerender({ build: { dirty: false, save } });
    rerender({ build: { dirty: true, save } });
    expect(isDirty?.()).toBe(true);

    unmount();
    expect(isDirty?.()).toBe(false);
  });

  it('lets navigation through after leave, until the page has new changes', () => {
    const save = jest.fn().mockResolvedValue(undefined);
    const { result, rerender } = renderPanels({ build: { dirty: true, save } });

    expect(result.current?.isLeaving()).toBe(false);

    act(() => {
      result.current?.leave();
    });

    expect(result.current?.isLeaving()).toBe(true);

    // The save before leaving makes the page clean.
    rerender({ build: { dirty: false, save } });

    expect(result.current?.isLeaving()).toBe(true);

    rerender({ build: { dirty: true, save } });

    expect(result.current?.isLeaving()).toBe(false);
  });
});
