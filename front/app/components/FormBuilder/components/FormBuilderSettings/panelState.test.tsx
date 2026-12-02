import React, { useMemo, useState } from 'react';

import { ICustomFieldSettingsTab } from 'api/custom_fields/types';

import {
  BuilderField,
  replaceField,
  toBuilderFields,
} from 'components/FormBuilder/edit/state';
import { createValidationSchema } from 'components/FormBuilder/edit/utils';
import {
  ServerFieldErrors,
  validateFields,
} from 'components/FormBuilder/edit/validation';
import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';

import { useIntl } from 'utils/cl-intl';
import { makeCustomField } from 'utils/testUtils/customFields';
import { fireEvent, render, screen } from 'utils/testUtils/rtl';

import FormBuilderSettings from '.';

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

const makeFields = () =>
  toBuilderFields([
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
  ]);

type HarnessProps = {
  initialFields: BuilderField[];
  uid: string;
  tab?: ICustomFieldSettingsTab;
  showAllErrors?: boolean;
  serverErrors?: ServerFieldErrors;
  onChange: jest.Mock;
};

// Holds and validates the fields like the builder does.
const Harness = ({
  initialFields,
  uid,
  tab = 'content',
  showAllErrors = false,
  serverErrors,
  onChange,
}: HarnessProps) => {
  const { formatMessage } = useIntl();
  const schema = useMemo(
    () => createValidationSchema(formatMessage),
    [formatMessage]
  );
  const [fields, setFields] = useState(initialFields);
  const field = fields.find((field) => field.uid === uid);
  if (!field) return null;

  return (
    <FormBuilderSettings
      field={field}
      fields={fields}
      onChange={(uid, changes) => {
        onChange(uid, changes);
        setFields((fields) =>
          replaceField(fields, uid, (field) => ({ ...field, ...changes }))
        );
      }}
      currentTab={tab}
      setCurrentTab={() => undefined}
      validationErrors={validateFields(fields, schema)[uid]}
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
        uid: fields[index].uid,
      });

      await screen.findAllByRole('textbox');
      expect(onChange).not.toHaveBeenCalled();
    }
  );

  it('reports only the changed attribute', () => {
    const fields = makeFields();
    const { onChange } = renderPanel({
      initialFields: fields,
      uid: fields[1].uid,
    });

    fireEvent.change(getTitleInput(), { target: { value: 'New title' } });

    expect(onChange).toHaveBeenLastCalledWith(fields[1].uid, {
      title_multiloc: expect.objectContaining({ en: 'New title' }),
    });
    expect(getTitleInput()).toHaveValue('New title');
  });

  it('reports a page rule as a change to the field', () => {
    const fields = makeFields();
    const { onChange } = renderPanel({
      initialFields: fields,
      uid: fields[0].uid,
      tab: 'logic',
    });

    const addRule = document.querySelector('[data-cy="e2e-add-rule-button"]');
    if (!addRule) throw new Error('The add rule button is missing');
    fireEvent.click(addRule);
    fireEvent.change(screen.getByRole('combobox'), {
      target: { value: 'page-3' },
    });

    expect(onChange).toHaveBeenLastCalledWith(fields[0].uid, {
      logic: { next_page_id: 'page-3' },
    });
  });

  it('shows a validation error once the input is left', () => {
    const fields = makeFields();
    renderPanel({ initialFields: fields, uid: fields[1].uid });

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
      uid: fields[1].uid,
    });

    expect(screen.queryByText(titleError)).not.toBeInTheDocument();
    rerender({ showAllErrors: true });

    expect(screen.getByText(titleError)).toBeInTheDocument();
  });

  it('shows the errors the server returned', () => {
    const fields = makeFields();
    renderPanel({
      initialFields: fields,
      uid: fields[1].uid,
      serverErrors: { title_multiloc: { error: 'blank' } },
    });

    expect(getTitleInput()).toHaveAttribute('aria-invalid', 'true');
    expect(
      document.getElementById('e2e-title-multiloc-error')
    ).toBeInTheDocument();
  });
});
