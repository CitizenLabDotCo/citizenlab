import React from 'react';

import { MessageDescriptor } from 'react-intl';
import { SupportedLocale } from 'typings';

import {
  ICustomFieldInputType,
  IFlatCustomField,
} from 'api/custom_fields/types';
import { IPhaseData } from 'api/phases/types';

import { isNilOrError } from 'utils/helperUtils';

import CharacterLimitSettings from './components/FormBuilderSettings/CharacterLimitSettings';
import ConfigOptionsWithLocaleSwitcher from './components/FormBuilderSettings/ConfigOptionsWithLocaleSwitcher';
import { FieldEditor } from './components/FormBuilderSettings/fieldEditor';
import FieldGroupSettings from './components/FormBuilderSettings/FieldGroupSettings';
import LinearAndRatingSettings from './components/FormBuilderSettings/LinearAndRatingSettings';
import MatrixSettings from './components/FormBuilderSettings/MatrixSettings';
import MultiselectSettings from './components/FormBuilderSettings/MultiselectSettings';
import OptionsSettings from './components/FormBuilderSettings/OptionsSettings';
import PageButtonSettings from './components/FormBuilderSettings/PageButtonSettings';
import PageLayoutSettings from './components/FormBuilderSettings/PageLayoutSettings';
import PinCountSettings from './components/FormBuilderSettings/PinCountSettings';
import PointSettings from './components/FormBuilderSettings/PointSettings';
import SentimentLinearScaleSettings from './components/FormBuilderSettings/SentimentLinearScaleSettings';
import TopicsSettings from './components/FormBuilderSettings/TopicsSettings';
import { optionInLogic, scaleValueAboveInLogic } from './edit/logic';
import { BuiltInKeyType } from './fieldLabels';

export type FormType = 'survey' | 'input_form';
export type FormBuilderConfig = {
  type: FormType;
  formBuilderTitle: MessageDescriptor;
  viewFormLinkCopy: MessageDescriptor;
  formSavedSuccessMessage: MessageDescriptor;
  toolboxTitle?: MessageDescriptor;
  supportArticleLink?: MessageDescriptor;
  formEndPageLogicOption?: MessageDescriptor;
  pagesLogicHelperText?: MessageDescriptor;

  toolboxFieldsToInclude: ICustomFieldInputType[];

  displayBuiltInFields: boolean;
  builtInFields: BuiltInKeyType[];
  showStatusBadge: boolean;

  getDeletionNotice?: (projectId: string) => React.JSX.Element;
  getWarningNotice?: () => React.JSX.Element;
  getAccessRightsNotice?: (
    projectId: string | undefined,
    phaseId: string | undefined,
    handleClose: () => void
  ) => React.JSX.Element | null;
  getUserFieldsNotice?: () => React.ReactNode;
};

// A FormBuilderConfig is a constant per builder, written before any data is
// loaded. These values depend on the phase, which the backend decides per
// participation method, so they are only known once the phase has loaded.
export type ResolvedFormBuilderConfig = FormBuilderConfig & {
  goBackUrl: string;
  isLogicEnabled: boolean;
  isParticipationPublic: boolean;
};

export const resolveFormBuilderConfig = (
  config: FormBuilderConfig,
  phase: IPhaseData,
  goBackUrl: string
): ResolvedFormBuilderConfig => ({
  ...config,
  goBackUrl,
  isLogicEnabled: phase.attributes.supports_form_logic,
  isParticipationPublic: phase.attributes.supports_public_visibility,
});

export const getIsPostingEnabled = (
  phase?: IPhaseData | Error | null | undefined
) => {
  if (!isNilOrError(phase)) {
    return phase.attributes.submission_enabled;
  }

  return false;
};

// The questions whose settings list their answers.
export const hasAnswerOptions = (inputType: ICustomFieldInputType) =>
  ['select', 'multiselect', 'multiselect_image', 'ranking'].includes(inputType);

// TODO: Clean this up and make it an actual component
// Function to return additional settings based on input type
export function getAdditionalSettings(
  editor: FieldEditor,
  locales: SupportedLocale[],
  platformLocale: SupportedLocale,
  fields: IFlatCustomField[],
  // Shown under the answers, for questions that have them.
  logicButton?: React.ReactNode
) {
  const { field, update, touch, error } = editor;
  const optionsEditor = (
    <ConfigOptionsWithLocaleSwitcher
      options={field.options ?? []}
      onChange={(updateOptions) =>
        update((field) => ({ options: updateOptions(field.options ?? []) }))
      }
      onBlur={() => touch('options')}
      error={error('options')}
      locales={locales}
      platformLocale={platformLocale}
      inputType={field.input_type}
      isInLogic={(id) => optionInLogic(fields, field.id, id)}
      logicButton={logicButton}
    />
  );

  switch (field.input_type) {
    case 'sentiment_linear_scale':
      return (
        <SentimentLinearScaleSettings
          editor={editor}
          platformLocale={platformLocale}
          locales={locales}
        />
      );
    case 'matrix_linear_scale':
      return (
        <MatrixSettings
          editor={editor}
          locales={locales}
          platformLocale={platformLocale}
          fields={fields}
        />
      );
    case 'multiselect_image':
    case 'multiselect':
      return (
        <>
          {optionsEditor}
          <MultiselectSettings editor={editor} />
          <OptionsSettings editor={editor} />
        </>
      );
    case 'ranking':
    case 'select':
      return (
        <>
          {optionsEditor}
          <OptionsSettings editor={editor} />
        </>
      );
    case 'page':
      return (
        <>
          <PageLayoutSettings editor={editor} />
          <FieldGroupSettings editor={editor} />
          {field.key === 'form_end' && <PageButtonSettings editor={editor} />}
          <PointSettings editor={editor} />
        </>
      );
    case 'linear_scale':
    case 'rating':
      return (
        <LinearAndRatingSettings
          editor={editor}
          isAboveInLogic={(maximum) =>
            scaleValueAboveInLogic(fields, field.id, maximum)
          }
          platformLocale={platformLocale}
          locales={locales}
        />
      );
    case 'point':
    case 'line':
    case 'polygon':
      return <PointSettings editor={editor} />;
    case 'multipoint':
      return (
        <>
          <PointSettings editor={editor} />
          <PinCountSettings editor={editor} />
        </>
      );
    case 'text':
    case 'multiline_text':
    case 'text_multiloc':
    case 'html_multiloc':
      return (
        <CharacterLimitSettings
          minCharacters={field.min_characters}
          maxCharacters={field.max_characters}
          onMinCharactersChange={(min_characters) => update({ min_characters })}
          onMaxCharactersChange={(max_characters) => update({ max_characters })}
          onMinCharactersBlur={() => touch('min_characters')}
          onMaxCharactersBlur={() => touch('max_characters')}
          minCharactersError={error('min_characters')}
          maxCharactersError={error('max_characters')}
        />
      );
    case 'topic_ids':
      return <TopicsSettings editor={editor} />;
    default:
      return null;
  }
}

export const findNextPageAfterCurrentPage = (
  allFields: IFlatCustomField[],
  fieldId: string
) => {
  const index = allFields.findIndex((item) => item.id === fieldId);
  if (index !== -1) {
    const nextPage = allFields
      .slice(index + 1)
      .find((item) => item.input_type === 'page');
    if (nextPage?.id) return nextPage.id;
  }
  return 'form_end';
};
