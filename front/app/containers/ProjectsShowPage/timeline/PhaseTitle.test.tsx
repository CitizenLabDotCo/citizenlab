import React from 'react';

import { phasesData } from 'api/phases/__mocks__/_mockServer';

import { usePhasePreview } from 'utils/phasePreview/runtime';
import { render, screen } from 'utils/testUtils/rtl';

import PhaseTitle from './PhaseTitle';

let mockDates: { start_at: string | null; end_at: string | null } = {
  start_at: null,
  end_at: null,
};

jest.mock('api/phases/usePhase', () => () => ({
  data: {
    data: {
      ...phasesData[0],
      attributes: {
        ...phasesData[0].attributes,
        ...mockDates,
      },
    },
  },
}));
jest.mock('hooks/useLocalize', () => () => () => 'Standalone survey');
jest.mock('utils/phasePreview/runtime', () => ({
  ...jest.requireActual('utils/phasePreview/runtime'),
  usePhasePreview: jest.fn(),
}));

it('keeps the public date display without introducing preview fallback text', () => {
  jest.mocked(usePhasePreview).mockReturnValue(undefined);
  render(
    <PhaseTitle phaseId="phase" phaseNumber={null} descriptionHasContent />
  );

  expect(screen.getByText('Standalone survey')).toBeInTheDocument();
  expect(screen.queryByText('Dates to be announced')).not.toBeInTheDocument();
});

// Weglot swaps the text nodes of a translated block for its own node when the
// block has several of them. React keeps updating its original nodes, which
// are no longer in the page. A block with a single text node is updated in
// place and re-translated, so the date line has to be one text node.
const translateLikeWeglot = (element: HTMLElement) => {
  if (element.childNodes.length > 1) {
    const translated = document.createTextNode(element.textContent);
    element.replaceChildren(translated);
  }
};

it('shows the new dates after the phase changes on a translated page', () => {
  jest.mocked(usePhasePreview).mockReturnValue(undefined);
  mockDates = { start_at: '2026-01-01', end_at: '2026-02-01' };
  const { rerender } = render(
    <PhaseTitle phaseId="phase-1" phaseNumber={1} descriptionHasContent />
  );

  const dateLine = screen.getByText(/January 1, 2026/);
  translateLikeWeglot(dateLine);

  mockDates = { start_at: '2026-03-05', end_at: '2026-04-10' };
  rerender(
    <PhaseTitle phaseId="phase-2" phaseNumber={2} descriptionHasContent />
  );

  expect(
    screen.queryByText(/March 5, 2026.*April 10, 2026/)
  ).toBeInTheDocument();
  expect(screen.queryByText(/January 1, 2026/)).not.toBeInTheDocument();
});

it('renders a one-day phase as a single date', () => {
  jest.mocked(usePhasePreview).mockReturnValue(undefined);
  mockDates = { start_at: '2026-01-01', end_at: '2026-01-01' };
  render(
    <PhaseTitle phaseId="phase-1" phaseNumber={1} descriptionHasContent />
  );

  const dateLine = screen.getByText('January 1, 2026');
  expect(dateLine.childNodes).toHaveLength(1);
});

it('renders a phase without an end date as one text node', () => {
  jest.mocked(usePhasePreview).mockReturnValue(undefined);
  mockDates = { start_at: '2026-01-01', end_at: null };
  render(
    <PhaseTitle phaseId="phase-1" phaseNumber={1} descriptionHasContent />
  );

  const dateLine = screen.getByText(/January 1, 2026/);
  expect(dateLine.childNodes).toHaveLength(1);
  expect(dateLine.textContent).toMatch(/^January 1, 2026 .+ - .+$/);
});
