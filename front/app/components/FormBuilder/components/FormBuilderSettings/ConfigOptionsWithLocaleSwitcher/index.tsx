import React, { useState, useEffect, useRef } from 'react';

import {
  Box,
  Label,
  Button,
  LocaleSwitcher,
  Toggle,
  IconTooltip,
} from '@citizenlab/cl2-component-library';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { flushSync } from 'react-dom';
import { SupportedLocale } from 'typings';
import { v4 as uuidv4 } from 'uuid';

import { ICustomFieldInputType, IOptionsType } from 'api/custom_fields/types';

import { List, Row } from 'components/admin/ResourceList';
import SortableRow from 'components/admin/ResourceList/SortableRow';
import { SectionField } from 'components/admin/Section';

import { useIntl } from 'utils/cl-intl';
import { convertUrlToUploadFile } from 'utils/fileUtils';

import LogicDeletionModal from '../../LogicDeletionModal';
import logicDeletionMessages from '../../LogicDeletionModal/messages';
import { SettingError } from '../fieldEditor';
import SettingErrorMessage from '../inputs/SettingErrorMessage';

import messages from './messages';
import SelectFieldOption, { OptionImageType } from './SelectFieldOption';
import {
  getAddButtonText,
  getFieldLabelText,
  ListType,
  allowMultilinePaste,
  updateFormOnMultlinePaste,
  inputTypesNoOther,
} from './utils';

interface Props {
  options: IOptionsType[];
  // Gets the options as they are when the change is applied, which can be
  // after an image upload during which other options were edited.
  onChange: (update: (options: IOptionsType[]) => IOptionsType[]) => void;
  // Shows the options' validation errors.
  onBlur: () => void;
  error?: SettingError;
  locales: SupportedLocale[];
  allowDeletingAllOptions?: boolean;
  platformLocale: SupportedLocale;
  inputType: ICustomFieldInputType;
  listType?: ListType;
  // Whether rules use the option, so that removing it asks to confirm.
  isInLogic?: (id: string) => boolean;
  // Opens the question's logic, under the button that adds an answer.
  logicButton?: React.ReactNode;
}

// The "other" option always comes last.
const otherOptionLast = (options: IOptionsType[]) => [
  ...options.filter((option) => !option.other),
  ...options.filter((option) => option.other),
];

const isSameOption = (a: IOptionsType, b: IOptionsType) =>
  !!a.id && a.id === b.id;

