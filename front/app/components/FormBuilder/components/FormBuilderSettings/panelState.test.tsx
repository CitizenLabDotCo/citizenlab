import React, { useMemo, useState } from 'react';

import {
  ICustomFieldSettingsTab,
  IFlatCustomField,
} from 'api/custom_fields/types';

import useFeatureFlag from 'hooks/useFeatureFlag';

import { replaceField } from 'components/FormBuilder/edit/state';
import { createValidationSchema } from 'components/FormBuilder/edit/utils';
import {
  ServerFieldErrors,
  validateFields,
} from 'components/FormBuilder/edit/validation';
import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';

import { useIntl } from 'utils/cl-intl';
import { makeCustomField } from 'utils/testUtils/customFields';
import { act, fireEvent, render, screen } from 'utils/testUtils/rtl';

import FormBuilderSettings from '.';

const mockAddOptionImage = jest.fn();
jest.mock(
  'api/content_field_option_images/useAddCustomFieldOptionImage',
  () => () => ({ mutateAsync: mockAddOptionImage })
);

jest.mock('components/UI/ImagesDropzone', () => ({
  __esModule: true,
  default: ({
    id,
    onAdd,
  }: {
    id: string;
    onAdd: (files: unknown[]) => void;
  }) => (
    <button
      id={id}
      type="button"
      onClick={() => onAdd([{ base64: 'image' }])}
    />
  ),
}));

jest.mock('hooks/useFeatureFlag', () => jest.fn(() => false));

jest.mock('utils/router', () => ({
  ...jest.requireActual('utils/router'),
  useParams: () => ({ projectId: 'projectId', phaseId: 'phaseId' }),
}));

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

const titleError = /provide a question title/i;

const makeFields = () => [
  makeCustomField({ id: 'page-1', input_type: 'page' }),
  makeCustomField({ id: 'q', input_type: 'text' }),
  makeCustomField({
    id: 'choice',
    input_type: 'select',
    options: [
      { id: 'option-a', key: 'a', title_multiloc: { en: 'Option A' } },
      { id: 'option-b', key: 'b', title_multiloc: { en: 'Option B' } },
    ],
  }),
  makeCustomField({ id: 'page-2', input_type: 'page' }),
  makeCustomField({ id: 'page-3', input_type: 'page' }),
  makeCustomField({ id: 'page-end', key: 'form_end', input_type: 'page' }),
];

type HarnessProps = {
  initialFields: IFlatCustomField[];
  id: string;
  tab?: ICustomFieldSettingsTab;
  showAllErrors?: boolean;
  serverErrors?: ServerFieldErrors;
  onChange: jest.Mock;
  onRender?: (fields: IFlatCustomField[]) => void;
};

// Holds and validates the fields like the builder does.
const Harness = ({
  initialFields,
  id,
  tab = 'content',
  showAllErrors = false,
  serverErrors,
  onChange,
  onRender,
}: HarnessProps) => {
  const { formatMessage } = useIntl();
  const schema = useMemo(
    () =>
      createValidationSchema(formatMessage, {
        displayConditionsEnabled: true,
      }),
    [formatMessage]
  );
  const [fields, setFields] = useState(initialFields);
  onRender?.(fields);
  const field = fields.find((field) => field.id === id);
  if (!field) return null;

  return (
    <FormBuilderSettings
      field={field}
      fields={fields}
      onFieldsChange={setFields}
      onOpenLogic={() => undefined}
      onChange={(id, change) => {
        onChange(id, typeof change === 'function' ? change(field) : change);
        setFields((fields) =>
          replaceField(fields, id, (field) => ({
            ...field,
            ...(typeof change === 'function' ? change(field) : change),
          }))
        );
      }}
      currentTab={tab}
      setCurrentTab={() => undefined}
      validationErrors={validateFields(fields, schema)[id]}
      serverErrors={serverErrors}
      showAllErrors={showAllErrors}
      closeSettings={() => undefined}
      builderConfig={builderConfig}
    />
  );
};

