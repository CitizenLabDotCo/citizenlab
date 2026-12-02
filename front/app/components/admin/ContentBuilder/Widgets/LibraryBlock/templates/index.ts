import { ComponentType } from 'react';

import { MessageDescriptor } from 'utils/cl-intl';

import messages from '../messages';

import Divider from './Divider';

type LibraryTemplate = {
  component: ComponentType;
  title: MessageDescriptor;
};

// Keys are stored in layouts as the node's `templateId`, so renaming one breaks the blocks
// that use it.
const TEMPLATES = {
  divider: { component: Divider, title: messages.dividerTitle },
} satisfies Record<string, LibraryTemplate>;

type TemplateId = keyof typeof TEMPLATES;

const isTemplateId = (id: string): id is TemplateId =>
  Object.prototype.hasOwnProperty.call(TEMPLATES, id);

export const getTemplate = (id?: string): LibraryTemplate | undefined =>
  id && isTemplateId(id) ? TEMPLATES[id] : undefined;
