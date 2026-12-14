import React from 'react';

import usePhaseAutoInsights from 'api/phase_auto_insights/usePhaseAutoInsights';
import usePhaseAutoInsightsHeatmap from 'api/phase_auto_insights/usePhaseAutoInsightsHeatmap';
import { phasesData } from 'api/phases/__mocks__/_mockServer';

import { render, screen } from 'utils/testUtils/rtl';

import CompareWhoTookPart from './CompareWhoTookPart';

jest.mock('api/phase_auto_insights/usePhaseAutoInsights', () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock('api/phase_auto_insights/usePhaseAutoInsightsHeatmap', () => ({
  __esModule: true,
  default: jest.fn(),
}));

const field = { id: 'age', title_multiloc: { en: 'Age' } };
const cell = (tagId: string, binId: string, count: number) => ({
  tag_id: tagId,
  bin_id: binId,
  count,
  lift: 1.5,
  p_value: 0.01,
  idea_ids: [],
});

(usePhaseAutoInsights as jest.Mock).mockReturnValue({
  data: { data: { attributes: { custom_fields: [field], units: ['inputs'] } } },
});
(usePhaseAutoInsightsHeatmap as jest.Mock).mockReturnValue({
  data: {
    data: {
      attributes: {
        unit: 'inputs',
        custom_field: field,
        tags: [
          { id: 'cycling', name: 'Cycling' },
          { id: 'parks', name: 'Parks' },
        ],
        bins: [
          { id: 'young', answer_multiloc: { en: '18 to 40' } },
          { id: 'old', answer_multiloc: { en: '40 to 80' } },
        ],
        cells: [
          cell('cycling', 'young', 12),
          cell('cycling', 'old', 4),
          cell('parks', 'young', 7),
          cell('parks', 'old', 9),
        ],
      },
    },
  },
});

describe('CompareWhoTookPart', () => {
  it('brings the cell a finding opened into view, and only that one', () => {
    const scrolled: Element[] = [];
    const scrollIntoView = jest.fn(function (this: Element) {
      scrolled.push(this);
    });
    Element.prototype.scrollIntoView = scrollIntoView;

    render(
      <CompareWhoTookPart
        phase={phasesData[0]}
        comparison={{ unit: 'inputs', cell: 'parks:old' }}
        openChat={undefined}
      />
    );

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrolled[0]).toHaveTextContent('9');
    expect(screen.getAllByRole('cell')).toContain(scrolled[0]);
  });
});
