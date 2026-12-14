import { IImpactStatsAttributes } from 'api/impact_stats/types';

import { fillVariables, hasVariables } from './variables';

const figures: IImpactStatsAttributes = {
  participants: 1234,
  ideas: 56,
  proposals: 7,
  survey_responses: 8,
  comments: 9,
  online_votes: 10,
  offline_votes: 11,
  events_held: 12,
  event_registrations: 13,
  projects_open: 14,
  projects_finished: 15,
  inputs_with_official_response: 16,
  inputs_by_status: { accepted: 17 },
  calculated_at: '2026-12-14T10:00:00.000Z',
  refreshing: false,
};

const format = (value: number) => `#${value}`;

describe('hasVariables', () => {
  it('finds a known variable', () => {
    expect(hasVariables('<p>{{gv:participants}} took part</p>')).toBe(true);
  });

  it('ignores unknown names and other braces', () => {
    expect(hasVariables('<p>{{gv:participant}} {{name}}</p>')).toBe(false);
    expect(hasVariables('<p>No variables</p>')).toBe(false);
  });
});

describe('fillVariables', () => {
  it('puts each figure in place of its variable, formatted', () => {
    expect(
      fillVariables(
        '<p>{{gv:participants}} people, {{gv:ideas}} ideas</p>',
        figures,
        format
      )
    ).toBe('<p>#1234 people, #56 ideas</p>');
  });

  it('accepts spaces inside the braces, the non-breaking one too', () => {
    expect(
      fillVariables('{{ gv:comments }} {{ gv:events_held }}', figures, format)
    ).toBe('#9 #12');
  });

  it('reads accepted inputs from the statuses, 0 when none has it', () => {
    expect(fillVariables('{{gv:inputs_accepted}}', figures, format)).toBe(
      '#17'
    );
    expect(
      fillVariables(
        '{{gv:inputs_accepted}}',
        { ...figures, inputs_by_status: {} },
        format
      )
    ).toBe('#0');
  });

  it('shows nothing for a known variable without figures', () => {
    expect(
      fillVariables('<p>Over {{gv:participants}} people</p>', undefined, format)
    ).toBe('<p>Over  people</p>');
  });

  it('leaves unknown names, split variables and other braces as typed', () => {
    const html = '{{gv:participant}} {{gv:<b>ideas</b>}} {{first_name}}';

    expect(fillVariables(html, figures, format)).toBe(html);
    expect(fillVariables(html, undefined, format)).toBe(html);
  });
});
