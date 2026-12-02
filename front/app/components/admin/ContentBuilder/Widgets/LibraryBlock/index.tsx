import React from 'react';

import messages from './messages';
import { getTemplate } from './templates';

interface Props {
  templateId?: string;
  fields?: Record<string, unknown>;
}

// Every public builder must resolve this widget: a saved layout naming a widget
// its builder does not know fails to load.
const LibraryBlock = ({ templateId }: Props) => {
  const template = getTemplate(templateId);

  if (!template) return null;

  const Template = template.component;
  return <Template />;
};

LibraryBlock.craft = {
  custom: {
    title: messages.libraryBlockTitle,
  },
};

export const libraryBlockTitle = messages.libraryBlockTitle;

export default LibraryBlock;
