import React from 'react';

import { IPhaseAutoTags } from 'api/phase_auto_tags/types';

import { render, screen } from 'utils/testUtils/rtl';

import AutoTagsProperty from './AutoTagsProperty';

let mockAutoTags: IPhaseAutoTags | undefined;

jest.mock('api/phase_auto_tags/usePhaseAutoTags', () => () => ({
  data: mockAutoTags,
}));
jest.mock('api/analysis_taggings/useAddAnalysisTagging', () => () => ({
  mutate: jest.fn(),
}));
jest.mock('api/analysis_taggings/useDeleteAnalysisTagging', () => () => ({
  mutate: jest.fn(),
}));
jest.mock('api/phase_auto_tags/useInvalidateAutoTags', () => () => jest.fn());

const cycling = {
  id: 'cycling',
  type: 'auto_tag' as const,
  attributes: { name: 'Cycling', tag_type: 'custom' as const, total_count: 1 },
};

describe('AutoTagsProperty', () => {
  it('shows no Auto tags row when the analysis has no auto tags', () => {
    mockAutoTags = {
      data: [],
      meta: { analysis_id: 'analysis-id', taggings: [] },
    };
    render(<AutoTagsProperty ideaId="idea-id" phaseId="phase-id" />);

    expect(screen.queryByText('Auto tags')).not.toBeInTheDocument();
  });

  it('shows the row, with a way to add one, when the analysis has auto tags', () => {
    mockAutoTags = {
      data: [cycling],
      meta: { analysis_id: 'analysis-id', taggings: [] },
    };
    render(<AutoTagsProperty ideaId="idea-id" phaseId="phase-id" />);

    expect(screen.getByText('Auto tags')).toBeInTheDocument();
    expect(screen.getByText('Add auto tag')).toBeInTheDocument();
  });

  it('shows the input’s auto tags', () => {
    mockAutoTags = {
      data: [cycling],
      meta: {
        analysis_id: 'analysis-id',
        taggings: [{ id: 'tagging-id', input_id: 'idea-id', tag_id: 'cycling' }],
      },
    };
    render(<AutoTagsProperty ideaId="idea-id" phaseId="phase-id" />);

    expect(screen.getByText('Cycling')).toBeInTheDocument();
  });
});
