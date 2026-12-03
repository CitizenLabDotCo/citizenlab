import { ComponentType } from 'react';

import { IconNames } from '@citizenlab/cl2-component-library';

import { MessageDescriptor } from 'utils/cl-intl';

import messages from '../messages';

import Divider from './Divider';

type LibraryTemplate = {
  // Stored in layouts as the node's `templateId`, so changing one breaks the blocks that use it.
  id: string;
  component: ComponentType;
  title: MessageDescriptor;
  icon: IconNames;
};

// In toolbox order. A template draws only its content and adds no vertical padding: the
// builders space Library blocks themselves (see verticalRhythm.ts), the same way everywhere.
export const LIBRARY_TEMPLATES: LibraryTemplate[] = [
  {
    id: 'divider',
    component: Divider,
    title: messages.dividerTitle,
    icon: 'minus',
  },
];

export const getTemplate = (id?: string) =>
  LIBRARY_TEMPLATES.find((template) => template.id === id);
