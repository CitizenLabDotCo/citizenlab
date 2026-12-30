import React, { useState } from 'react';

import Badge from 'design-system/Badge';
import Disclosure from 'design-system/Disclosure';

import useCommunityMonitorProject from 'api/community_monitor/useCommunityMonitorProject';
import usePhase from 'api/phases/usePhase';

import { useIntl } from 'utils/cl-intl';

import settingsMessages from '../../messages';

import styles from './GeneralSettings.module.css';
import messages from './messages';
import PopupCard from './PopupCard';
import { POPUP_SWITCHES } from './popupSwitches';
import SurveyCard from './SurveyCard';
import 'design-system/tokens.css';

const GeneralSettings = () => {
  const { formatMessage } = useIntl();
  const { data: project } = useCommunityMonitorProject({});
  const phaseId = project?.data.relationships.current_phase?.data?.id;
  const { data: phase } = usePhase(phaseId);
  // The survey's switch and buttons are what this page is opened for most.
  const [isSurveyOpen, setIsSurveyOpen] = useState(true);

  if (!project || !phase) return null;

  return (
    <div className={styles.cards}>
      <Disclosure
        title={formatMessage(settingsMessages.survey)}
        isExpanded={isSurveyOpen}
        onExpandedChange={setIsSurveyOpen}
        summary={
          <Badge>
            {formatMessage(
              phase.data.attributes.submission_enabled
                ? settingsMessages.openForResponses
                : settingsMessages.closedForResponses
            )}
          </Badge>
        }
      >
        <SurveyCard project={project.data} phase={phase.data} />
      </Disclosure>
      <Disclosure
        title={formatMessage(messages.popup)}
        summary={
          <Badge>
            {formatMessage(messages.conditionsOn, {
              count: POPUP_SWITCHES.filter(
                ({ name }) => phase.data.attributes[name] !== false
              ).length,
            })}
          </Badge>
        }
      >
        <PopupCard phase={phase.data} />
      </Disclosure>
    </div>
  );
};

export default GeneralSettings;
