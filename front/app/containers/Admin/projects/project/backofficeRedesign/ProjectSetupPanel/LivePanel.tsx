import React from 'react';

import { router } from 'routes';

import { IProjectData } from 'api/projects/types';

import useLocale from 'hooks/useLocale';

import { useIntl } from 'utils/cl-intl';

import backofficeRedesignMessages from '../messages';

import styles from './LivePanel.module.css';
import messages from './messages';
import PanelDivider from './PanelDivider';
import PanelHeading from './PanelHeading';
import ParticipantsGraph from './ParticipantsGraph';
import SetupCard from './SetupCard';

interface Props {
  project: IProjectData;
}

const LivePanel = ({ project }: Props) => {
  const { formatMessage } = useIntl();
  const locale = useLocale();
  const projectId = project.id;

  const collecting = project.attributes.participation_status === 'active';

  return (
    <div>
      <PanelHeading
        title={formatMessage(
          collecting
            ? messages.collectingNow
            : backofficeRedesignMessages.participation
        )}
      />
      <div className="intercom-product-tour-project-participants">
        <ParticipantsGraph project={project} />
      </div>
      <PanelDivider />
      <div className="intercom-product-tour-project-next-actions">
        <PanelHeading title={formatMessage(messages.nextActions)} />

        <div className={styles.actions}>
          <SetupCard
            id="e2e-next-action-message-participants"
            title={formatMessage(messages.actionMessageParticipants)}
            behaviour={{
              kind: 'action',
              icon: 'chevron-right-16',
              // Through the router, so the guard can ask about unsaved changes.
              onClick: () =>
                router.navigate({
                  to: '/$locale/admin/projects/$projectId/messaging',
                  params: { locale, projectId },
                }),
            }}
          />
        </div>
      </div>
    </div>
  );
};

export default LivePanel;
