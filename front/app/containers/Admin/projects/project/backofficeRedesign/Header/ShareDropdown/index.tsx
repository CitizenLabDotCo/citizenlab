import React, { useState } from 'react';

import { IProjectData } from 'api/projects/types';
import { IUserData } from 'api/users/types';

import projectHeaderMessages from 'containers/Admin/projects/project/projectHeader/messages';

import { useIntl } from 'utils/cl-intl';

import HeaderDropdown from '../HeaderDropdown';

import RemoveManagerModal from './RemoveManagerModal';
import SharePanel from './SharePanel';

interface Props {
  project: IProjectData;
  opened: boolean;
  onOpenChange: (opened: boolean) => void;
}

const ShareDropdown = ({ project, opened, onOpenChange }: Props) => {
  const { formatMessage } = useIntl();
  const [linkCopied, setLinkCopied] = useState(false);
  const [removingManager, setRemovingManager] = useState<IUserData | null>(
    null
  );

  // The modal lives outside the dropdown, which closes and unmounts its panel.
  return (
    <>
      <HeaderDropdown
        opened={opened}
        onOpenChange={(nextOpened) => {
          setLinkCopied(false);
          onOpenChange(nextOpened);
        }}
        label={formatMessage(projectHeaderMessages.share)}
        panelLabel={formatMessage(projectHeaderMessages.shareTitle)}
        variant="secondary"
        id="e2e-share-dropdown-toggle"
        panel="share"
        content={
          <SharePanel
            project={project}
            linkCopied={linkCopied}
            onLinkCopied={() => setLinkCopied(true)}
            onRemoveManager={(user) => {
              onOpenChange(false);
              setRemovingManager(user);
            }}
          />
        }
      />
      {removingManager && (
        <RemoveManagerModal
          projectId={project.id}
          user={removingManager}
          onClose={() => setRemovingManager(null)}
        />
      )}
    </>
  );
};

export default ShareDropdown;
