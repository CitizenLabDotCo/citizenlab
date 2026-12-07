import React from 'react';

import {
  ICustomFieldInputType,
  ICustomFieldSettingsTab,
  IFlatCustomField,
} from 'api/custom_fields/types';

import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';

import { makeCustomField } from 'utils/testUtils/customFields';
import { render, screen } from 'utils/testUtils/rtl';

import FormBuilderSettings from '.';

jest.mock('./ContentSettings', () => () => <div>Content settings</div>);
jest.mock('./LogicSettings', () => () => <div>Logic settings</div>);

const message = { id: 'test', defaultMessage: 'Test' };

const builderConfig: ResolvedFormBuilderConfig = {
  type: 'survey',
  formBuilderTitle: message,
  viewFormLinkCopy: message,
  formSavedSuccessMessage: message,
  toolboxFieldsToInclude: [],
  displayBuiltInFields: false,
  builtInFields: [],
  showStatusBadge: false,
  goBackUrl: '',
  isLogicEnabled: true,
  isParticipationPublic: false,
};

const makeField = (
  inputType: ICustomFieldInputType,
  attributes: Partial<IFlatCustomField> = {}
): IFlatCustomField => ({
  ...makeCustomField({
    id: 'field-1',
    key: 'field_1',
    input_type: inputType,
    title_multiloc: { en: 'Field' },
    created_at: '2025-06-01T00:00:00.000Z',
  }),
  id: 'field-1',
  ...attributes,
});

const renderSettings = (
  field: IFlatCustomField,
  config: ResolvedFormBuilderConfig = builderConfig,
  tab: ICustomFieldSettingsTab = 'content',
  fields: IFlatCustomField[] = [field]
) => {
  render(
    <FormBuilderSettings
      field={field}
      fields={fields}
      onChange={() => undefined}
      onFieldsChange={() => undefined}
      currentTab={tab}
      setCurrentTab={() => undefined}
      showAllErrors={false}
      closeSettings={() => undefined}
      builderConfig={config}
    />
  );
};

describe('FormBuilderSettings logic tab', () => {
  // Every question and page can have a display condition.
  it.each([
    'select',
    'linear_scale',
    'rating',
    'page',
    'multiselect',
    'multiselect_image',
    'ranking',
    'text',
    'sentiment_linear_scale',
  ] as const)('shows the logic tab for a %s field', (inputType) => {
    renderSettings(makeField(inputType));

    expect(screen.getByText('Logic')).toBeInTheDocument();
  });

  it('hides the logic tab for the end page', () => {
    renderSettings(makeField('page', { key: 'form_end' }));

    expect(screen.queryByText('Logic')).not.toBeInTheDocument();
  });

  it('hides the logic tab when the phase does not support logic', () => {
    renderSettings(makeField('select'), {
      ...builderConfig,
      isLogicEnabled: false,
    });

    expect(screen.queryByText('Logic')).not.toBeInTheDocument();
    expect(screen.getByText('Content settings')).toBeInTheDocument();
  });

  it('opens on the logic tab when asked to', () => {
    renderSettings(makeField('select'), builderConfig, 'logic');

    expect(screen.getByText('Logic settings')).toBeInTheDocument();
    expect(screen.queryByText('Content settings')).not.toBeInTheDocument();
  });
});
