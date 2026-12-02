import React from 'react';

import { useEditor, ROOT_NODE } from '@craftjs/core';

import { CONTENT_BUILDER_DELETE_ELEMENT_EVENT } from 'components/admin/ContentBuilder/constants';
import Settings from 'components/admin/ContentBuilder/Settings/Settings';
import { SelectedNode } from 'components/admin/ContentBuilder/Settings/typings';

import { MessageDescriptor } from 'utils/cl-intl';
import eventEmitter from 'utils/eventEmitter';

interface Props {
  titles: Record<string, MessageDescriptor>;
  /**
   * Called when the panel is closed through its close button, after the widget is
   * deselected. Deleting the widget closes the panel too but does not call this:
   * it is a different intention, and it has its own event.
   */
  onClose?: () => void;
}

const SettingsWrapper = ({ titles, onClose }: Props) => {
  const { actions, selectedNode, isEnabled } = useEditor((state, query) => {
    const currentNodeId: string = query.getEvent('selected').last();
    let selectedNode: SelectedNode | undefined;

    if (currentNodeId) {
      const name = state.nodes[currentNodeId].data.name;

      selectedNode = {
        id: currentNodeId,
        name,
        title: titles[name],
        props: state.nodes[currentNodeId].data.props,
        // TODO: Fix this the next time the file is edited.
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        settings: state.nodes[currentNodeId].related?.settings,
        isDeletable: query.node(currentNodeId).isDeletable(),
        custom: state.nodes[currentNodeId].data.custom,
      };
    }

    return {
      selectedNode,
      isEnabled: state.options.enabled,
    };
  });

  const closeSettings = () => {
    actions.selectNode();
    onClose?.();
  };

  const showSettings =
    selectedNode &&
    isEnabled &&
    selectedNode.id !== ROOT_NODE &&
    selectedNode.name !== 'Box';

  if (!showSettings) return null;

  return (
    <Settings
      selectedNode={selectedNode}
      onClose={closeSettings}
      onDelete={() => {
        actions.delete(selectedNode.id);
        eventEmitter.emit<SelectedNode>(
          CONTENT_BUILDER_DELETE_ELEMENT_EVENT,
          selectedNode
        );
      }}
    />
  );
};

export default SettingsWrapper;
