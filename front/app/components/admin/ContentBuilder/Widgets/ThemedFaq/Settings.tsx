import React from 'react';

import { Box } from '@citizenlab/cl2-component-library';
import { useNode } from '@craftjs/core';

import { useIntl } from 'utils/cl-intl';

import ColorSchemeSetting from '../_themed/ColorSchemeSetting';
import themedMessages from '../_themed/messages';
import { newItemId } from '../_themed/props';
import ItemTextSetting from '../_themed/settings/ItemTextSetting';
import ListSetting from '../_themed/settings/ListSetting';
import TextSetting from '../_themed/settings/TextSetting';

import messages from './messages';
import { MAX_QUESTIONS, MIN_QUESTIONS, toQuestions } from './questions';
import { Question, ThemedFaqProps } from './types';

const Settings = () => {
  const { formatMessage } = useIntl();
  // craft stores props as untyped JSON; toQuestions keeps what can be drawn as questions.
  const {
    id,
    actions: { setProp },
    questions,
  } = useNode((node) => ({
    questions: toQuestions(node.data.props.questions),
  }));

  const save = (next: Question[]) =>
    setProp((props: ThemedFaqProps) => {
      props.questions = next;
    });

  return (
    <Box display="flex" flexDirection="column" gap="24px" my="20px">
      <ColorSchemeSetting />
      <TextSetting
        prop="eyebrowMultiloc"
        label={formatMessage(themedMessages.eyebrow)}
      />
      <TextSetting
        prop="titleMultiloc"
        label={formatMessage(themedMessages.title)}
      />
      <TextSetting
        prop="titleHighlightMultiloc"
        label={formatMessage(themedMessages.titleHighlight)}
        hint={formatMessage(themedMessages.titleHighlightHint)}
      />
      <ListSetting
        id={`faq-${id}-questions`}
        label={formatMessage(messages.questions)}
        items={questions}
        min={MIN_QUESTIONS}
        max={MAX_QUESTIONS}
        itemLabel={(index) =>
          formatMessage(messages.question, { number: index + 1 })
        }
        addLabel={formatMessage(messages.addQuestion)}
        newItem={(): Question => ({ id: newItemId() })}
        onChange={save}
        renderItem={(item, update) => (
          <>
            <ItemTextSetting
              id={`faq-${id}-${item.id}-question`}
              label={formatMessage(messages.questionText)}
              value={item.questionMultiloc}
              onChange={(questionMultiloc) =>
                update({ ...item, questionMultiloc })
              }
            />
            <ItemTextSetting
              id={`faq-${id}-${item.id}-answer`}
              label={formatMessage(messages.answer)}
              value={item.answerMultiloc}
              onChange={(answerMultiloc) => update({ ...item, answerMultiloc })}
              multiline
            />
          </>
        )}
      />
    </Box>
  );
};

export default Settings;
