import React from 'react';

import { IInputTopicData } from 'api/input_topics/types';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import RenameTagModal from './RenameTagModal';

const mockUpdate = jest.fn();
jest.mock('api/input_topics/useUpdateInputTopic', () => () => ({
  mutate: mockUpdate,
  isPending: false,
}));

const tag = {
  id: 'parks',
  type: 'input_topic',
  attributes: {
    title_multiloc: { en: 'Parks', 'nl-BE': 'Parken' },
    full_title_multiloc: { en: 'Parks', 'nl-BE': 'Parken' },
  },
} as unknown as IInputTopicData; // A fixture: only the fields the modal reads.

describe('RenameTagModal', () => {
  it('renames the shown language and keeps the other translations', async () => {
    render(
      <RenameTagModal
        projectId="project"
        tag={tag}
        topics={[tag]}
        onClose={jest.fn()}
      />
    );

    const field = screen.getByRole('textbox', { name: 'Tag name' });
    await userEvent.clear(field);
    await userEvent.type(field, 'Green spaces');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));

    expect(mockUpdate).toHaveBeenCalledWith(
      {
        projectId: 'project',
        id: 'parks',
        title_multiloc: { en: 'Green spaces', 'nl-BE': 'Parken' },
      },
      expect.anything()
    );
  });
});
