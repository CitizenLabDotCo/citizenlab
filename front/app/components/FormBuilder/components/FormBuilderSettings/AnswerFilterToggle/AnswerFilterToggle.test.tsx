import React from 'react';

import { ICustomFieldInputType } from 'api/custom_fields/types';

import { makeCustomField } from 'utils/testUtils/customFields';
import { render, screen } from 'utils/testUtils/rtl';

import AnswerFilterToggle from '.';

jest.mock('hooks/useFeatureFlag', () => jest.fn(() => true));

const renderToggle = ({
  input_type = 'select',
  answers_visible_to = 'public',
}: {
  input_type?: ICustomFieldInputType;
  answers_visible_to?: 'public' | 'moderators';
} = {}) => {
  const field = {
    ...makeCustomField({ id: 'field', input_type, answers_visible_to }),
    uid: 'uid',
  };

  render(
    <AnswerFilterToggle
      editor={{
        field,
        update: jest.fn(),
        error: () => undefined,
        touch: jest.fn(),
      }}
    />
  );
};

const toggle = () =>
  screen.queryByRole('checkbox', { name: /use as a filter/i });

describe('AnswerFilterToggle', () => {
  it('lets a choice question with public answers be used as a filter', () => {
    renderToggle();

    expect(toggle()).toBeInTheDocument();
  });

  it('is not offered while the answers are private', () => {
    renderToggle({ answers_visible_to: 'moderators' });

    expect(toggle()).not.toBeInTheDocument();
  });

  it('is not offered for a question without options', () => {
    renderToggle({ input_type: 'text' });

    expect(toggle()).not.toBeInTheDocument();
  });
});
