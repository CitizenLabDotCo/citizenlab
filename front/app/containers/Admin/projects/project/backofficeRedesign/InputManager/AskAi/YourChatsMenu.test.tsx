import React from 'react';

import Button from 'design-system/Button';
import { MenuTrigger } from 'design-system/Menu';

import { IPhaseChatData } from 'api/phase_chats/types';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import YourChatsMenu from './YourChatsMenu';

const chat = (
  id: string,
  attributes: Partial<IPhaseChatData['attributes']> = {}
): IPhaseChatData => ({
  id,
  type: 'phase_chat',
  attributes: {
    name: 'Trees',
    updated_at: '2026-12-15T10:00:00Z',
    phase_title_multiloc: { en: 'Ideas' },
    project_title_multiloc: { en: 'Parks' },
    participation_method: 'ideation',
    moved_from_analysis: false,
    moved_summary: null,
    ...attributes,
  },
  relationships: {
    phase: { data: { id: 'phase-1', type: 'phase' } },
    project: { data: { id: 'project-1', type: 'project' } },
  },
});

describe('YourChatsMenu', () => {
  it('labels the chats moved from AI analysis and names a moved summary Summary', async () => {
    const user = userEvent.setup();
    render(
      <MenuTrigger>
        <Button>Your chats</Button>
        <YourChatsMenu
          projectId="project-1"
          phaseId="phase-1"
          chats={[
            chat('own', { name: 'Benches' }),
            chat('moved', { name: 'Parking', moved_from_analysis: true }),
            chat('summary', {
              name: 'Summary (server)',
              moved_from_analysis: true,
              moved_summary: {
                summary: 'People want trees.',
                generated_at: null,
                created_at: '2026-03-02T09:00:00Z',
                inputs_count: 12,
                filters: {},
              },
            }),
          ]}
          currentChatId={undefined}
          onOpen={jest.fn()}
        />
      </MenuTrigger>
    );

    await user.click(screen.getByRole('button', { name: 'Your chats' }));

    const items = screen.getAllByRole('menuitemradio');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent('Benches');
    expect(items[0]).not.toHaveTextContent('Moved from AI analysis');
    expect(items[1]).toHaveTextContent('Parking');
    expect(items[1]).toHaveTextContent('Moved from AI analysis');
    expect(items[2]).toHaveTextContent('Summary');
    expect(items[2]).not.toHaveTextContent('Summary (server)');
    expect(items[2]).toHaveTextContent('Moved from AI analysis');
  });
});
