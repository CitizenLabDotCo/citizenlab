import React, { useState } from 'react';

import { useFormContext } from 'react-hook-form';

import { IFlatCustomField } from 'api/custom_fields/types';

import useLocalize from 'hooks/useLocalize';

import { SectionField } from 'components/admin/Section';
import Select from 'components/HookForm/Select';

import { FormattedMessage, useIntl } from 'utils/cl-intl';

import messages from '../../../messages';
import SharedFormSections from '../SharedFormSections';
import { StyledCollapse, StyledSection } from '../styles';

interface Props {
  questions: IFlatCustomField[];
  surveyPath: string;
  surveyTitle: string;
}

const SurveyWidgetForm = ({ questions, surveyPath, surveyTitle }: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const methods = useFormContext();
  const [openedCollapse, setOpenedCollapse] = useState<string | null>(null);

  const handleCollapseToggle = (section: string) => {
    setOpenedCollapse(openedCollapse === section ? null : section);
  };

  return (
    <>
      <SharedFormSections
        openedCollapse={openedCollapse}
        onToggleCollapse={handleCollapseToggle}
      />

      <StyledCollapse
        opened={openedCollapse === 'content'}
        onToggle={() => handleCollapseToggle('content')}
        label={<FormattedMessage {...messages.titleContent} />}
      >
        <StyledSection>
          <SectionField>
            <Select
              name="question"
              label={<FormattedMessage {...messages.fieldQuestion} />}
              options={questions.map((question) => ({
                value: question.id,
                label: localize(question.title_multiloc),
              }))}
            />
          </SectionField>
          <SectionField>
            <Select
              name="relativeLink"
              label={<FormattedMessage {...messages.fieldDestinationLink} />}
              options={[
                { value: surveyPath, label: surveyTitle },
                { value: '/', label: formatMessage(messages.homepage) },
              ]}
              disabled={
                !methods.getValues('showHeader') &&
                !methods.getValues('showFooter')
              }
            />
          </SectionField>
        </StyledSection>
      </StyledCollapse>
    </>
  );
};

export default SurveyWidgetForm;
