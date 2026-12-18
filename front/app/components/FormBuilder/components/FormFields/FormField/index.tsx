import React, { memo, useRef, useState } from 'react';

import {
  Box,
  Title,
  Text,
  colors,
  Button,
  Badge,
  Tooltip,
} from '@citizenlab/cl2-component-library';
import { rgba } from 'polished';
import styled from 'styled-components';

import {
  ICustomFieldInputType,
  IFlatCustomField,
} from 'api/custom_fields/types';
import useDuplicateMapConfig from 'api/map_config/useDuplicateMapConfig';
import useFormSubmissionsCount from 'api/submission_count/useSubmissionCount';

import inputFormMessages from 'containers/Admin/projects/project/inputForm/messages';

import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';
import Modal from 'components/UI/Modal';
import MoreActionsMenu from 'components/UI/MoreActionsMenu';

import { MessageDescriptor, useIntl } from 'utils/cl-intl';
import { useParams } from 'utils/router';

import { FlexibleRow } from '../../FlexibleRow';
import LogicDeletionModal from '../../LogicDeletionModal';
import logicDeletionMessages from '../../LogicDeletionModal/messages';
import builderMessages from '../../messages';
import ShowLogicButton from '../../ShowLogicButton';
import { FieldActions } from '../types';
import { getFieldBackgroundColor } from '../utils';

import LocationDeletionModal from './components/LocationDeletionModal';
import FieldTitle from './FieldTitle';
import IconsAndBadges from './IconsAndBadges';
import Logic from './Logic';
import messages from './messages';
import { buildFieldCopy } from './utils';

const FormFieldsContainer = styled(Box)`
  &:hover {
    cursor: pointer;
    background: ${rgba(colors.tealLight, 0.2)};
  }
`;

const BadgeButton = styled.button`
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;
`;

const MAPPING_INPUT_TYPES: ICustomFieldInputType[] = [
  'point',
  'line',
  'polygon',
  'multipoint',
];

// What a row needs to show its logic: rules name the pages they go to.
export type LogicContext = {
  formCustomFields: IFlatCustomField[];
  fieldNumbers: Record<string, number>;
};

// Rows are memoized: typing in the settings panel changes one field, and
// only that row should re-render, not every row on the canvas. That only works
// while each prop keeps its identity until its value changes. So pass plain
// values, objects from useMemo or module constants, and callbacks that are
// stable, never an object, array or function created during render.
type Props = {
  field: IFlatCustomField;
  isSelected: boolean;
  hasErrors: boolean;
  // The page's or question's own logic has an error.
  hasLogicError: boolean;
  fieldNumber?: number;
  conflictMessage?: MessageDescriptor;
  // With advanced logic: an earlier rule of the page wins for some answers of
  // a later one.
  hasOverlappingRules: boolean;
  // With advanced logic: the row has logic, shown in the logic modal.
  opensLogic: boolean;
  // Only given when the row shows logic.
  logicContext?: LogicContext;
  // A page that can't be deleted: the only page besides the end page, or the
  // first page while it has questions, which would have no page before them.
  isLockedPage: boolean;
  // Some rule or page default goes to this page.
  hasLinkedLogic: boolean;
  // The page has jumps, which move with its questions to the previous page
  // when it's deleted.
  pageHasJumps: boolean;
  // Rules use the question, so deleting it deletes them.
  usedInLogic: boolean;
  builderConfig: ResolvedFormBuilderConfig;
  actions: FieldActions;
};

