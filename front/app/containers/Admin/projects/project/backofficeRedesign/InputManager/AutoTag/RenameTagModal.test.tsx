import React from 'react';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import RenameTagModal from './RenameTagModal';

const mockUpdate = jest.fn();
jest.mock('api/analysis_tags/useUpdateAnalysisTag', () => () => ({
  mutate: mockUpdate,
  isPending: false,
}));
jest.mock('api/phase_auto_tags/useInvalidateAutoTags', () => () => jest.fn());

const renderModal = () =>
  render(
    <RenameTagModal
      analysisId="analysis"
      tag={{ id: 'parks', name: 'Parks' }}
      onClose={jest.fn()}
    />
  );

const rename = async (name: string) => {
  const field = screen.getByRole('textbox', { name: 'Tag name' });
  await userEvent.clear(field);
  await userEvent.type(field, name);
  await userEvent.click(screen.getByRole('button', { name: 'Save' }));
};

describe('RenameTagModal', () => {
  beforeEach(() => mockUpdate.mockReset());

  it('renames the auto tag in its analysis', async () => {
    renderModal();
    await rename('Green spaces');

    expect(mockUpdate).toHaveBeenCalledWith(
      { analysisId: 'analysis', id: 'parks', name: 'Green spaces' },
      expect.anything()
    );
  });

  it('says so when the name is taken', async () => {
    mockUpdate.mockImplementation((_variables, { onError }) =>
      onError({ errors: { name: [{ error: 'taken' }] } })
    );
    renderModal();
    await rename('Trees');

    expect(
      await screen.findByText('A tag with this name already exists')
    ).toBeInTheDocument();
  });
});
