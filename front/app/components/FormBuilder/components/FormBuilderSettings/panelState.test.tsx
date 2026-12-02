import React from 'react';

import { ICustomFieldSettingsTab } from 'api/custom_fields/types';

import { BuilderFieldsProvider } from 'components/FormBuilder/edit/BuilderFieldsContext';
import {
  BuilderField,
  toBuilderFields,
} from 'components/FormBuilder/edit/state';
import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';

import { makeCustomField } from 'utils/testUtils/customFields';
import { fireEvent, render, screen, waitFor } from 'utils/testUtils/rtl';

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

const renderPanel = ({
  fields,
  field,
  tab = 'content',
  saveAttempts = 0,
  onChange = jest.fn(),
}: {
  fields: BuilderField[];
  field: BuilderField;
  tab?: ICustomFieldSettingsTab;
  saveAttempts?: number;
  onChange?: jest.Mock;
}) => {
  const ui = (attempts: number) => (
    <BuilderFieldsProvider value={fields}>
      <FormBuilderSettings
        field={field}
        onChange={onChange}
        getFields={() => fields}
        currentTab={tab}
        setCurrentTab={() => undefined}
        saveAttempts={attempts}
        closeSettings={() => undefined}
        builderConfig={builderConfig}
      />
    </BuilderFieldsProvider>
  );
  const { rerender } = render(ui(saveAttempts));
  return { onChange, rerender: (attempts: number) => rerender(ui(attempts)) };
};

describe('FormBuilderSettings state', () => {
  // A reported change makes the form dirty, which triggers an autosave.
  it.each([1, 2])(
    'does not report a change when it opens (field %i)',
    async (index) => {
      const fields = makeFields();
      const { onChange } = renderPanel({ fields, field: fields[index] });

      await screen.findAllByRole('textbox');
      expect(onChange).not.toHaveBeenCalled();
    }
  );

  it('reports a page rule as a change to the field', async () => {
    const fields = makeFields();
    const { onChange } = renderPanel({
      fields,
      field: fields[0],
      tab: 'logic',
    });

    const addRule = document.querySelector('[data-cy="e2e-add-rule-button"]');
    if (!addRule) throw new Error('The add rule button is missing');
    fireEvent.click(addRule);
    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'page-3' } });

    await waitFor(() =>
      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({
          uid: fields[0].uid,
          logic: { next_page_id: 'page-3' },
        })
      )
    );
  });

  it('shows its validation errors after a failed save', async () => {
    const fields = makeFields();
    const field = { ...fields[1], title_multiloc: { en: '' } };
    fields[1] = field;
    const { rerender } = renderPanel({ fields, field });

    expect(
      screen.queryByText(/provide a question title/i)
    ).not.toBeInTheDocument();
    rerender(1);

    expect(
      await screen.findByText(/provide a question title/i)
    ).toBeInTheDocument();
  });
});
