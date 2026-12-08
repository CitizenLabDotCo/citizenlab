import React from 'react';

import SourceViewer, { SourcePassage, SourceProperties } from '.';

import type { Meta, StoryObj } from '@storybook/react';

const idea = (
  <>
    <strong>Separate the bike lane from car traffic along Rue Meridian</strong>
    <SourcePassage
      text="Right now cyclists share the road with buses and it feels genuinely unsafe, especially near the school at drop-off time. A protected lane would make a huge difference."
      passage="it feels genuinely unsafe"
    />
    <SourceProperties
      items={[
        { label: 'Status', value: 'Proposed' },
        { label: 'Assignee', value: 'Wiet' },
        { label: 'Source', value: 'Online' },
        { label: 'Auto tags', value: null, emptyLabel: 'No auto tags' },
      ]}
    />
  </>
);

const shared = {
  position: 'Idea 2 of 3',
  previousLabel: 'Previous source',
  nextLabel: 'Next source',
  onPrevious: () => {},
  onNext: () => {},
  action: { label: 'Manage this idea', onPress: () => {} },
};

const meta = {
  title: 'Design system/AI chat/Source viewer',
  component: SourceViewer,
  // The placements take different props, so each story draws its own.
  args: {
    ...shared,
    placement: 'panel',
    backLabel: 'Back to answer',
    onBack: () => {},
    children: idea,
  },
} satisfies Meta<typeof SourceViewer>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InThePanel: Story = {
  args: { backLabel: 'Back to answer', onBack: () => {} },
  render: () => (
    <div style={{ display: 'flex', width: 448, height: 600 }}>
      <SourceViewer
        placement="panel"
        backLabel="Back to answer"
        onBack={() => {}}
        position={shared.position}
        previousLabel={shared.previousLabel}
        nextLabel={shared.nextLabel}
        onPrevious={shared.onPrevious}
        onNext={shared.onNext}
        action={shared.action}
      >
        {idea}
      </SourceViewer>
    </div>
  ),
};

export const BesideTheChat: Story = {
  args: { placement: 'beside', closeLabel: 'Close', onClose: () => {} },
  render: () => (
    <div style={{ display: 'flex', width: 1000, height: 600 }}>
      <div style={{ flex: 1 }} />
      <SourceViewer
        placement="beside"
        closeLabel="Close"
        onClose={() => {}}
        position={shared.position}
        previousLabel={shared.previousLabel}
        nextLabel={shared.nextLabel}
        onPrevious={shared.onPrevious}
        onNext={shared.onNext}
        action={shared.action}
      >
        {idea}
      </SourceViewer>
    </div>
  ),
};
