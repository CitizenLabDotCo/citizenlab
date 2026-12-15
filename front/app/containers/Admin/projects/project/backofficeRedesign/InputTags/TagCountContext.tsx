import React, {
  ReactNode,
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';

type TagCountContextValue = {
  count?: number;
  setCount: (count?: number) => void;
};

const TagCountContext = createContext<TagCountContextValue | null>(null);

// The tags page edits a draft that is saved with the page. It shares how many
// tags the draft has, so the setup card counts the same tags as the list.
export const TagCountProvider = ({ children }: { children: ReactNode }) => {
  const [count, setCount] = useState<number>();

  return (
    <TagCountContext.Provider value={{ count, setCount }}>
      {children}
    </TagCountContext.Provider>
  );
};

export const useDraftTagCount = () => useContext(TagCountContext)?.count;

// Like useRegisterPageSaver: the tags page tells the workspace about its
// draft. Undefined when there is none, so the card counts the saved tags.
export const usePublishDraftTagCount = (count?: number) => {
  const setCount = useContext(TagCountContext)?.setCount;

  useEffect(() => {
    setCount?.(count);
    return () => setCount?.(undefined);
  }, [setCount, count]);
};
