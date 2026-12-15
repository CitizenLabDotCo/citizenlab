import React, { useState } from 'react';

import Button from 'design-system/Button';
import Divider from 'design-system/Divider';
import IconButton from 'design-system/IconButton';
import Link from 'design-system/Link';
import Menu, { MenuItem, MenuSeparator, MenuTrigger } from 'design-system/Menu';
import RadioGroup, { Radio } from 'design-system/RadioGroup';
import Skeleton from 'design-system/Skeleton';
import Switch from 'design-system/Switch';
import Text from 'design-system/Text';

import { CustomFieldsBehavior, IPermissionData } from 'api/permissions/types';
import usePermissionsPhaseCustomFields from 'api/permissions_phase_custom_fields/usePermissionsPhaseCustomFields';
import { DemographicQuestion } from 'api/phase_permissions/types';
import useUserCustomFields from 'api/user_custom_fields/useUserCustomFields';

import useFeatureFlag from 'hooks/useFeatureFlag';
import useLocalize from 'hooks/useLocalize';

import ListLoadError from 'containers/Admin/projects/project/backofficeRedesign/Phase/ListLoadError';

import rowMessages from 'components/admin/ActionForm/DataSection/DemographicSection/DemographicRow/messages';
import behaviorMessages from 'components/admin/ActionForm/DataSection/DemographicSection/DemographicsBehavior/messages';
import { EXPLANATION_MESSAGES } from 'components/admin/ActionForm/DataSection/DemographicSection/DemographicsPlacement/constants';
import placementMessages from 'components/admin/ActionForm/DataSection/DemographicSection/DemographicsPlacement/messages';
import FieldSelectionModal from 'components/admin/ActionForm/DataSection/DemographicSection/FieldSelectionModal';
import demographicMessages from 'components/admin/ActionForm/DataSection/DemographicSection/messages';
import personalInfoMessages from 'components/admin/ActionForm/DataSection/PersonalInfoSection/messages';
import { Changes } from 'components/admin/ActionForm/types';
import upsellMessages from 'components/UpsellTooltip/messages';

import { useIntl } from 'utils/cl-intl';

import styles from './DemographicsModal.module.css';
import messages from './messages';

const BEHAVIORS: CustomFieldsBehavior[] = ['global', 'disabled', 'custom'];
const BEHAVIOR_LABELS = {
  global: behaviorMessages.global,
  disabled: behaviorMessages.disabled,
  custom: behaviorMessages.custom,
};

interface Props {
  phaseId: string;
  permission: IPermissionData;
  // What the admin changed and has not saved yet, on top of the permission.
  staged: Changes;
  onStage: (changes: Changes) => void;
  // Edits stay in the modal until Save.
  questions?: DemographicQuestion[];
  onStageQuestions: (questions: DemographicQuestion[]) => void;
}

