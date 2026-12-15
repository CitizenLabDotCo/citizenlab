import React, { useEffect } from 'react';

import { Frame, Element, useEditor, SerializedNode } from '@craftjs/core';

import { getImagesToBeLoaded, allImagesLoaded } from './imageLoading';

type ContentBuilderFrame = {
  editorData?: Record<string, SerializedNode>;
  children?: React.ReactNode;
  onLoadImages?: () => void;
};

const ContentBuilderFrame = ({
  editorData,
  children,
  onLoadImages,
}: ContentBuilderFrame) => {
  const { actions } = useEditor();

  useEffect(() => {
    if (editorData) {
      actions.deserialize(editorData);
      // Loading the layout is not an edit: leave nothing to undo, so the
      // history only holds changes made since the page opened.
      actions.history.clear();

      if (onLoadImages) {
        const imagesToBeLoaded = getImagesToBeLoaded(editorData);

        allImagesLoaded(imagesToBeLoaded).then(() => {
          onLoadImages();
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorData]);

  return (
    <Frame>
      <Element id="e2e-content-builder-frame" is="div" canvas>
        {children}
      </Element>
    </Frame>
  );
};

export default ContentBuilderFrame;
