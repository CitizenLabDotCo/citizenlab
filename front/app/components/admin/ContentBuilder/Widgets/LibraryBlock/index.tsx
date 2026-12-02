import messages from './messages';

interface Props {
  templateId?: string;
  fields?: Record<string, unknown>;
}

// Every public builder must resolve this widget: a saved layout naming a widget
// its builder does not know fails to load.
const LibraryBlock = (_props: Props) => null;

LibraryBlock.craft = {
  custom: {
    title: messages.libraryBlockTitle,
  },
};

export const libraryBlockTitle = messages.libraryBlockTitle;

export default LibraryBlock;
