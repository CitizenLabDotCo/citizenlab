import React, { useState } from 'react';

import IconButton from 'design-system/IconButton';

import { IPhaseData } from 'api/phases/types';

import tracks from 'containers/Admin/projects/_shared/components/NewIdeaButton/tracks';

import { ManagerType } from 'components/admin/PostManager';

import { trackEventByName } from 'utils/analytics';
import { useIntl } from 'utils/cl-intl';
import { useLocation } from 'utils/router';

import AddInputDialog from './AddInputDialog';
import { isChannelOn } from './channels';
import ExportButton from './ExportButton';
import messages from './messages';
import OfflineFormsButton from './SideColumn/OfflineFormsButton';

interface Props {
  type: ManagerType;
  phase: IPhaseData;
  selectedIds: string[];
}

// The list toolbar's last group: import, export and add an input.
const ListActions = ({ type, phase, selectedIds }: Props) => {
  const { formatMessage } = useIntl();
  const { pathname } = useLocation();
  const [addOpened, setAddOpened] = useState(false);
  const inputTerm = phase.attributes.input_term;

  return (
    <>
      <OfflineFormsButton
        phase={phase}
        label={formatMessage(
          isChannelOn(phase, 'paper')
            ? messages.importPaperForm
            : messages.importSpreadsheet
        )}
        trigger="toolbar"
      />
      <ExportButton
        type={type}
        projectId={phase.relationships.project.data.id}
        selectedIds={selectedIds}
      />
      <IconButton
        variant="bordered"
        size={32}
        icon="plus-16"
        aria-label={formatMessage(messages.addInput, { inputTerm })}
        onPress={() => {
          trackEventByName(tracks.clickNewIdea.name, {
            pathnameFrom: pathname,
          });
          setAddOpened(true);
        }}
      />
      {addOpened && (
        <AddInputDialog phase={phase} onClose={() => setAddOpened(false)} />
      )}
    </>
  );
};

export default ListActions;
