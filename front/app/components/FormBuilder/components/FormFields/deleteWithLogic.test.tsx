import React from 'react';

import { IFlatCustomField } from 'api/custom_fields/types';

import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';

import { Jump } from 'utils/formLogic/types';
import { makeCustomField } from 'utils/testUtils/customFields';
import { render, screen, userEvent, within } from 'utils/testUtils/rtl';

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

const jump = (field: string, goto: string): Jump => ({
  when: { all: [{ field, op: 'present' }] },
  goto,
});

// Rows: p1, q1, p2, q2, p3, end.
const form = ({
  p1 = [],
  p2 = [],
  p2Logic = {},
}: {
  p1?: Jump[];
  p2?: Jump[];
  p2Logic?: IFlatCustomField['logic'];
}) => [
  makeCustomField({ id: 'p1', input_type: 'page', logic: { jumps: p1 } }),
  choice('q1'),
  makeCustomField({
    id: 'p2',
    input_type: 'page',
    logic: { jumps: p2, ...p2Logic },
  }),
  choice('q2'),
  makeCustomField({ id: 'p3', input_type: 'page' }),
  makeCustomField({ id: 'end', key: 'form_end', input_type: 'page' }),
];

const deleteItem = (index: number) =>
  within(byDataCy('e2e-field-row')[index]).queryByTestId('moreOptionsButton');

const renderCanvas = (fields: IFlatCustomField[]) =>
  render(
    <DragAndDrop onDragEnd={() => undefined}>
      <Drop id="droppable" type={pageDNDType}>
        <FormFields
          fields={fields}
          idsWithErrors={new Set()}
          idsWithLogicErrors={new Set()}
          builderConfig={builderConfig}
          actions={actions}
        />
      </Drop>
    </DragAndDrop>
  );

const byDataCy = (dataCy: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(`[data-cy="${dataCy}"]`));

const deleteRow = async (index: number) => {
  const row = byDataCy('e2e-field-row')[index];
  await userEvent.click(within(row).getByTestId('moreOptionsButton'));
  await userEvent.click(screen.getByRole('menuitem', { name: 'Delete' }));
};

const confirm = () =>
  userEvent.click(byDataCy('e2e-confirm-delete-with-logic')[0]);

const QUESTION_IN_LOGIC =
  'This question is used in logic. Deleting it also deletes all rules that use it.';
const RULES_GO_HERE =
  'Some rules go to this page. Deleting it also deletes those rules.';
const RULES_MOVE_UP =
  'This page has logic. Its questions and all their rules will move to the previous page.';
const PAGE_NEXT =
  "This page has a 'next page' rule. Deleting the page also deletes that rule.";
const PAGE_DISPLAY =
  'This page is shown or hidden by logic. Deleting the page also deletes that rule. Its questions will then show whenever the previous page shows.';

describe('Deleting a field that logic uses', () => {
  beforeEach(() => jest.clearAllMocks());

  it('asks before deleting a question that a rule uses, then deletes it', async () => {
    renderCanvas(form({ p1: [jump('q1', 'p3')] }));

    await deleteRow(1);
    expect(screen.getByText(QUESTION_IN_LOGIC)).toBeInTheDocument();
    expect(actions.onDelete).not.toHaveBeenCalled();

    await confirm();
    expect(actions.onDelete).toHaveBeenCalledWith('q1');
  });

  it('asks before deleting a question with a show/hide rule of its own', async () => {
    const fields = form({});
    fields[3] = {
      ...fields[3],
      logic: { display: { all: [{ field: 'q1', op: 'present' }] } },
    };
    renderCanvas(fields);

    await deleteRow(3);
    expect(screen.getByText(QUESTION_IN_LOGIC)).toBeInTheDocument();
  });

  it('deletes a question that no rule uses right away', async () => {
    renderCanvas(form({ p1: [jump('q1', 'p3')] }));

    await deleteRow(3);
    expect(screen.queryByText(QUESTION_IN_LOGIC)).not.toBeInTheDocument();
    expect(actions.onDelete).toHaveBeenCalledWith('q2');
  });

  it('warns that rules going to a page are deleted with it', async () => {
    renderCanvas(form({ p1: [jump('q1', 'p3')] }));

    await deleteRow(4);
    expect(screen.getByText(RULES_GO_HERE)).toBeInTheDocument();
    expect(screen.queryByText(RULES_MOVE_UP)).not.toBeInTheDocument();

    await confirm();
    expect(actions.onDeletePageAndLogic).toHaveBeenCalledWith('p3');
  });

  it('warns that the rules of a page move to the previous page', async () => {
    renderCanvas(form({ p2: [jump('q2', 'end')] }));

    await deleteRow(2);
    expect(screen.getByText(RULES_MOVE_UP)).toBeInTheDocument();
    expect(screen.queryByText(RULES_GO_HERE)).not.toBeInTheDocument();
  });

  it("warns that a page's 'next page' rule is deleted with it", async () => {
    renderCanvas(form({ p2Logic: { next: 'end' } }));

    await deleteRow(2);
    expect(screen.getByText(PAGE_NEXT)).toBeInTheDocument();
    expect(actions.onDeletePageAndLogic).not.toHaveBeenCalled();

    await confirm();
    expect(actions.onDeletePageAndLogic).toHaveBeenCalledWith('p2');
  });

  it("warns that a page's show/hide rule is deleted with it", async () => {
    renderCanvas(
      form({ p2Logic: { display: { all: [{ field: 'q1', op: 'present' }] } } })
    );

    await deleteRow(2);
    expect(screen.getByText(PAGE_DISPLAY)).toBeInTheDocument();
  });

  it('explains everything that happens to the logic of a page, one sentence each', async () => {
    renderCanvas(
      form({
        p1: [jump('q1', 'p2')],
        p2: [jump('q2', 'end')],
        p2Logic: {
          next: 'end',
          display: { all: [{ field: 'q1', op: 'present' }] },
        },
      })
    );

    await deleteRow(2);
    [RULES_GO_HERE, RULES_MOVE_UP, PAGE_NEXT, PAGE_DISPLAY].forEach((text) =>
      expect(screen.getByText(text)).toBeInTheDocument()
    );
  });

  it('deletes a page without logic right away', async () => {
    renderCanvas(form({}));

    await deleteRow(4);
    expect(actions.onDeletePageAndLogic).toHaveBeenCalledWith('p3');
  });

  it('does not offer to delete the first page while it has questions', () => {
    renderCanvas(form({}));

    expect(deleteItem(0)).not.toBeInTheDocument();
    expect(deleteItem(2)).toBeInTheDocument();
  });

  it('deletes an empty first page', async () => {
    renderCanvas(form({}).filter((field) => field.id !== 'q1'));

    await deleteRow(0);
    expect(actions.onDeletePageAndLogic).toHaveBeenCalledWith('p1');
  });
});
