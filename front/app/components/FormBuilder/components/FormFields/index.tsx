import React, { useMemo } from 'react';

import { Box, colors } from '@citizenlab/cl2-component-library';

import {
  BuilderField,
  hasLogicTargeting,
} from 'components/FormBuilder/edit/state';
import { ResolvedFormBuilderConfig } from 'components/FormBuilder/utils';

import { detectConflictsByPage, getNestedGroupData } from '../../edit/utils';
import { Drag, Drop } from '../DragAndDrop';
import { getFieldNumbers } from '../utils';

import { fieldAreaDNDType } from './constants';
import { FormField, LogicContext } from './FormField';
import { getConflictMessageKey } from './FormField/utils';
import { FieldActions } from './types';

interface FormFieldsProps {
  fields: BuilderField[];
  selectedUid?: string;
  // Fields to show as having errors.
  uidsWithErrors: ReadonlySet<string>;
  builderConfig: ResolvedFormBuilderConfig;
  actions: FieldActions;
}

const shouldShowField = (field: BuilderField) =>
  field.code ? field.enabled : true;

const FormFields = ({
  fields,
  selectedUid,
  uidsWithErrors,
  builderConfig,
  actions,
}: FormFieldsProps) => {
  const nestedGroupData = useMemo(() => getNestedGroupData(fields), [fields]);
  const conflictsByPage = useMemo(
    () => detectConflictsByPage(nestedGroupData),
    [nestedGroupData]
  );
  const fieldNumbers = useMemo(() => getFieldNumbers(fields), [fields]);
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

  const renderField = (field: BuilderField) => {
    const showsLogic =
      builderConfig.isLogicEnabled &&
      (field.input_type === 'page' || (field.logic.rules?.length ?? 0) > 0);

    return (
      <FormField
        key={field.uid}
        field={field}
        isSelected={field.uid === selectedUid}
        hasErrors={uidsWithErrors.has(field.uid)}
        fieldNumber={fieldNumbers[field.id]}
        conflictMessage={
          field.input_type === 'page'
            ? getConflictMessageKey(conflictsByPage[field.uid])
            : undefined
        }
        logicContext={showsLogic ? logicContext : undefined}
        isOnlyPage={field.input_type === 'page' && realPageCount === 1}
        hasLinkedLogic={
          field.input_type === 'page' && hasLogicTargeting(fields, field)
        }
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
          if (lastPage?.key === 'form_end' && grouping.id === lastPage.uid) {
            return null;
          }

          return (
            <Drag key={grouping.id} id={grouping.id} index={pageIndex}>
              {renderField(grouping.groupElement)}
              <Drop
                key={grouping.id}
                id={grouping.id}
                type={fieldAreaDNDType}
                data-cy={
                  grouping.groupElement.key
                    ? `e2e-page-drop-${grouping.groupElement.key}`
                    : undefined
                }
              >
                <Box height="100%">
                  {grouping.questions.length === 0 ? (
                    <Box height="0.5px" />
                  ) : (
                    grouping.questions.map((question, index) =>
                      shouldShowField(question) ? (
                        <Drag
                          key={question.uid}
                          id={question.uid}
                          index={index}
                        >
                          {renderField(question)}
                        </Drag>
                      ) : (
                        <Box key={question.uid} height="1px" />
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
