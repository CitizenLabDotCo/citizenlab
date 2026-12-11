import React, { ComponentProps, useState } from 'react';

import { Key } from 'react-aria-components';

import Button from '../Button';
import VerticalTabs, {
  VerticalTab,
  VerticalTabList,
  VerticalTabPanel,
} from '../VerticalTabs';

import Modal from '.';

import type { Meta, StoryObj } from '@storybook/react';

// Stand-in for the _Slot body Figma draws.
const Slot = ({ fill }: { fill?: boolean }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flex: fill ? 1 : undefined,
      height: fill ? undefined : 64,
      borderRadius: 8,
      background: 'var(--gv-surface-panel-subtle)',
      border: '1px solid var(--gv-border-control)',
      font: '12px/16px var(--gv-font-family)',
      color: 'var(--gv-text-tertiary)',
    }}
  >
    Content: swap this slot
  </div>
);

const meta = {
  title: 'Design system/Overlays/Modal',
  component: Modal,
  args: {
    title: 'Modal title',
    isOpen: true,
    onOpenChange: () => {},
    children: <Slot />,
    primaryAction: { label: 'Save', onPress: (close) => close() },
    secondaryAction: { label: 'Cancel' },
  },
} satisfies Meta<typeof Modal>;

export default meta;
type Story = StoryObj<typeof meta>;

type ModalProps = ComponentProps<typeof Modal>;

const sizeStory = (size: NonNullable<ModalProps['size']>): Story => ({
  args: {
    size,
    children: <Slot fill={size === 866 || size === 920} />,
  },
});

export const Size440 = sizeStory(440);
export const Size560 = sizeStory(560);
export const Size760 = sizeStory(760);
export const Size866 = sizeStory(866);
export const Size920 = sizeStory(920);

// A wide modal that takes the height of its content, up to the maximum.
export const Size866Hug: Story = {
  args: { size: 866, height: 'hug' },
};

export const WithDescription: Story = {
  args: { description: 'One line that says what happens here.' },
};

export const PrimaryOnly: Story = {
  args: { title: 'Add files', secondaryAction: undefined },
};

export const NoFooter: Story = {
  args: { primaryAction: undefined, secondaryAction: undefined },
};

const WithTriggerExample = (args: ModalProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button onPress={() => setIsOpen(true)}>Open modal</Button>
      <Modal {...args} isOpen={isOpen} onOpenChange={setIsOpen} />
    </>
  );
};

export const WithTrigger: Story = {
  render: (args) => <WithTriggerExample {...args} />,
};

// A press on the backdrop also closes it.
export const Dismissable: Story = {
  args: { isDismissable: true },
  render: (args) => <WithTriggerExample {...args} />,
};

const tabs = ['General information', 'Resources'];

// Enough slots to make the panel scroll, so the fade at its bottom shows.
const TabsBody = () => {
  const [selectedKey, setSelectedKey] = useState<Key>(tabs[0]);

  return (
    <VerticalTabs selectedKey={selectedKey} onSelectionChange={setSelectedKey}>
      <VerticalTabList>
        {tabs.map((tab) => (
          <VerticalTab key={tab} id={tab} icon="settings-16">
            {tab}
          </VerticalTab>
        ))}
      </VerticalTabList>
      {tabs.map((tab) => (
        <VerticalTabPanel key={tab} id={tab}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((slot) => (
              <Slot key={slot} />
            ))}
          </div>
        </VerticalTabPanel>
      ))}
    </VerticalTabs>
  );
};

// Figma Overlays/Modal · Layout=Tabs: the tab column and the panel start on
// the head line, and only the panel scrolls.
export const Tabs: Story = {
  args: {
    title: 'Settings',
    size: 866,
    layout: 'tabs',
    secondaryAction: undefined,
    children: <TabsBody />,
  },
};
