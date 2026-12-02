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
  ICreateMatrixStatementsType,
  ICustomFieldInputType,
  IFlatCreateCustomField,
  IFlatCustomField,
  IOptionsType,
} from 'api/custom_fields/types';
import useDuplicateMapConfig from 'api/map_config/useDuplicateMapConfig';
import useFormSubmissionsCount from 'api/submission_count/useSubmissionCount';

import inputFormMessages from 'containers/Admin/projects/project/inputForm/messages';

import {
  BuilderField,
  newLocalFieldId,
} from 'components/FormBuilder/edit/state';
import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';
import Modal from 'components/UI/Modal';
import MoreActionsMenu from 'components/UI/MoreActionsMenu';

import { MessageDescriptor, useIntl } from 'utils/cl-intl';
import { generateTempId } from 'utils/helperUtils';
import { useParams } from 'utils/router';

import { FlexibleRow } from '../../FlexibleRow';
import { FieldActions } from '../types';
import { getFieldBackgroundColor } from '../utils';

import LocationDeletionModal from './components/LocationDeletionModal';
import FieldTitle from './FieldTitle';
import IconsAndBadges from './IconsAndBadges';
import Logic from './Logic';
import messages from './messages';

const FormFieldsContainer = styled(Box)`
  &:hover {
    cursor: pointer;
    background: ${rgba(colors.tealLight, 0.2)};
  }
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
  field: BuilderField;
  isSelected: boolean;
  hasErrors: boolean;
  fieldNumber?: number;
  conflictMessage?: MessageDescriptor;
  // Only given when the row shows logic.
  logicContext?: LogicContext;
  // The only page besides the end page, which can't be deleted.
  isOnlyPage: boolean;
  // Some rule or page default goes to this page.
  hasLinkedLogic: boolean;
  builderConfig: ResolvedFormBuilderConfig;
  actions: FieldActions;
};

const addCopyIndicatorToTitle = (
  titleMultiloc: IFlatCustomField['title_multiloc'],
  copyNoun: string
) => {
  const copiedTitleMultiloc = {};
  Object.keys(titleMultiloc).forEach((lang) => {
    const originalTitle = titleMultiloc[lang];
    copiedTitleMultiloc[lang] =
      originalTitle !== '' ? `${originalTitle} (${copyNoun})` : '';
  });
  return copiedTitleMultiloc;
};

export const FormField = memo(
  ({
    field,
    isSelected,
    hasErrors,
    fieldNumber,
    conflictMessage,
    logicContext,
    isOnlyPage,
    hasLinkedLogic,
    builderConfig,
    actions,
  }: Props) => {
    const moreActionsButtonRef = useRef<HTMLButtonElement>(null);
    const { formatMessage } = useIntl();
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [showDeleteAnswersModal, setShowDeleteAnswersModal] = useState(false);
    const [showLocationDeleteModal, setShowLocationDeleteModal] =
      useState(false);
    const { formEndPageLogicOption, displayBuiltInFields } = builderConfig;
    const { mutateAsync: duplicateMapConfig } = useDuplicateMapConfig();
    const { phaseId } = useParams({ strict: false });
    const { data: submissionCount } = useFormSubmissionsCount({ phaseId });
    const formHasSubmissions =
      (submissionCount?.data.attributes.totalSubmissions ?? 0) > 0;

    const isFieldGrouping = field.input_type === 'page';
    const shouldShowDelete =
      !isOnlyPage &&
      // TODO: Fix this the next time the file is edited.
      // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
      !field?.constraints?.locks?.deletion;

    const duplicateField = async (
      originalField: BuilderField
    ): Promise<IFlatCreateCustomField> => {
      const {
        uid: _uid,
        id: _id,
        temp_id: _temp_id,
        logic: _logic,
        isLocalOnly: _isLocalOnly,
        title_multiloc,
        key: _key,
        code: _code,
        options,
        matrix_statements,
        ...rest
      } = originalField;

      const duplicatedOptions: IOptionsType[] = (options ?? []).map(
        ({ id: _optionId, temp_id: _optionalTempId, ...rest }) => ({
          temp_id: generateTempId(),
          ...rest,
        })
      );

      const duplicatedStatements: ICreateMatrixStatementsType[] = (
        matrix_statements ?? []
      ).map(({ id: _statementId, ...rest }) => ({
        temp_id: generateTempId(),
        ...rest,
      }));

      const duplicatedField: IFlatCreateCustomField = {
        ...rest,
        id: newLocalFieldId(),
        temp_id: generateTempId(),
        logic: originalField.input_type !== 'page' ? { rules: [] } : {},
        ...(duplicatedOptions.length > 0 ? { options: duplicatedOptions } : {}),
        ...(duplicatedStatements.length > 0
          ? { matrix_statements: duplicatedStatements }
          : {}),
        isLocalOnly: true,
        title_multiloc: addCopyIndicatorToTitle(
          title_multiloc,
          formatMessage(messages.copyNoun)
        ),
      };

      // Duplicate the map config if this is a mapping question
      if (
        MAPPING_INPUT_TYPES.includes(originalField.input_type) &&
        // TODO: Fix this the next time the file is edited.
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
        originalField.map_config?.data?.id
      ) {
        const newMapConfig = await duplicateMapConfig(
          originalField.map_config.data.id
        );

        duplicatedField.mapConfig = newMapConfig;
        duplicatedField.map_config_id = newMapConfig.data.id;
      }

      return duplicatedField;
    };

    const editField = (tab: 'content' | 'logic') => {
      actions.onEdit(field.uid, tab);
    };

    const deleteField = () => {
      if (hasLinkedLogic) {
        setShowDeleteModal(true);
        return;
      }
      // A Location question gets a warning that adding inputs from the map
      // won't be possible anymore.
      if (field.code === 'location_description') {
        setShowLocationDeleteModal(true);
        return;
      }
      if (!field.code && field.input_type !== 'page' && formHasSubmissions) {
        setShowDeleteAnswersModal(true);
        return;
      }
      actions.onDelete(field.uid);
    };

    const confirmDeleteAnswersAndField = () => {
      setShowDeleteAnswersModal(false);
      actions.onDelete(field.uid);
    };

    const actionItems = [
      ...(field.input_type !== 'page' && !field.code // Do not copy built-in fields
        ? [
            {
              handler: async (event: React.MouseEvent) => {
                event.stopPropagation();
                const duplicatedField = await duplicateField(field);
                actions.onInsertAfter(field.uid, duplicatedField);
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
                    hasErrors={hasErrors}
                    field={field}
                    fieldNumber={fieldNumber}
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
          opened={showLocationDeleteModal}
          setModalOpen={setShowLocationDeleteModal}
          onDelete={() => actions.onDelete(field.uid)}
          returnFocusRef={moreActionsButtonRef}
        />
        <Modal
          opened={showDeleteModal}
          close={() => setShowDeleteModal(false)}
          returnFocusRef={moreActionsButtonRef}
          ariaLabelledBy="delete-field-modal-title"
        >
          <Box display="flex" flexDirection="column" width="100%" p="20px">
            <Box mb="40px">
              <Title id="delete-field-modal-title" variant="h3" color="primary">
                {formatMessage(
                  messages.deleteFieldWithLogicConfirmationQuestion
                )}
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
                data-cy="e2e-confirm-delete-page-and-logic"
                buttonStyle="delete"
                width="auto"
                mr="20px"
                onClick={() => {
                  setShowDeleteModal(false);
                  actions.onDeletePageAndLogic(field.uid);
                }}
              >
                {formatMessage(messages.confirmDeleteFieldWithLogicButtonText)}
              </Button>
              <Button
                buttonStyle="secondary-outlined"
                width="auto"
                onClick={() => setShowDeleteModal(false)}
              >
                {formatMessage(messages.cancelDeleteButtonText)}
              </Button>
            </Box>
          </Box>
        </Modal>
        <Modal
          opened={showDeleteAnswersModal}
          close={() => setShowDeleteAnswersModal(false)}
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
                onClick={confirmDeleteAnswersAndField}
              >
                {formatMessage(messages.delete)}
              </Button>
              <Button
                buttonStyle="secondary-outlined"
                width="auto"
                onClick={() => setShowDeleteAnswersModal(false)}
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
