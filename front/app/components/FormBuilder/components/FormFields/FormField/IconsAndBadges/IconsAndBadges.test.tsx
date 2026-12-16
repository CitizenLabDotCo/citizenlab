import React from 'react';

import { makeCustomField } from 'utils/testUtils/customFields';
import { render, screen } from 'utils/testUtils/rtl';

import IconsAndBadges from '.';

describe('IconsAndBadges', () => {
  it('marks a question that is shown only for some answers', () => {
    render(
      <IconsAndBadges
        field={makeCustomField({
          id: 'why',
          input_type: 'text',
          logic: { display: { all: [{ field: 'colour', op: 'present' }] } },
        })}
        displayBuiltInFields={false}
      />
    );

    expect(screen.getByText('Shown for some answers')).toBeInTheDocument();
  });

  it('does not mark a question everyone sees', () => {
    render(
      <IconsAndBadges
        field={makeCustomField({ id: 'why', input_type: 'text' })}
        displayBuiltInFields={false}
      />
    );

    expect(
      screen.queryByText('Shown for some answers')
    ).not.toBeInTheDocument();
  });
});
