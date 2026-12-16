import React from 'react';

import { colors } from '@citizenlab/cl2-component-library';
import {
  Editor as CraftEditor,
  Options,
  SerializedNodes,
  Resolver,
} from '@craftjs/core';

import RenderNode from 'containers/Admin/pagesAndMenu/containers/ContentBuilder/components/Editor/RenderNode';

import CollapsingWhenEmptyBox from 'components/admin/ContentBuilder/CollapsingWhenEmptyBox';
import { useVerticalRhythmMargin } from 'components/admin/ContentBuilder/verticalRhythm';
import { ScopedDndContext } from 'components/admin/ResourceList/SortableList';

type EditorProps = {
  isPreview: boolean;
  resolver?: Resolver;
  onNodesChange?: (nodes: SerializedNodes) => void;
  // Builders that paint their own drop feedback pass their own config here.
  indicator?: Options['indicator'];
  children?: React.ReactNode;
};

const DEFAULT_INDICATOR: Options['indicator'] = {
  success: colors.green300,
  error: 'red',
  transition: 'none',
};

// Without a wrapper element, craftjs crashes.
const PlainDiv = ({ render }) => {
  const marginTop = useVerticalRhythmMargin();

  return (
    <CollapsingWhenEmptyBox mt={marginTop}>{render}</CollapsingWhenEmptyBox>
  );
};

const Editor: React.FC<EditorProps> = ({
  isPreview,
  resolver,
  onNodesChange,
  indicator,
  children,
}) => {
  return (
    <CraftEditor
      resolver={resolver}
      indicator={indicator ?? DEFAULT_INDICATOR}
      onRender={isPreview ? PlainDiv : RenderNode}
      enabled={!isPreview}
      onNodesChange={(data) => {
        onNodesChange && onNodesChange(data.getSerializedNodes());
      }}
    >
      <ScopedDndContext.Provider value={!isPreview}>
        {children}
      </ScopedDndContext.Provider>
    </CraftEditor>
  );
};

export default Editor;