// The library's Collect demographic data body for one action: personal info,
// which demographic questions to ask and when.
const DemographicsForm = ({
  phaseId,
  permission,
  staged,
  onStage,
  questions,
  onStageQuestions,
}: Props) => {
  const { formatMessage } = useIntl();
  const localize = useLocalize();
  const [pickerOpened, setPickerOpened] = useState(false);
  const customAllowed = useFeatureFlag({ name: 'permissions_custom_fields' });

  const { attributes } = permission;
  const { action } = attributes;
  const values = { ...attributes, ...staged };
  const behavior = values.custom_fields_behavior;

  const {
    data: permissionFields,
    isError: questionsFailed,
    refetch: refetchQuestions,
  } = usePermissionsPhaseCustomFields({
    phaseId,
    action,
  });
  const { data: platformFields } = useUserCustomFields();

  // Save replaces the saved questions with the ones shown, so the list can
  // only change once the saved questions are known.
  const questionsLoaded = !!permissionFields;
  const saved = permissionFields?.data ?? [];
  const chosen =
    questions ??
    saved.map(({ relationships, attributes }) => ({
      id: relationships.custom_field.data.id,
      required: attributes.required,
    }));
  const shownIds = chosen.map(({ id }) => id);
  const shown = chosen.map(({ id: customFieldId, required }) => {
    const savedQuestion = saved.find(
      ({ relationships }) =>
        relationships.custom_field.data.id === customFieldId
    );
    const platformField = platformFields?.data.find(
      ({ id }) => id === customFieldId
    );
    return {
      customFieldId,
      title: localize(
        savedQuestion?.attributes.title_multiloc ??
          platformField?.attributes.title_multiloc
      ),
      isDefault: !!platformField?.attributes.enabled,
      required,
      locked: !!savedQuestion?.attributes.lock,
    };
  });

  const add = (customFieldId: string) => {
    if (questionsLoaded && !shownIds.includes(customFieldId)) {
      onStageQuestions([...chosen, { id: customFieldId, required: false }]);
    }
  };

  const remove = (customFieldId: string) => {
    if (questionsLoaded) {
      onStageQuestions(chosen.filter(({ id }) => id !== customFieldId));
    }
  };

  const move = (from: number, to: number) => {
    const next = [...chosen];
    next.splice(to, 0, ...next.splice(from, 1));
    onStageQuestions(next);
  };

  const placement = attributes.user_fields_in_form_descriptor;
  const placementValue = staged.user_fields_in_form ?? placement.value;
  const asksInForm = action === 'posting_idea' && behavior !== 'disabled';

  return (
    <div className={styles.form}>
      {attributes.permitted_by === 'users' && (
        <>
          <section className={styles.section}>
            <Text as="h3" variant="uiStrong" tone="primary">
              {formatMessage(personalInfoMessages.personalInfo)}
            </Text>
            <Switch
              size={26}
              labelAlign="top"
              isSelected={values.require_name}
              onChange={(require_name) => onStage({ require_name })}
            >
              <span className={styles.switchLabel}>
                {formatMessage(personalInfoMessages.fullName)}
                <Text as="span" variant="small" tone="secondary">
                  {formatMessage(personalInfoMessages.fullNameDescription)}
                </Text>
              </span>
            </Switch>
          </section>
          <Divider />
        </>
      )}

      <section className={styles.section}>
        <Text as="h3" variant="uiStrong" tone="primary">
          {formatMessage(demographicMessages.demographicQuestions)}
        </Text>
        <Text variant="ui" tone="secondary" className={styles.groupLabel}>
          {formatMessage(behaviorMessages.whichQuestions)}
        </Text>
        <RadioGroup
          aria-label={formatMessage(behaviorMessages.whichQuestions)}
          value={behavior}
          onChange={(value) => {
            const picked = BEHAVIORS.find((option) => option === value);
            if (picked) onStage({ custom_fields_behavior: picked });
          }}
        >
          {BEHAVIORS.map((option) => (
            <Radio
              key={option}
              value={option}
              disabledReason={
                option === 'custom' && !customAllowed
                  ? formatMessage(upsellMessages.tooltipContent)
                  : undefined
              }
            >
              {formatMessage(BEHAVIOR_LABELS[option])}
              {option === 'global' && (
                <span className={styles.inlineLink}>
                  <Link href="/admin/settings/registration" target="_blank">
                    {formatMessage(messages.seeQuestions)}
                  </Link>
                </span>
              )}
            </Radio>
          ))}
        </RadioGroup>

        {behavior === 'custom' && !questionsLoaded && (
          <div className={styles.questions} aria-busy={!questionsFailed}>
            {questionsFailed ? (
              <ListLoadError onRetry={() => refetchQuestions()} />
            ) : (
              <>
                <Skeleton width="60%" />
                <Skeleton width="40%" />
              </>
            )}
          </div>
        )}

        {behavior === 'custom' && questionsLoaded && (
          <div className={styles.questions}>
            <Text variant="small" tone="secondary">
              {formatMessage(demographicMessages.questions)}
            </Text>
            <ul className={styles.questionList}>
              {shown.map(
                (
                  { customFieldId, title, isDefault, locked, required },
                  index
                ) => {
                  return (
                    <li key={customFieldId} className={styles.questionRow}>
                      <span className={styles.questionTitle}>{title}</span>
                      {isDefault && (
                        <Text as="span" variant="small" tone="tertiary">
                          {formatMessage(messages.defaultQuestion)}
                        </Text>
                      )}
                      {!locked && (
                        <span className={styles.questionRemove}>
                          <Switch
                            size={26}
                            isSelected={required}
                            aria-label={formatMessage(
                              messages.requireQuestion,
                              { fieldName: title }
                            )}
                            onChange={(value) =>
                              onStageQuestions(
                                chosen.map((question) =>
                                  question.id === customFieldId
                                    ? { ...question, required: value }
                                    : question
                                )
                              )
                            }
                          >
                            {formatMessage(rowMessages.required)}
                          </Switch>
                          <IconButton
                            size={24}
                            icon="arrow-up-16"
                            aria-label={formatMessage(messages.moveQuestionUp, {
                              fieldName: title,
                            })}
                            isDisabled={index === 0 || shown[index - 1]?.locked}
                            onPress={() => move(index, index - 1)}
                          />
                          <IconButton
                            size={24}
                            icon="arrow-down-16"
                            aria-label={formatMessage(
                              messages.moveQuestionDown,
                              { fieldName: title }
                            )}
                            isDisabled={
                              index === shown.length - 1 ||
                              shown[index + 1]?.locked
                            }
                            onPress={() => move(index, index + 1)}
                          />
                          <IconButton
                            size={24}
                            icon="x-16"
                            aria-label={formatMessage(
                              rowMessages.removeDemographicField,
                              { fieldName: title }
                            )}
                            onPress={() => remove(customFieldId)}
                          />
                        </span>
                      )}
                    </li>
                  );
                }
              )}
            </ul>
            <div className={styles.addQuestion}>
              <MenuTrigger>
                <Button variant="secondary" icon="plus-14">
                  {formatMessage(demographicMessages.addDemographicQuestion)}
                </Button>
                <Menu
                  aria-label={formatMessage(
                    demographicMessages.addDemographicQuestion
                  )}
                  disabledKeys={shownIds}
                  onAction={(key) => {
                    if (key === 'create') {
                      setPickerOpened(true);
                    } else {
                      add(String(key));
                    }
                  }}
                >
                  {(platformFields?.data ?? []).map((field) => (
                    <MenuItem
                      key={field.id}
                      id={field.id}
                      textValue={localize(field.attributes.title_multiloc)}
                      count={
                        field.attributes.enabled
                          ? formatMessage(messages.defaultQuestion)
                          : undefined
                      }
                    >
                      {localize(field.attributes.title_multiloc)}
                    </MenuItem>
                  ))}
                  <MenuSeparator />
                  <MenuItem id="create" icon="plus-16">
                    {formatMessage(messages.createQuestion)}
                  </MenuItem>
                </Menu>
              </MenuTrigger>
            </div>
          </div>
        )}

        {asksInForm && (
          <>
            <Text variant="ui" tone="secondary" className={styles.groupLabel}>
              {formatMessage(placementMessages.whenToAsk)}
            </Text>
            <RadioGroup
              aria-label={formatMessage(placementMessages.whenToAsk)}
              value={String(placementValue ?? false)}
              onChange={(value) =>
                onStage({ user_fields_in_form: value === 'true' })
              }
            >
              <Radio value="false" isDisabled={placement.locked}>
                {formatMessage(placementMessages.askDemographicQuestionsBefore)}
              </Radio>
              <Radio value="true" isDisabled={placement.locked}>
                {formatMessage(placementMessages.collectDemographicsAfter)}
              </Radio>
            </RadioGroup>
            {placement.explanation && (
              <Text variant="small" tone="secondary">
                {formatMessage(EXPLANATION_MESSAGES[placement.explanation])}
              </Text>
            )}
          </>
        )}
      </section>

      {/* Creating a brand-new question still goes through the field editor. */}
      <FieldSelectionModal
        showSelectionModal={pickerOpened}
        setShowSelectionModal={setPickerOpened}
        selectedFields={saved}
        handleAddField={(field) => {
          add(field.id);
          setPickerOpened(false);
        }}
        isLoading={false}
      />
    </div>
  );
};

export default DemographicsForm;
