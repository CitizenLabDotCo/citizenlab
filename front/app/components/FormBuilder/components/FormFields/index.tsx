import React, { useMemo } from 'react';

import { Box, colors } from '@citizenlab/cl2-component-library';

import { IFlatCustomField } from 'api/custom_fields/types';

import useFeatureFlag from 'hooks/useFeatureFlag';

import { hasJumpConflict, hasLogic } from 'components/FormBuilder/edit/jumps';
import {
  hasLogicTargeting,
  hasPageJumps,
  questionIdsInLogic,
  questionRules,
} from 'components/FormBuilder/edit/logic';
import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';

import { isEmptyFirstPage } from '../../edit/state';
import { detectConflictsByPage, getNestedGroupData } from '../../edit/utils';
import { Drag, Drop } from '../DragAndDrop';
import { getFieldNumbers } from '../utils';

import { fieldAreaDNDType } from './constants';
import { FormField, LogicContext } from './FormField';
import { getConflictMessageKey } from './FormField/utils';
import { FieldActions } from './types';

interface FormFieldsProps {
  fields: IFlatCustomField[];
  selectedId?: string;
  // Fields to show as having errors.
  idsWithErrors: ReadonlySet<string>;
  // Pages and questions whose logic has an error, marked next to their logic.
  idsWithLogicErrors: ReadonlySet<string>;
  builderConfig: ResolvedFormBuilderConfig;
  actions: FieldActions;
}

const shouldShowField = (field: IFlatCustomField) => {
  if (field.code) {
    return field.enabled;
  }
  // Deleting the questions of a survey keeps them, switched off, so Undo can
  // restore them. They are not part of the form until then.
  return field.enabled !== false;
};

const FormFields = ({
  fields,
  selectedId,
  idsWithErrors,
  idsWithLogicErrors,
  builderConfig,
  actions,
}: FormFieldsProps) => {
  // With advanced logic, rows link to the logic modal instead of listing
  // their rules.
  const advancedLogic = useFeatureFlag({ name: 'advanced_survey_logic' });
  const nestedGroupData = useMemo(() => getNestedGroupData(fields), [fields]);
  const conflictsByPage = useMemo(
    () => detectConflictsByPage(nestedGroupData),
    [nestedGroupData]
  );
  const fieldNumbers = useMemo(() => getFieldNumbers(fields), [fields]);
  const idsInLogic = useMemo(() => questionIdsInLogic(fields), [fields]);
  // FormField is memoized, so the props below are plain values or keep their
  // identity (see its Props). Only rows that show logic need the other
  // fields, so the others can skip re-rendering when an unrelated field
  // changes.
  const logicContext: LogicContext = useMemo(
    () => ({ formCustomFields: fields, fieldNumbers }),
    [fields, fieldNumbers]
  );
  // The form needs one page besides the end page.
  const realPageCount = fields.filter(
    (field) => field.input_type === 'page' && field.key !== 'form_end'
  ).length;

  const lastPage = fields.length > 0 ? fields[fields.length - 1] : undefined;
  const userFieldsInFormNotice = builderConfig.getUserFieldsNotice;

  const renderField = (field: IFlatCustomField) => {
    const isPage = field.input_type === 'page';
    const showsLogic =
      builderConfig.isLogicEnabled &&
      !advancedLogic &&
      (isPage || questionRules(fields, field.id).length > 0);
    const opensLogic =
      builderConfig.isLogicEnabled && advancedLogic && hasLogic(fields, field);

    return (
      <FormField
        key={field.id}
        field={field}
        isSelected={field.id === selectedId}
        hasErrors={idsWithErrors.has(field.id)}
        hasLogicError={idsWithLogicErrors.has(field.id)}
        fieldNumber={fieldNumbers[field.id]}
        conflictMessage={
          isPage && !advancedLogic
            ? getConflictMessageKey(conflictsByPage[field.id])
            : undefined
        }
        hasOverlappingRules={
          isPage && opensLogic && hasJumpConflict(fields, field)
        }
        opensLogic={opensLogic}
        logicContext={showsLogic ? logicContext : undefined}
        isLockedPage={
          isPage &&
          (realPageCount === 1 ||
            (field.id === fields[0]?.id && !isEmptyFirstPage(fields, field.id)))
        }
        hasLinkedLogic={isPage && hasLogicTargeting(fields, field)}
        pageHasJumps={isPage && hasPageJumps(field)}
        usedInLogic={!isPage && !field.code && idsInLogic.has(field.id)}
        builderConfig={builderConfig}
        actions={actions}
      />
    );
  };

  return (
    <Box
      borderRadius="3px"
      boxShadow="0px 2px 4px rgba(0, 0, 0, 0.2)"
      bgColor="white"
      minHeight="300px"
      display="flex"
      flexDirection="column"
      justifyContent="space-between"
    >
      <Box height="100%" data-cy="e2e-form-fields">
        {nestedGroupData.map((grouping, pageIndex) => {
          // The end page is rendered separately, below.
          if (lastPage?.key === 'form_end' && grouping.id === lastPage.id) {
            return null;
          }

          return (
            <Drag key={grouping.id} id={grouping.id} index={pageIndex}>
              {renderField(grouping.groupElement)}
              <Drop
                id={grouping.id}
                type={fieldAreaDNDType}
                // Pages made in the builder have no key, only an id.
                data-cy={`e2e-page-drop-${
                  grouping.groupElement.key || grouping.id
                }`}
              >
                <Box height="100%">
                  {grouping.questions.length === 0 ? (
                    <Box height="0.5px" />
                  ) : (
                    grouping.questions.map((question, index) =>
                      shouldShowField(question) ? (
                        <Drag key={question.id} id={question.id} index={index}>
                          {renderField(question)}
                        </Drag>
                      ) : (
                        <Box key={question.id} height="1px" />
                      )
                    )
                  )}
                </Box>
              </Drop>
            </Drag>
          );
        })}
        {fields.length > 0 && (
          <Box height="1px" borderTop={`1px solid ${colors.divider}`} />
        )}
      </Box>
      {lastPage?.key === 'form_end' && (
        <>
          {userFieldsInFormNotice && userFieldsInFormNotice()}
          <Box mt={userFieldsInFormNotice ? '0' : '40px'}>
            {renderField(lastPage)}
          </Box>
        </>
      )}
    </Box>
  );
};

export default FormFields;
