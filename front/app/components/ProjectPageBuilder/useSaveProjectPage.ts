import { useEditor, SerializedNodes } from '@craftjs/core';

import { findNodeIdByName } from 'components/admin/ContentBuilder/resolvedName';

// Saves the layout, then clears the title and banner drafts and the undo
// history, so the builder counts as saved until the next edit.
const useSaveProjectPage = (
  onSave: (nodes: SerializedNodes) => Promise<boolean>
) => {
  const { query, actions } = useEditor();

  return async () => {
    const nodes = query.getSerializedNodes();
    const saved = await onSave(nodes);
    if (!saved) return false;

    const titleNodeId = findNodeIdByName(nodes, 'ProjectTitle');
    if (titleNodeId) {
      actions.history.ignore().setProp(titleNodeId, (props) => {
        props.title = undefined;
      });
    }
    const bannerNodeId = findNodeIdByName(nodes, 'ProjectBanner');
    if (bannerNodeId) {
      actions.history.ignore().setProp(bannerNodeId, (props) => {
        props.image = {};
        props.alt = {};
      });
    }
    actions.history.clear();

    return true;
  };
};

export default useSaveProjectPage;
