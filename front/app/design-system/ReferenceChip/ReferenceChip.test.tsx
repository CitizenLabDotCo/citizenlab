import React from 'react';

import { act, render, screen, userEvent } from 'utils/testUtils/rtl';

import ReferenceChip, { ReferencePreview } from '.';

const preview = (
  <ReferencePreview
    title="Benches by the river"
    meta="Luc V. · 4 likes · Online"
    passage="More benches"
  />
);

describe('ReferenceChip', () => {
  it('opens its source', async () => {
    const onPress = jest.fn();
    render(
      <ReferenceChip
        aria-label="Open source 1"
        preview={preview}
        openLabel="Open"
        onPress={onPress}
      >
        {1}
      </ReferenceChip>
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Open source 1' })
    );
    expect(onPress).toHaveBeenCalled();
  });

  it('shows its card on hover, which opens the source too', async () => {
    jest.useFakeTimers();
    const onPress = jest.fn();
    render(
      <ReferenceChip
        aria-label="Open source 1"
        preview={preview}
        openLabel="Open"
        onPress={onPress}
      >
        {1}
      </ReferenceChip>
    );

    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.hover(screen.getByRole('button', { name: 'Open source 1' }));
    act(() => {
      jest.advanceTimersByTime(500);
    });

    expect(screen.getByText('Benches by the river')).toBeInTheDocument();
    expect(screen.getByText('Luc V. · 4 likes · Online')).toBeInTheDocument();
    expect(screen.getByText('More benches')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(onPress).toHaveBeenCalled();
    expect(screen.queryByText('Benches by the river')).not.toBeInTheDocument();
    jest.useRealTimers();
  });

  it('shows its card on focus, and closes it on Escape and on leaving', async () => {
    jest.useFakeTimers();
    render(
      <>
        <ReferenceChip
          aria-label="Open source 1"
          preview={preview}
          openLabel="Open"
          onPress={jest.fn()}
        >
          {1}
        </ReferenceChip>
        <button>Next</button>
      </>
    );

    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const wait = () =>
      act(() => {
        jest.advanceTimersByTime(500);
      });

    await user.tab();
    wait();
    expect(screen.getByText('Benches by the river')).toBeInTheDocument();

    await user.keyboard('{Escape}');
    wait();
    expect(screen.queryByText('Benches by the river')).not.toBeInTheDocument();

    await user.tab({ shift: true });
    await user.tab();
    wait();
    expect(screen.getByText('Benches by the river')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    wait();
    expect(screen.queryByText('Benches by the river')).not.toBeInTheDocument();
    jest.useRealTimers();
  });

  it('does not open a deleted source, and says why', async () => {
    const onPress = jest.fn();
    render(
      <ReferenceChip
        aria-label="Open source 1"
        preview={preview}
        openLabel="Open"
        onPress={onPress}
        deletedReason="This idea was deleted"
      >
        {1}
      </ReferenceChip>
    );

    const chip = screen.getByRole('button', { name: 'Open source 1' });
    expect(chip).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(chip);
    expect(onPress).not.toHaveBeenCalled();
  });

  describe('with the keyboard', () => {
    const renderBetween = (onKeyDown = jest.fn()) => {
      render(
        // eslint-disable-next-line jsx-a11y/no-static-element-interactions
        <div onKeyDown={onKeyDown}>
          <ReferenceChip
            aria-label="Open source 1"
            preview={preview}
            openLabel="Open"
            onPress={jest.fn()}
          >
            {1}
          </ReferenceChip>
          <button>Next</button>
        </div>
      );
      return onKeyDown;
    };
    const wait = () =>
      act(() => {
        jest.advanceTimersByTime(500);
      });

    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('describes the chip by its card while the card shows', async () => {
      renderBetween();
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

      await user.tab();
      wait();

      expect(
        screen.getByRole('button', { name: 'Open source 1' })
      ).toHaveAccessibleDescription(/Benches by the river/);
    });

    it("tabs to the card's Open, then on past the chip, closing the card", async () => {
      renderBetween();
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

      await user.tab();
      wait();
      await user.tab();
      expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus();

      await user.tab();
      wait();
      expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
      expect(
        screen.queryByText('Benches by the river')
      ).not.toBeInTheDocument();
    });

    it('closes the card on Escape from its Open, back on the chip', async () => {
      renderBetween();
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

      await user.tab();
      wait();
      await user.tab();
      await user.keyboard('{Escape}');
      wait();

      expect(
        screen.getByRole('button', { name: 'Open source 1' })
      ).toHaveFocus();
      expect(
        screen.queryByText('Benches by the river')
      ).not.toBeInTheDocument();
    });

    it('lets Escape through while the card is closed', async () => {
      const onKeyDown = renderBetween();
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

      await user.tab();
      wait();
      await user.keyboard('{Escape}');
      expect(onKeyDown).not.toHaveBeenCalled();

      await user.keyboard('{Escape}');
      expect(onKeyDown).toHaveBeenCalledWith(
        expect.objectContaining({ key: 'Escape' })
      );
    });
  });
});
