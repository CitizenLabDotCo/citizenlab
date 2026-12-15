import React, { useState } from 'react';

import { Key } from 'react-aria-components';

import VerticalTabs, {
  VerticalTab,
  VerticalTabList,
  VerticalTabPanel,
} from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Navigation/Vertical tabs',
  component: VerticalTabs,
  args: { children: null, selectedKey: 'General', onSelectionChange: () => {} },
} satisfies Meta<typeof VerticalTabs>;

export default meta;
type Story = StoryObj<typeof meta>;

const tabs = ['General', 'Access', 'Notifications', 'Emails'];

const VerticalTabsDemo = ({
  withIcons = false,
  tabStyle,
}: {
  withIcons?: boolean;
  tabStyle?: 'settings' | 'rail';
}) => {
  const [selectedKey, setSelectedKey] = useState<Key>('General');

  return (
    <VerticalTabs selectedKey={selectedKey} onSelectionChange={setSelectedKey}>
      <VerticalTabList tabStyle={tabStyle}>
        {tabs.map((tab) => (
          <VerticalTab
            key={tab}
            id={tab}
            icon={withIcons ? 'settings-16' : undefined}
          >
            {tab}
          </VerticalTab>
        ))}
      </VerticalTabList>
      {tabs.map((tab) => (
        <VerticalTabPanel key={tab} id={tab}>
          {tab} panel
        </VerticalTabPanel>
      ))}
    </VerticalTabs>
  );
};

export const Default: Story = {
  render: () => <VerticalTabsDemo />,
};

export const WithIcons: Story = {
  render: () => <VerticalTabsDemo withIcons />,
};

export const Rail: Story = {
  render: () => <VerticalTabsDemo tabStyle="rail" />,
};
