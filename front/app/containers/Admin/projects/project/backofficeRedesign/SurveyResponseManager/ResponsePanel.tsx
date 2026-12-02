import React from 'react';

import DesignSystemSidePanel from 'design-system/SidePanel';
import Spinner from 'design-system/Spinner';

import { IFlatCustomField } from 'api/custom_fields/types';
import useIdeaById from 'api/ideas/useIdeaById';

import PanelHeader, {
  PanelNavigation,
} from '../InputManager/SidePanel/PanelHeader';

import ResponseAnswers from './ResponseAnswers';
import styles from './SurveyResponseManager.module.css';
import 'design-system/tokens.css';

interface Props {
  responseId: string | undefined;
  questions: IFlatCustomField[];
  context: string;
  navigation: PanelNavigation | undefined;
  onClose: () => void;
}

// Read-only: survey responses can't be edited from the back office yet.
const ResponsePanel = ({
  responseId,
  questions,
  context,
  navigation,
  onClose,
}: Props) => {
  const { data: response, isPlaceholderData } = useIdeaById(responseId);
  const isLoaded = !!response && !isPlaceholderData;

  return (
    <DesignSystemSidePanel
      isOpen={!!responseId}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
      title={context}
      headActions={
        navigation && (
          <PanelHeader navigation={navigation} inputTerm="response" />
        )
      }
    >
      <div id="e2e-side-modal-content">
        {!isLoaded && !!responseId && (
          <div className={styles.loading}>
            <Spinner />
          </div>
        )}
        {response && isLoaded && (
          <ResponseAnswers response={response.data} questions={questions} />
        )}
      </div>
    </DesignSystemSidePanel>
  );
};

export default ResponsePanel;
