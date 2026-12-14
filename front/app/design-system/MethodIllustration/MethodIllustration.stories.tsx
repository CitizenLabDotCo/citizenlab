import React from 'react';

import MethodCard from '../MethodCard';

import MethodIllustration, { IllustratedMethod } from '.';

import type { Meta, StoryObj } from '@storybook/react';

const meta = {
  title: 'Design system/Data display/Method illustration',
  component: MethodIllustration,
  args: { method: 'ideation' },
} satisfies Meta<typeof MethodIllustration>;

export default meta;
type Story = StoryObj<typeof meta>;

// The stage comes from MethodCard's art slot.
export const Default: Story = {
  render: (args) => (
    <div style={{ width: 322 }}>
      <MethodCard
        title="Ideation"
        description="Tap into your users’ collective intelligence."
        art={<MethodIllustration method={args.method} />}
      />
    </div>
  ),
};

const methods: IllustratedMethod[] = [
  'ideation',
  'native_survey',
  'proposals',
  'document_annotation',
  'poll',
  'voting',
  'common_ground',
  'information',
  'volunteering',
];

// The nine rest states, as in Figma's Method picker/Illustration.
export const All: Story = {
  render: () => (
    <div
      style={{
        width: 1011,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 24,
      }}
    >
      {methods.map((method) => (
        <MethodCard
          key={method}
          title={method}
          description=""
          art={<MethodIllustration method={method} />}
        />
      ))}
    </div>
  ),
};