const renderPanel = (props: Omit<HarnessProps, 'onChange'>) => {
  const onChange = jest.fn();
  const { rerender } = render(<Harness {...props} onChange={onChange} />);
  return {
    onChange,
    rerender: (changes: Partial<HarnessProps>) =>
      rerender(<Harness {...props} {...changes} onChange={onChange} />),
  };
};

const getTitleInput = () => {
  const input = document.getElementById('e2e-title-multiloc');
  if (!(input instanceof HTMLInputElement)) {
    throw new Error('The title input is missing');
  }
  return input;
};

describe('FormBuilderSettings state', () => {
  // A reported change makes the form dirty, which triggers an autosave.
  it.each([1, 2])(
    'does not report a change when it opens (field %i)',
    async (index) => {
      const fields = makeFields();
      const { onChange } = renderPanel({
        initialFields: fields,
        id: fields[index].id,
      });

      await screen.findAllByRole('textbox');
      expect(onChange).not.toHaveBeenCalled();
    }
  );

  it('reports only the changed attribute', () => {
    const fields = makeFields();
    const { onChange } = renderPanel({
      initialFields: fields,
      id: fields[1].id,
    });

    fireEvent.change(getTitleInput(), { target: { value: 'New title' } });

    expect(onChange).toHaveBeenLastCalledWith(fields[1].id, {
      title_multiloc: expect.objectContaining({ en: 'New title' }),
    });
    expect(getTitleInput()).toHaveValue('New title');
  });

  it('reports a page rule as a change to the field', () => {
    const fields = makeFields();
    const { onChange } = renderPanel({
      initialFields: fields,
      id: fields[0].id,
      tab: 'logic',
    });

    const addRule = document.querySelector('[data-cy="e2e-add-rule-button"]');
    if (!addRule) throw new Error('The add rule button is missing');
    fireEvent.click(addRule);
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: 'page-3' },
    });

    expect(onChange).toHaveBeenLastCalledWith(fields[0].id, {
      logic: { next: 'page-3' },
    });
  });

  it("stores a rule for an option that was just added on the question's page", () => {
    const fields = makeFields();
    let latestFields = fields;
    const { onChange, rerender } = renderPanel({
      initialFields: fields,
      id: fields[2].id,
      onRender: (rendered) => {
        latestFields = rendered;
      },
    });

    const addAnswer = document.querySelector('[data-cy="e2e-add-answer"]');
    if (!addAnswer) throw new Error('The add answer button is missing');
    fireEvent.click(addAnswer);
    const newOptionInput = document.getElementById('e2e-option-input-2');
    if (!newOptionInput) throw new Error('The new option input is missing');
    fireEvent.change(newOptionInput, { target: { value: 'Option C' } });

    rerender({ tab: 'logic' });
    const addRuleButtons = document.querySelectorAll(
      '[data-cy="e2e-add-rule-button"]'
    );
    fireEvent.click(addRuleButtons[2]);
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: 'page-3' },
    });

    const optionChanges = onChange.mock.calls
      .map(([, changes]) => changes.options)
      .filter(Boolean);
    const newOptionId = optionChanges[optionChanges.length - 1][2].id;
    expect(newOptionId).toEqual(expect.any(String));
    expect(latestFields[0].logic).toEqual({
      jumps: [
        {
          when: {
            all: [{ field: 'choice', op: 'one_of', value: [newOptionId] }],
          },
          goto: 'page-3',
        },
      ],
    });
  });

  it('focuses the input of an option that was just added', () => {
    const fields = makeFields();
    renderPanel({ initialFields: fields, id: fields[2].id });

    // With an "other" option, the new option goes before it.
    const otherToggle = document.querySelector(
      '[data-cy="e2e-other-option-toggle"] input'
    );
    if (!otherToggle) throw new Error('The other option toggle is missing');
    fireEvent.click(otherToggle);
    const addAnswer = document.querySelector('[data-cy="e2e-add-answer"]');
    if (!addAnswer) throw new Error('The add answer button is missing');
    fireEvent.click(addAnswer);

    expect(document.activeElement).toBe(
      document.getElementById('e2e-option-input-2')
    );
  });

  it('keeps the edits made to other options while an image uploads', async () => {
    let finishUpload: (image: {
      data: { id: string; attributes: { versions: object } };
    }) => void = () => {};
    mockAddOptionImage.mockReturnValue(
      new Promise((resolve) => {
        finishUpload = resolve;
      })
    );
    const fields = makeFields();
    fields[2] = { ...fields[2], input_type: 'multiselect_image' };
    let latestFields = fields;
    renderPanel({
      initialFields: fields,
      id: fields[2].id,
      onRender: (rendered) => {
        latestFields = rendered;
      },
    });

    const addImage = document.getElementById('e2e-option-image-0');
    if (!addImage) throw new Error('The image dropzone is missing');
    fireEvent.click(addImage);
    const secondOptionInput = document.getElementById('e2e-option-input-1');
    if (!secondOptionInput) throw new Error('The option input is missing');
    fireEvent.change(secondOptionInput, { target: { value: 'Renamed' } });
    await act(async () => {
      finishUpload({ data: { id: 'image-1', attributes: { versions: {} } } });
    });

    const options = latestFields[2].options ?? [];
    expect(options[0]).toMatchObject({ id: 'option-a', image_id: 'image-1' });
    expect(options[1]).toMatchObject({
      id: 'option-b',
      title_multiloc: { en: 'Renamed' },
    });
  });

  it('shows a validation error once the input is left', () => {
    const fields = makeFields();
    renderPanel({ initialFields: fields, id: fields[1].id });

    fireEvent.change(getTitleInput(), { target: { value: '' } });
    expect(screen.queryByText(titleError)).not.toBeInTheDocument();

    fireEvent.blur(getTitleInput());
    expect(screen.getByText(titleError)).toBeInTheDocument();

    fireEvent.change(getTitleInput(), { target: { value: 'Fixed' } });
    expect(screen.queryByText(titleError)).not.toBeInTheDocument();
  });

  it('shows all validation errors after a failed save', () => {
    const fields = makeFields();
    fields[1] = { ...fields[1], title_multiloc: { en: '' } };
    const { rerender } = renderPanel({
      initialFields: fields,
      id: fields[1].id,
    });

    expect(screen.queryByText(titleError)).not.toBeInTheDocument();
    rerender({ showAllErrors: true });

    expect(screen.getByText(titleError)).toBeInTheDocument();
  });

  it('shows the errors the server returned', () => {
    const fields = makeFields();
    renderPanel({
      initialFields: fields,
      id: fields[1].id,
      serverErrors: { title_multiloc: { error: 'blank' } },
    });

    expect(getTitleInput()).toHaveAttribute('aria-invalid', 'true');
    expect(
      document.getElementById('e2e-title-multiloc-error')
    ).toBeInTheDocument();
  });
});

