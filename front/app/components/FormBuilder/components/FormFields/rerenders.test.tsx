import React from 'react';

import { IFlatCustomField } from 'api/custom_fields/types';

import { replaceField } from 'components/FormBuilder/edit/state';
import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';

import { makeCustomField } from 'utils/testUtils/customFields';
import { render } from 'utils/testUtils/rtl';

import { DragAndDrop, Drop } from '../DragAndDrop';

import { pageDNDType } from './constants';
import { FieldActions } from './types';

import FormFields from '.';

// FieldTitle renders once per row render, so it tells which rows rendered.
const renderedRows: string[] = [];
jest.mock('./FormField/FieldTitle', () => ({
  __esModule: true,
  default: ({ field }: { field: { id: string } }) => {
    renderedRows.push(field.id);
    return null;
  },
}));

jest.mock('api/submission_count/useSubmissionCount', () =>
  jest.fn(() => ({
    data: { data: { attributes: { totalSubmissions: 0 } } },
  }))
);

jest.mock('utils/router', () => ({
  ...jest.requireActual('utils/router'),
  useParams: () => ({ projectId: 'projectId', phaseId: 'phaseId' }),
}));

const message = { id: 'test', defaultMessage: 'Test' };

// Stable, as FormEdit's are: created once, not on every render.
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

const actions: FieldActions = {
  onEdit: jest.fn(),
  onDelete: jest.fn(),
  onDeletePageAndLogic: jest.fn(),
  onInsertAfter: jest.fn(),
  onOpenLogic: jest.fn(),
};

const makeFields = () => [
  makeCustomField({ id: 'page-1', input_type: 'page' }),
  makeCustomField({ id: 'q1', input_type: 'text' }),
  makeCustomField({ id: 'q2', input_type: 'text' }),
  makeCustomField({ id: 'q3', input_type: 'text' }),
  makeCustomField({ id: 'page-end', key: 'form_end', input_type: 'page' }),
];

const canvas = (fields: IFlatCustomField[], selectedId?: string) => (
  <DragAndDrop onDragEnd={() => undefined}>
    <Drop id="droppable" type={pageDNDType}>
      <FormFields
        fields={fields}
        selectedId={selectedId}
        idsWithErrors={new Set()}
        idsWithLogicErrors={new Set()}
        builderConfig={builderConfig}
        actions={actions}
      />
    </Drop>
  </DragAndDrop>
);

// These fail when a prop of FormField stops keeping its identity, e.g. an
// inline object or callback: every row then re-renders on every change.
describe('FormFields re-renders', () => {
  beforeEach(() => {
    renderedRows.length = 0;
  });

  it('re-renders only the edited question and the rows that show logic', () => {
    const fields = makeFields();
    const { rerender } = render(canvas(fields));
    expect(renderedRows).toContain('q1');

    renderedRows.length = 0;
    rerender(
      canvas(
        replaceField(fields, fields[2].id, (field) => ({
          ...field,
          title_multiloc: { en: 'Edited' },
        }))
      )
    );

    // Every page shows logic, which depends on every field's title.
    expect([...new Set(renderedRows)].sort()).toEqual([
      'page-1',
      'page-end',
      'q2',
    ]);
  });

  it('re-renders only the rows whose selection changed', () => {
    const fields = makeFields();
    const { rerender } = render(canvas(fields, fields[1].id));

    renderedRows.length = 0;
    rerender(canvas(fields, fields[3].id));

    expect([...new Set(renderedRows)].sort()).toEqual(['q1', 'q3']);
  });
});
