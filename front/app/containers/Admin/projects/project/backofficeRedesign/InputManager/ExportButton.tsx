import React from 'react';

import IconButton from 'design-system/IconButton';
import Popover, { DialogTrigger } from 'design-system/Popover';

import { ManagerType } from 'components/admin/PostManager';
import ExportButtons from 'components/admin/PostManager/components/ExportMenu/ExportButtons';

import { useIntl } from 'utils/cl-intl';

import messages from './messages';

interface Props {
  type: ManagerType;
  projectId: string;
  selectedIds: string[];
}

// The list toolbar's export: the ticked inputs, or all of the project's.
const ExportButton = ({ type, projectId, selectedIds }: Props) => {
  const { formatMessage } = useIntl();
  const hasSelection = selectedIds.length > 0;

  return (
    <DialogTrigger>
      <IconButton
        variant="bordered"
        size={32}
        icon="download-16"
        aria-label={formatMessage(messages.export)}
      />
      <Popover aria-label={formatMessage(messages.exportParticipationData)}>
        {/* Kept from the menu this replaced; the e2e tests find the export options by it. */}
        <div role="menu">
          <ExportButtons
            type={type}
            exportType={hasSelection ? 'selected_posts' : 'project'}
            exportQueryParameter={hasSelection ? selectedIds : projectId}
            projectId={projectId}
          />
        </div>
      </Popover>
    </DialogTrigger>
  );
};

export default ExportButton;
