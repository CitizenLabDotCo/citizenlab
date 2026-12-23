import React from 'react';

import { render, screen } from 'utils/testUtils/rtl';

import WidgetCode from './WidgetCode';

jest.mock('api/app_configuration/useAppConfiguration', () => () => ({
  data: { data: { attributes: { host: 'platform.example.org' } } },
}));

describe('WidgetCode', () => {
  it('titles the iframe with the header text, escaped', () => {
    render(
      <WidgetCode
        path="/ideas?locale=en"
        width={320}
        height={400}
        headerText={'Have your "say" & <vote>'}
      />
    );

    expect(screen.getByRole('textbox')).toHaveValue(
      '<iframe src="https://platform.example.org/widgets/ideas?locale=en" title="Have your &quot;say&quot; &amp; &lt;vote&gt;" width="320" height="400" frameborder="0" scrolling="no"></iframe>'
    );
  });

  it('falls back to the default header text when it is empty', () => {
    render(<WidgetCode path="/ideas" width={320} height={400} headerText="" />);

    expect(screen.getByRole('textbox')).toHaveDisplayValue(
      /title="Our participation platform"/
    );
  });
});