export const FormField = memo(
  ({
    field,
    isSelected,
    hasErrors,
    hasLogicError,
    fieldNumber,
    conflictMessage,
    hasOverlappingRules,
    opensLogic,
    logicContext,
    isLockedPage,
    hasLinkedLogic,
    pageHasJumps,
    usedInLogic,
    builderConfig,
    actions,
  }: Props) => {
    const moreActionsButtonRef = useRef<HTMLButtonElement>(null);
    const { formatMessage } = useIntl();
    const [confirmingDelete, setConfirmingDelete] = useState<
      'logic' | 'location' | 'answers' | null
    >(null);
    const closeDeleteConfirmation = () => setConfirmingDelete(null);
    const { formEndPageLogicOption, displayBuiltInFields } = builderConfig;
    const { mutateAsync: duplicateMapConfig } = useDuplicateMapConfig();
    const { phaseId } = useParams({ strict: false });
    const { data: submissionCount } = useFormSubmissionsCount({ phaseId });
    const formHasSubmissions =
      (submissionCount?.data.attributes.totalSubmissions ?? 0) > 0;

    const isFieldGrouping = field.input_type === 'page';
    const shouldShowDelete =
      !isLockedPage &&
      // TODO: Fix this the next time the file is edited.
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      !field?.constraints?.locks?.deletion;

    const copyField = async () => {
      const copy = buildFieldCopy(field, formatMessage(messages.copyNoun));
      if (
        MAPPING_INPUT_TYPES.includes(field.input_type) &&
        // TODO: Fix this the next time the file is edited.
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        field.map_config?.data?.id
      ) {
        const mapConfig = await duplicateMapConfig(field.map_config.data.id);
        copy.mapConfig = mapConfig;
        copy.map_config_id = mapConfig.data.id;
      }
      actions.onInsertAfter(field.id, copy);
    };

    const editField = (tab: 'content' | 'logic') => {
      actions.onEdit(field.id, tab);
    };

    // What deleting does to the logic, one sentence each.
    const logicExplanations = [
      ...(usedInLogic ? [logicDeletionMessages.questionUsedInLogic] : []),
      ...(hasLinkedLogic ? [logicDeletionMessages.rulesGoToPage] : []),
      ...(pageHasJumps ? [logicDeletionMessages.rulesMoveToPreviousPage] : []),
      ...(isFieldGrouping && field.logic.next
        ? [logicDeletionMessages.pageNextDeleted]
        : []),
      ...(isFieldGrouping && field.logic.display
        ? [logicDeletionMessages.pageDisplayDeleted]
        : []),
    ];

    const deleteField = () => {
      if (logicExplanations.length > 0) {
        setConfirmingDelete('logic');
        return;
      }
      deleteAfterLogicCheck();
    };

    const deleteAfterLogicCheck = () => {
      // A Location question gets a warning that adding inputs from the map
      // won't be possible anymore.
      if (field.code === 'location_description') {
        setConfirmingDelete('location');
        return;
      }
      if (!field.code && field.input_type !== 'page' && formHasSubmissions) {
        setConfirmingDelete('answers');
        return;
      }
      if (field.input_type === 'page') {
        actions.onDeletePageAndLogic(field.id);
      } else {
        actions.onDelete(field.id);
      }
    };

    const actionItems = [
      ...(field.input_type !== 'page' && !field.code // Do not copy built-in fields
        ? [
            {
              handler: async (event: React.MouseEvent) => {
                event.stopPropagation();
                await copyField();
              },
              label: formatMessage(messages.copyVerb),
              icon: 'copy' as const,
            },
          ]
        : []),
      ...(shouldShowDelete
        ? [
            {
              handler: (event: React.MouseEvent) => {
                event.stopPropagation();
                deleteField();
              },
              label: formatMessage(messages.delete),
              icon: 'delete' as const,
            },
          ]
        : []),
    ];

    return (
      <>
        <FormFieldsContainer
          role={'button'}
          background={getFieldBackgroundColor(isSelected, field, hasErrors)}
          onClick={() => {
            editField('content');
          }}
          data-cy="e2e-field-row"
        >
          <FlexibleRow rowHeight={isFieldGrouping ? '50px' : '70px'}>
            <Box
              display="flex"
              justifyContent="space-between"
              className="expand"
              width="100%"
              h="100%"
              alignItems="center"
              flexWrap="wrap"
              ml={isFieldGrouping ? '8px' : '32px'}
            >
              <Box display="flex" alignItems="center" height="100%" flex="2">
                <Box display="block">
                  <FieldTitle
                    // The "Invalid logic" badge marks a logic error instead.
                    hasErrors={hasErrors && !hasLogicError}
                    field={field}
                    fieldNumber={fieldNumber}
                    action={
                      (opensLogic || hasLogicError) && (
                        <Box display="flex" alignItems="center" gap="8px">
                          {opensLogic && (
                            <ShowLogicButton
                              hasLogic
                              onClick={() => actions.onOpenLogic(field.id)}
                            />
                          )}
                          {hasLogicError && (
                            <Badge
                              style={{ padding: '2px 6px' }}
                              className="inverse"
                              color={colors.error}
                            >
                              {formatMessage(
                                builderMessages.invalidLogicBadgeMessage
                              )}
                            </Badge>
                          )}
                        </Box>
                      )
                    }
                  />
                </Box>
              </Box>
              <Box
                flex="1"
                display="flex"
                justifyContent="flex-end"
                alignItems="center"
              >
                {conflictMessage && (
                  <Tooltip
                    content={formatMessage(conflictMessage)}
                    theme="dark"
                  >
                    <Box>
                      <Badge color={colors.orange500} className="inverse">
                        {formatMessage(messages.conflictingLogic)}
                      </Badge>
                    </Box>
                  </Tooltip>
                )}
                {hasOverlappingRules && (
                  <Tooltip
                    content={formatMessage(messages.overlappingRulesTooltip)}
                    theme="dark"
                  >
                    <BadgeButton
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        actions.onOpenLogic(field.id);
                      }}
                      data-cy="e2e-overlapping-rules"
                    >
                      <Badge color={colors.orange500} className="inverse">
                        {formatMessage(messages.overlappingRules)}
                      </Badge>
                    </BadgeButton>
                  </Tooltip>
                )}
                <IconsAndBadges
                  field={field}
                  displayBuiltInFields={displayBuiltInFields}
                />
              </Box>
            </Box>
            {field.key !== 'form_end' && (
              <Box
                mr="32px"
                ml="12px"
                display="flex"
                alignItems="center"
                justifyContent="center"
                h="100%"
              >
                <MoreActionsMenu
                  showLabel={false}
                  color={colors.textSecondary}
                  actions={actionItems}
                  onClick={(event) => event.stopPropagation()}
                  data-cy="e2e-more-field-actions"
                  ref={moreActionsButtonRef}
                />
              </Box>
            )}
          </FlexibleRow>
          {logicContext && (
            <Logic
              field={field}
              formCustomFields={logicContext.formCustomFields}
              fieldNumbers={logicContext.fieldNumbers}
              formEndPageLogicOption={formEndPageLogicOption}
              handleOpenSettings={editField}
            />
          )}
        </FormFieldsContainer>
        <LocationDeletionModal
          opened={confirmingDelete === 'location'}
          close={closeDeleteConfirmation}
          onDelete={() => actions.onDelete(field.id)}
          returnFocusRef={moreActionsButtonRef}
        />
        <LogicDeletionModal
          opened={confirmingDelete === 'logic'}
          close={closeDeleteConfirmation}
          onDelete={deleteAfterLogicCheck}
          explanations={logicExplanations}
          returnFocusRef={moreActionsButtonRef}
        />
        <Modal
          opened={confirmingDelete === 'answers'}
          close={closeDeleteConfirmation}
          returnFocusRef={moreActionsButtonRef}
          ariaLabelledBy="delete-answered-field-modal-title"
        >
          <Box display="flex" flexDirection="column" width="100%" p="20px">
            <Box mb="40px">
              <Title
                id="delete-answered-field-modal-title"
                variant="h3"
                color="primary"
              >
                {formatMessage(inputFormMessages.existingSubmissionsWarning)}
              </Title>
              <Text color="primary" fontSize="l">
                {formatMessage(messages.deleteResultsInfo)}
              </Text>
            </Box>
            <Box
              display="flex"
              flexDirection="row"
              width="100%"
              alignItems="center"
            >
              <Button
                icon="delete"
                data-cy="e2e-confirm-delete-answered-field"
                buttonStyle="delete"
                width="auto"
                mr="20px"
                onClick={() => {
                  closeDeleteConfirmation();
                  actions.onDelete(field.id);
                }}
              >
                {formatMessage(messages.delete)}
              </Button>
              <Button
                buttonStyle="secondary-outlined"
                width="auto"
                onClick={closeDeleteConfirmation}
              >
                {formatMessage(messages.cancelDeleteButtonText)}
              </Button>
            </Box>
          </Box>
        </Modal>
      </>
    );
  }
);
