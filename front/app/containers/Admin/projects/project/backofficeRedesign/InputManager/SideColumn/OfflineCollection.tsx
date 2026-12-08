import React, { ReactNode, useState } from 'react';

import Disclosure from 'design-system/Disclosure';

import useAddIdea from 'api/ideas/useAddIdea';
import { IPhaseData } from 'api/phases/types';
import useProjectById from 'api/projects/useProjectById';

import tracks from 'containers/Admin/projects/_shared/components/NewIdeaButton/tracks';
import AddInputModal from 'containers/Admin/projects/project/backofficeRedesign/Phase/BuildPanel/BuildFields/MethodSection/AddInputModal';
import FullFormLink from 'containers/Admin/projects/project/backofficeRedesign/Phase/BuildPanel/BuildFields/MethodSection/FullFormLink';

import { trackEventByName } from 'utils/analytics';
import { useIntl } from 'utils/cl-intl';
import { useLocation } from 'utils/router';

import { isChannelOn } from '../channels';
import messages from '../messages';

import Card from './Card';
import OfflineFormsButton from './OfflineFormsButton';
import styles from './SideColumn.module.css';
import 'design-system/tokens.css';

interface Props {
  phase: IPhaseData;
  children?: ReactNode;
  /** Off when another card follows and takes the remaining height. */
  fillHeight?: boolean;
}

const OfflineCollection = ({ phase, children, fillHeight = true }: Props) => {
  const { formatMessage } = useIntl();
  const { pathname } = useLocation();
  const { input_term: inputTerm } = phase.attributes;
  const [addOpened, setAddOpened] = useState(false);
  const { mutateAsync: addIdea } = useAddIdea();
  const { data: project } = useProjectById(phase.relationships.project.data.id);
  const addLabel = formatMessage(messages.addInput, { inputTerm });

  return (
    <Card fillHeight={fillHeight}>
      {/* Only the actions, so the product tour does not light up the whole column. */}
      <div className={`${styles.actions} intercom-product-tour-manage-actions`}>
        <Disclosure
          header="button"
          title={addLabel}
          actionIcon="plus-16"
          onPress={() => {
            trackEventByName(tracks.clickNewIdea.name, {
              pathnameFrom: pathname,
            });
            setAddOpened(true);
          }}
        />
        <OfflineFormsButton
          phase={phase}
          label={formatMessage(
            isChannelOn(phase, 'paper')
              ? messages.importPaperForm
              : messages.importSpreadsheet
          )}
          cardIcon="upload-16"
        />
        {children}
      </div>
      {addOpened && (
        <AddInputModal
          phaseId={phase.id}
          kind="input"
          header={addLabel}
          fullFormLink={
            project && (
              <FullFormLink
                to="/projects/$slug/ideas/new/$phaseId"
                params={{
                  slug: project.data.attributes.slug,
                  phaseId: phase.id,
                }}
              />
            )
          }
          onSubmit={(values) =>
            addIdea({
              phaseId: phase.id,
              requestBody: { ...values, publication_status: 'published' },
            })
          }
          onClose={() => setAddOpened(false)}
        />
      )}
    </Card>
  );
};

export default OfflineCollection;