const ConfigOptionsWithLocaleSwitcher = ({
  options,
  onChange,
  onBlur,
  error,
  locales,
  allowDeletingAllOptions = false,
  listType = 'default',
  platformLocale,
  inputType,
  isInLogic,
  logicButton,
}: Props) => {
  const [selectedLocale, setSelectedLocale] =
    useState<SupportedLocale>(platformLocale);
  const { formatMessage } = useIntl();
  const [optionImages, setOptionImages] = useState<OptionImageType>({});
  const optionImagesLoaded = useRef({});
  // The option whose removal waits for the admin to confirm.
  const [confirmingRemoval, setConfirmingRemoval] = useState<number | null>(
    null
  );

  const choices = otherOptionLast(options);
  const hasOtherOption = choices.some((choice) => choice.other === true);

  useEffect(() => {
    options.forEach((option) => {
      const image = option.image;

      if (image?.attributes.versions.medium) {
        const id = image.id;
        const medium = image.attributes.versions.medium;

        if (!(id in optionImagesLoaded.current)) {
          // Set to true while we wait for the conversion,
          // so that we don't accidentally request this twice
          optionImagesLoaded.current[id] = null;

          convertUrlToUploadFile(medium).then((uploadFile) => {
            if (uploadFile === null) return;

            setOptionImages((currentImages) => ({
              ...currentImages,
              [id]: uploadFile,
            }));
          });
        }
      }
    });
  }, [options]);

  const addOption = () => {
    const insertIndex = hasOtherOption ? choices.length - 1 : choices.length;
    const newOption: IOptionsType = {
      id: uuidv4(),
      title_multiloc: {},
      ...(inputType === 'multiselect_image' && { image_id: '' }),
    };

    // Rendered at once, so the new option's input exists to be focused.
    flushSync(() => {
      onChange(() => [
        ...choices.slice(0, insertIndex),
        newOption,
        ...choices.slice(insertIndex),
      ]);
    });
    document.getElementById(`e2e-option-input-${insertIndex}`)?.focus();
  };

  const moveOption = (fromIndex: number, toIndex: number) => {
    const moved = [...choices];
    const [option] = moved.splice(fromIndex, 1);
    moved.splice(toIndex, 0, option);
    onChange(() => otherOptionLast(moved));
  };

  const removeOptionNow = (index: number) => {
    onChange(() => choices.filter((_, i) => i !== index));
    onBlur();
  };

  const removeOption = (index: number) => {
    const id = choices[index]?.id;
    if (id && isInLogic?.(id)) {
      setConfirmingRemoval(index);
    } else {
      removeOptionNow(index);
    }
  };

  const updateChoice = (
    choice: IOptionsType,
    changes: Partial<IOptionsType>
  ) => {
    onChange((options) =>
      options.map((option) =>
        isSameOption(option, choice) ? { ...option, ...changes } : option
      )
    );
  };

  const updateChoiceTitle = (
    value: string,
    index: number,
    locale: SupportedLocale
  ) => {
    onChange(() =>
      choices.map((choice, i) =>
        i === index
          ? {
              ...choice,
              title_multiloc: { ...choice.title_multiloc, [locale]: value },
            }
          : choice
      )
    );
  };

  const handleMultilinePaste = (lines: string[], index: number) => {
    if (lines.length > 20) return;

    const pasted = [...choices];
    updateFormOnMultlinePaste({
      update: (optionIndex, option) => {
        pasted[optionIndex] = option;
      },
      append: (option) => {
        pasted.push(option);
      },
      locale: selectedLocale,
      lines,
      index,
      options: choices,
    });
    onChange(() => otherOptionLast(pasted));
  };

  const toggleOtherOption = () => {
    if (hasOtherOption) {
      removeOption(choices.length - 1);
    } else {
      onChange(() => [
        ...choices,
        {
          id: uuidv4(),
          title_multiloc: { [platformLocale]: formatMessage(messages.other) },
          other: true,
        },
      ]);
    }
  };

  const canDeleteLastOption = allowDeletingAllOptions || choices.length > 1;
  const validatedValues = choices.map((choice) => ({
    title_multiloc: choice.title_multiloc,
  }));

  return (
    <Box
      as="fieldset"
      border="none"
      p="0"
      m="0"
      onBlur={onBlur}
      // Enter in one of the option inputs adds an option. Not on a button, as
      // Enter also clicks it, nor in the confirmation dialog, whose events
      // reach this handler through its portal.
      onKeyDown={(event: React.KeyboardEvent) => {
        const { target } = event;
        if (
          event.key === 'Enter' &&
          target instanceof HTMLInputElement &&
          target.type === 'text'
        ) {
          addOption();
        }
      }}
      id="select-options"
    >
      <SectionField>
        <Box
          display="flex"
          flexWrap="wrap"
          justifyContent="space-between"
          marginBottom="12px"
        >
          <Box marginTop="4px" marginRight="8px">
            <Label>{formatMessage(getFieldLabelText(listType))}</Label>
          </Box>
          <Box>
            <LocaleSwitcher
              onSelectedLocaleChange={(locale: SupportedLocale) =>
                setSelectedLocale(locale)
              }
              locales={locales}
              selectedLocale={selectedLocale}
              values={validatedValues}
            />
          </Box>
        </Box>
        <DndProvider backend={HTML5Backend}>
          <List key={choices.length}>
            {choices.map((choice, index) => {
              const multilinePasteAllowed = allowMultilinePaste({
                options: choices,
                index,
                locale: selectedLocale,
              });

              return (
                <Box key={index}>
                  {choice.other === true ? (
                    <Row key={choice.id} isLastItem={true}>
                      <SelectFieldOption
                        choice={choice}
                        index={index}
                        locale={selectedLocale}
                        inputType={inputType}
                        canDeleteLastOption={canDeleteLastOption}
                        removeOption={removeOption}
                        onChoiceUpdate={updateChoice}
                        onTitleChange={updateChoiceTitle}
                        optionImages={optionImages}
                      />
                    </Row>
                  ) : (
                    <SortableRow
                      id={`${choice.id}-${index}`}
                      index={index}
                      moveRow={moveOption}
                      dragByHandle
                    >
                      <SelectFieldOption
                        choice={choice}
                        index={index}
                        locale={selectedLocale}
                        inputType={inputType}
                        canDeleteLastOption={canDeleteLastOption}
                        optionImages={optionImages}
                        removeOption={removeOption}
                        onChoiceUpdate={updateChoice}
                        onTitleChange={updateChoiceTitle}
                        onMultilinePaste={
                          multilinePasteAllowed
                            ? handleMultilinePaste
                            : undefined
                        }
                      />
                    </SortableRow>
                  )}
                </Box>
              );
            })}
          </List>
        </DndProvider>
        <Button
          icon="plus-circle"
          buttonStyle="secondary-outlined"
          data-cy="e2e-add-answer"
          onClick={addOption}
          text={formatMessage(getAddButtonText(listType))}
          type="button"
        />

        <SettingErrorMessage error={error} />
        {logicButton}

        <LogicDeletionModal
          opened={confirmingRemoval !== null}
          close={() => setConfirmingRemoval(null)}
          onDelete={() => {
            if (confirmingRemoval !== null) removeOptionNow(confirmingRemoval);
          }}
          explanations={[
            listType === 'statement'
              ? logicDeletionMessages.statementUsedInLogic
              : logicDeletionMessages.optionUsedInLogic,
          ]}
        />

        {!inputTypesNoOther.includes(inputType) && (
          <Box mt="24px" data-cy="e2e-other-option-toggle">
            <Toggle
              label={
                <Box display="flex">
                  {formatMessage(messages.otherOption)}
                  <Box pl="4px">
                    <IconTooltip
                      placement="top-start"
                      content={formatMessage(messages.otherOptionTooltip)}
                    />
                  </Box>
                </Box>
              }
              checked={hasOtherOption}
              onChange={toggleOtherOption}
            />
          </Box>
        )}
      </SectionField>
    </Box>
  );
};

export default ConfigOptionsWithLocaleSwitcher;
