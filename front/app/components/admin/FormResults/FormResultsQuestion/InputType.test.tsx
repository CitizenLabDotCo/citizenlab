import React from 'react';

import { ICustomFieldInputType } from 'api/custom_fields/types';

import { render, screen } from 'utils/testUtils/rtl';

import InputType from './InputType';

describe('InputType', () => {
  it.each<[ICustomFieldInputType, string]>([
    ['point', 'Location'],
    ['multipoint', 'Location'],
    ['line', 'Route'],
    ['polygon', 'Area'],
    ['select', 'Multiple choice - choose one'],
  ])('labels a %s question as %s', (inputType, label) => {
    render(
      <InputType
        inputType={inputType}
        required={false}
        totalSubmissions={3}
        totalResponses={2}
      />
    );

    expect(screen.getByText(`2/3 - ${label} - optional`)).toBeInTheDocument();
  });

  it('shows nothing for a type without a label', () => {
    const { container } = render(
      <InputType
        inputType="page"
        required={true}
        totalSubmissions={3}
        totalResponses={2}
      />
    );

    expect(container).toHaveTextContent(/^$/);
  });
});