describe('FormBuilderSettings logic button', () => {
  beforeEach(() => {
    jest.mocked(useFeatureFlag).mockReturnValue(true);
  });

  afterEach(() => {
    jest.mocked(useFeatureFlag).mockReturnValue(false);
  });

  const follows = (earlier: Element | null, later: Element | null) =>
    !!earlier &&
    !!later &&
    !!(
      earlier.compareDocumentPosition(later) & Node.DOCUMENT_POSITION_FOLLOWING
    );

  it('sits under the button that adds an answer', () => {
    const fields = makeFields();
    renderPanel({ initialFields: fields, id: 'choice' });

    const addAnswer = document.querySelector('[data-cy="e2e-add-answer"]');
    const logic = screen.getByRole('button', { name: 'Add logic' });
    const otherToggle = document.querySelector(
      '[data-cy="e2e-other-option-toggle"]'
    );
    expect(follows(addAnswer, logic)).toBe(true);
    expect(follows(logic, otherToggle)).toBe(true);
  });

  it('sits at the bottom for a question without answers', () => {
    const fields = makeFields();
    renderPanel({ initialFields: fields, id: 'q' });

    const required = document.getElementById('e2e-required-toggle');
    const logic = screen.getByRole('button', { name: 'Add logic' });
    expect(follows(required, logic)).toBe(true);
  });
});
