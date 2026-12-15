import React, { useState } from 'react';

import { Key } from 'react-aria-components';

import Button from '../Button';

import Tabs, { Tab, TabList, TabPanel } from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Navigation/Tabs',
  component: Tabs,
  args: { children: null, selectedKey: 'General', onSelectionChange: () => {} },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

const tabs = ['General', 'Access', 'Notifications', 'Emails'];

const TabsDemo = ({ size }: { size?: 'small' }) => {
  const [selectedKey, setSelectedKey] = useState<Key>('General');

  return (
    <div style={{ width: 560 }}>
      <Tabs selectedKey={selectedKey} onSelectionChange={setSelectedKey}>
        <TabList aria-label="Settings" size={size}>
          {tabs.map((tab) => (
            <Tab key={tab} id={tab}>
              {tab}
            </Tab>
          ))}
        </TabList>
        {tabs.map((tab) => (
          <TabPanel key={tab} id={tab}>
            {tab} panel
          </TabPanel>
        ))}
      </Tabs>
    </div>
  );
};

export const Default: Story = {
  render: () => <TabsDemo />,
};

export const Small: Story = {
  render: () => <TabsDemo size="small" />,
};

export const WithActions: Story = {
  render: () => (
    <div style={{ width: 720 }}>
      <Tabs selectedKey="General" onSelectionChange={() => {}}>
        <TabList
          aria-label="Settings"
          actions={
            <Button size={32} icon="shield-16">
              Seats overview
            </Button>
          }
        >
          {tabs.map((tab) => (
            <Tab key={tab} id={tab}>
              {tab}
            </Tab>
          ))}
        </TabList>
        <TabPanel id="General">General panel</TabPanel>
      </Tabs>
    </div>
  ),
};
