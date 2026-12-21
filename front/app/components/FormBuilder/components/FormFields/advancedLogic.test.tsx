import React from 'react';

import { IFlatCustomField } from 'api/custom_fields/types';

import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';

import { Jump } from 'utils/formLogic/types';
import { makeCustomField } from 'utils/testUtils/customFields';
import { render, screen, userEvent } from 'utils/testUtils/rtl';

import { DragAndDrop, Drop } from '../DragAndDrop';

import { pageDNDType } from './constants';
import { FieldActions } from './types';

import FormFields from '.';

jest.mock('hooks/useFeatureFlag', () => jest.fn(() => true));

jest.mock('./FormField/FieldTitle', () => ({
  __esModule: true,
  default: ({ action }: { action?: React.ReactNode }) => <>{action}</>,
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

const choice = (id: string) =>
  makeCustomField({
    id,
    input_type: 'select',
    title_multiloc: { en: id },
    options: [
      { id: `${id}-a`, title_multiloc: { en: 'A' } },
      { id: `${id}-b`, title_multiloc: { en: 'B' } },
    ],
  });

const form = (jumps: Jump[]) => [
  makeCustomField({ id: 'p1', input_type: 'page', logic: { jumps } }),
  choice('q1'),
  choice('q2'),
  makeCustomField({ id: 'p2', input_type: 'page' }),
  makeCustomField({ id: 'p3', input_type: 'page' }),
  makeCustomField({ id: 'end', key: 'form_end', input_type: 'page' }),
];

const renderCanvas = (
  fields: IFlatCustomField[],
  idsWithLogicErrors: ReadonlySet<string> = new Set()
) =>
  render(
    <DragAndDrop onDragEnd={() => undefined}>
      <Drop id="droppable" type={pageDNDType}>
        <FormFields
          fields={fields}
          idsWithErrors={idsWithLogicErrors}
          idsWithLogicErrors={idsWithLogicErrors}
          builderConfig={builderConfig}
          actions={actions}
        />
      </Drop>
    </DragAndDrop>
  );

describe('FormFields with advanced survey logic', () => {
  it('links the page and the questions with logic to the logic modal', async () => {
    renderCanvas(
      form([
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p3',
        },
      ])
    );

    // The page with the rule and the question it uses; not q2 or p2.
    const buttons = screen
      .getAllByText('Show logic')
      .map((text) => text.closest('button'));
    expect(buttons).toHaveLength(2);

    const questionButton = buttons[1];
    if (!questionButton) throw new Error('No button');
    await userEvent.click(questionButton);
    expect(actions.onOpenLogic).toHaveBeenCalledWith('q1');
    expect(actions.onEdit).not.toHaveBeenCalled();
  });

  it('marks a page whose rules overlap', async () => {
    renderCanvas(
      form([
        { when: { all: [{ field: 'q1', op: 'present' }] }, goto: 'p2' },
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p3',
        },
      ])
    );

    await userEvent.click(screen.getByText('Rules overlap'));
    expect(actions.onOpenLogic).toHaveBeenCalledWith('p1');
  });

  it('marks the page and question with invalid logic next to their logic button', () => {
    renderCanvas(
      form([
        {
          when: { all: [{ field: 'q1', op: 'one_of', value: ['q1-a'] }] },
          goto: 'p1',
        },
      ]),
      new Set(['p1', 'q1'])
    );

    const badges = screen.getAllByText('Invalid logic');
    expect(badges).toHaveLength(2);
    badges.forEach((badge) =>
      expect(badge.closest('[data-cy="e2e-field-row"]')?.textContent).toContain(
        'Show logic'
      )
    );
  });
});
