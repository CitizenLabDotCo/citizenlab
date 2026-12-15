import React from 'react';

import { IPhaseChatData } from 'api/phase_chats/types';
import { IPhaseQuestionData } from 'api/phase_questions/types';

import { render, screen, userEvent } from 'utils/testUtils/rtl';

import MovedChat from './MovedChat';

jest.mock('./useCitedInputTitle', () => jest.fn(() => 'Benches by the river'));
jest.mock('api/ideas/useIdeaById', () => jest.fn(() => ({ data: undefined })));

const a = '0b5e6a52-1c2d-4e3f-8a9b-0c1d2e3f4a5b';
const b = '9f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a';

const chat: IPhaseChatData = {
  id: 'chat-1',
  type: 'phase_chat',
  attributes: {
    name: 'What do people want?',
    updated_at: '2026-03-02T09:00:00Z',
    phase_title_multiloc: { en: 'Ideas' },
    project_title_multiloc: { en: 'Parks' },
    participation_method: 'ideation',
    moved_from_analysis: true,
    moved_summary: null,
  },
  relationships: {
    phase: { data: { id: 'phase-1', type: 'phase' } },
    project: { data: { id: 'project-1', type: 'project' } },
  },
};

const summaryChat: IPhaseChatData = {
  ...chat,
  attributes: {
    ...chat.attributes,
    name: 'Summary',
    moved_summary: {
      // As the AI analysis screen wrote them: ids without brackets too.
      summary: `People want shade ${a} and benches [${b}].`,
      generated_at: '2026-03-02T10:00:00Z',
      created_at: '2026-03-02T09:00:00Z',
      inputs_count: 12,
      filters: {},
    },
  },
};

const question: IPhaseQuestionData = {
  id: 'question-1',
  type: 'phase_question',
  attributes: {
    question: 'What do people want?',
    answer: `Trees [${a}], then benches [${b}].`,
    status: 'succeeded',
    inputs_count: 40,
    capped: false,
    looked_for: null,
    matched_count: null,
    follow_ups: [],
    quotes: {},
    feedback: null,
    created_at: '2026-03-01T09:00:00Z',
    generated_at: '2026-03-01T09:01:00Z',
    new_inputs_count: null,
    deleted_input_ids: [],
    files: [],
  },
  relationships: { chat: { data: { id: 'chat-1', type: 'phase_chat' } } },
};

const renderChat = (
  shown: IPhaseChatData,
  turns: IPhaseQuestionData[] = []
) => {
  const onNewChat = jest.fn();
  const onOpenCitation = jest.fn();

  render(
    <MovedChat
      chat={shown}
      turns={turns}
      countLabel={(count) => `${count} ideas`}
      inputTerm="idea"
      openInputId={undefined}
      onOpenCitation={onOpenCitation}
      onShowInputs={jest.fn()}
      onNewChat={onNewChat}
    />
  );
  return { onNewChat, onOpenCitation };
};

describe('MovedChat', () => {
  it('shows a moved question with its answer, its inputs as numbered chips', async () => {
    const user = userEvent.setup();
    const { onOpenCitation } = renderChat(chat, [question]);

    expect(screen.getByText('What do people want?')).toBeInTheDocument();
    expect(
      screen.getByText(
        (_, element) =>
          element?.tagName === 'P' &&
          element.textContent === 'Trees 1, then benches 2.'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('Read 40 ideas')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Open the idea behind this (2)' })
    );
    expect(onOpenCitation).toHaveBeenCalledWith([a, b], b);
  });

  it('offers only to copy a moved answer: no retry, rating or follow-up', () => {
    renderChat(chat, [question]);

    expect(
      screen.getByRole('button', { name: 'Copy to clipboard' })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /Retry/ })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Good answer' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Bad answer' })
    ).not.toBeInTheDocument();
  });

  it('says a moved question got no answer when it has none', () => {
    renderChat(chat, [
      {
        ...question,
        attributes: { ...question.attributes, answer: null, status: 'failed' },
      },
    ]);

    expect(
      screen.getByText('The answer could not be made. Nothing was changed.')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Try again' })
    ).not.toBeInTheDocument();
  });

  it('shows a moved summary under Summary and its date, ids with or without brackets as chips', () => {
    renderChat(summaryChat);

    expect(
      screen.getByRole('heading', { name: 'Summary' })
    ).toBeInTheDocument();
    expect(screen.getByText('Mar 2, 2026')).toBeInTheDocument();
    expect(
      screen.getByText(
        (_, element) =>
          element?.tagName === 'P' &&
          element.textContent === 'People want shade 1 and benches 2.'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('Read 12 ideas')).toBeInTheDocument();
  });

  it('says a moved summary was never made when it has no text', () => {
    renderChat({
      ...summaryChat,
      attributes: {
        ...summaryChat.attributes,
        moved_summary: {
          summary: null,
          generated_at: null,
          created_at: '2026-03-02T09:00:00Z',
          inputs_count: 0,
          filters: {},
        },
      },
    });

    expect(
      screen.getByRole('heading', { name: 'Summary' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('This summary could not be made in AI analysis.')
    ).toBeInTheDocument();
  });

  it('has no message box: it is read only, with Start a new chat', async () => {
    const user = userEvent.setup();
    const { onNewChat } = renderChat(summaryChat);

    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(
      screen.getByText('Moved from AI analysis. Read only.')
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Start a new chat' }));
    expect(onNewChat).toHaveBeenCalledTimes(1);
  });
});
