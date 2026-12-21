import React from 'react';

import {
  ICustomFieldInputType,
  ICustomFieldSettingsTab,
  IFlatCustomField,
} from 'api/custom_fields/types';

import useFeatureFlag from 'hooks/useFeatureFlag';

import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';

import { makeCustomField } from 'utils/testUtils/customFields';
import { render, screen, userEvent } from 'utils/testUtils/rtl';

import FormBuilderSettings from '.';

jest.mock(
  './ContentSettings',
  () =>
    ({ logicButton }: { logicButton?: React.ReactNode }) =>
      (
        <div>
          Content settings
          {logicButton}
        </div>
      )
);
jest.mock('./LogicSettings', () => () => <div>Logic settings</div>);
jest.mock('hooks/useFeatureFlag', () => jest.fn(() => false));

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

const onOpenLogic = jest.fn();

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
      onOpenLogic={onOpenLogic}
      currentTab={tab}
      setCurrentTab={() => undefined}
      showAllErrors={false}
      closeSettings={() => undefined}
      builderConfig={config}
    />
  );
};

// The multiselect with a rule, on a page with its jump.
const withRule = (field: IFlatCustomField) => [
  makeCustomField({
    id: 'page-1',
    input_type: 'page',
    logic: {
      jumps: [
        {
          when: {
            all: [{ field: field.id, op: 'contains_any', value: ['option-a'] }],
          },
          goto: 'page-2',
        },
      ],
    },
  }),
  field,
  makeCustomField({ id: 'page-2', input_type: 'page' }),
];

describe('FormBuilderSettings logic tab', () => {
  it.each(['select', 'linear_scale', 'rating', 'page'] as const)(
    'shows the logic tab for a %s field',
    (inputType) => {
      renderSettings(makeField(inputType));

      expect(screen.getByText('Logic')).toBeInTheDocument();
    }
  );

  it.each([
    'multiselect',
    'multiselect_image',
    'ranking',
    'text',
    'sentiment_linear_scale',
  ] as const)('hides the logic tab for a %s field', (inputType) => {
    renderSettings(makeField(inputType));

    expect(screen.queryByText('Logic')).not.toBeInTheDocument();
    expect(screen.getByText('Content settings')).toBeInTheDocument();
  });

  it('hides the logic tab for the end page', () => {
    renderSettings(makeField('page', { key: 'form_end' }));

    expect(screen.queryByText('Logic')).not.toBeInTheDocument();
  });

  it.each(['multiselect', 'multiselect_image'] as const)(
    'shows the logic tab for a %s field created before 2026-01-18 that has rules',
    (inputType) => {
      const field = makeField(inputType, {
        created_at: '2026-01-17T23:59:59.000Z',
      });
      renderSettings(field, builderConfig, 'content', withRule(field));

      expect(screen.getByText('Logic')).toBeInTheDocument();
    }
  );

  it('hides the logic tab for a multiselect field created on 2026-01-18 that has rules', () => {
    const field = makeField('multiselect', {
      created_at: '2026-01-18T00:00:00.000Z',
    });
    renderSettings(field, builderConfig, 'content', withRule(field));

    expect(screen.queryByText('Logic')).not.toBeInTheDocument();
  });

  it('hides the logic tab for an old multiselect field without rules', () => {
    renderSettings(
      makeField('multiselect', {
        created_at: '2025-01-01T00:00:00.000Z',
      })
    );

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

describe('FormBuilderSettings logic with advanced survey logic', () => {
  beforeEach(() => {
    jest.mocked(useFeatureFlag).mockReturnValue(true);
  });

  afterEach(() => {
    jest.mocked(useFeatureFlag).mockReturnValue(false);
  });

  // Every question and page can have a display condition.
  it.each([
    'select',
    'page',
    'multiselect',
    'ranking',
    'text',
    'sentiment_linear_scale',
  ] as const)(
    'opens the logic modal instead of a tab for a %s field',
    async (inputType) => {
      renderSettings(makeField(inputType));

      expect(screen.queryByText('Logic')).not.toBeInTheDocument();
      expect(screen.getByText('Content settings')).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'Add logic' }));
      expect(onOpenLogic).toHaveBeenCalled();
    }
  );

  it('shows the logic of a field that has some', () => {
    const page = makeField('page', {
      logic: { display: { all: [{ field: 'q0', op: 'present' }] } },
    });
    renderSettings(page, builderConfig, 'content', [page]);

    expect(
      screen.getByRole('button', { name: 'Show logic' })
    ).toBeInTheDocument();
  });

  it('has no logic for the end page', () => {
    renderSettings(makeField('page', { key: 'form_end' }));

    expect(
      screen.queryByRole('button', { name: /logic/ })
    ).not.toBeInTheDocument();
  });
});
