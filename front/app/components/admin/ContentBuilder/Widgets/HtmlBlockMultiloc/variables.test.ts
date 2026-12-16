import { IImpactStatsAttributes } from 'api/impact_stats/types';

import {
  fillVariables,
  hasVariables,
  toImpactStatsScope,
  variableScopeRefs,
} from './variables';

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

const projectFigures: IImpactStatsAttributes = { ...figures, participants: 3 };

const PROJECT_ID = '0b8c4b56-6a1e-4c7f-9d2a-3f5e6a7b8c9d';
const FOLDER_ID = 'e1f2a3b4-c5d6-4e7f-8a9b-0c1d2e3f4a5b';

const NBSP = String.fromCharCode(0xa0);

const format = (value: number) => `#${value}`;
const platformOnly = (ref: string) =>
  ref === 'platform' ? figures : undefined;
const none = () => undefined;

describe('variableScopeRefs', () => {
  it('lists the scopes the known variables ask for, each once', () => {
    expect(
      variableScopeRefs(
        `{{gv:participants}} {{gv:ideas}} {{gv:page.comments}} {{gv:project:${PROJECT_ID}.ideas}} {{gv:folder:${FOLDER_ID}.ideas}}`
      )
    ).toEqual([
      'platform',
      'page',
      `project:${PROJECT_ID}`,
      `folder:${FOLDER_ID}`,
    ]);
  });

  it('leaves out unknown names', () => {
    expect(
      variableScopeRefs(
        `{{gv:page.participant}} {{gv:project:${PROJECT_ID}.x}}`
      )
    ).toEqual([]);
  });
});

describe('hasVariables', () => {
  it('finds a known variable, in any scope', () => {
    expect(hasVariables('<p>{{gv:participants}} took part</p>')).toBe(true);
    expect(hasVariables('<p>{{gv:page.participants}}</p>')).toBe(true);
  });

  it('ignores unknown names and other braces', () => {
    expect(hasVariables('<p>{{gv:participant}} {{name}}</p>')).toBe(false);
    expect(hasVariables('<p>No variables</p>')).toBe(false);
  });
});

describe('toImpactStatsScope', () => {
  const pageScope = { scope_type: 'folder' as const, scope_id: FOLDER_ID };

  it('reads each kind of scope', () => {
    expect(toImpactStatsScope('platform', pageScope)).toEqual({
      scope_type: 'platform',
    });
    expect(toImpactStatsScope(`project:${PROJECT_ID}`, pageScope)).toEqual({
      scope_type: 'project',
      scope_id: PROJECT_ID,
    });
    expect(toImpactStatsScope(`space:${PROJECT_ID}`, undefined)).toEqual({
      scope_type: 'space',
      scope_id: PROJECT_ID,
    });
  });

  it("takes the page's scope, and has none on a page without one", () => {
    expect(toImpactStatsScope('page', pageScope)).toEqual(pageScope);
    expect(toImpactStatsScope('page', undefined)).toBeUndefined();
  });
});

describe('fillVariables', () => {
  it('puts each figure in place of its variable, formatted', () => {
    expect(
      fillVariables(
        '<p>{{gv:participants}} people, {{gv:ideas}} ideas</p>',
        platformOnly,
        format
      )
    ).toBe('<p>#1234 people, #56 ideas</p>');
  });

  it('takes the figures of the scope each variable names', () => {
    const figuresFor = (ref: string) =>
      ref === `project:${PROJECT_ID}` ? projectFigures : platformOnly(ref);

    expect(
      fillVariables(
        `{{gv:participants}} {{gv:project:${PROJECT_ID}.participants}} {{gv:page.participants}}`,
        figuresFor,
        format
      )
    ).toBe('#1234 #3 ');
  });

  it('accepts spaces inside the braces, the non-breaking one too', () => {
    expect(
      fillVariables(
        `{{ gv:comments }} {{${NBSP}gv:events_held${NBSP}}}`,
        platformOnly,
        format
      )
    ).toBe('#9 #12');
  });

  it('reads accepted inputs from the statuses, 0 when none has it', () => {
    expect(fillVariables('{{gv:inputs_accepted}}', platformOnly, format)).toBe(
      '#17'
    );
    expect(
      fillVariables(
        '{{gv:inputs_accepted}}',
        () => ({ ...figures, inputs_by_status: {} }),
        format
      )
    ).toBe('#0');
  });

  it('shows nothing for a known variable without figures', () => {
    expect(
      fillVariables('<p>Over {{gv:participants}} people</p>', none, format)
    ).toBe('<p>Over  people</p>');
  });

  it('leaves unknown names, malformed ids, split variables and other braces as typed', () => {
    const html =
      '{{gv:participant}} {{gv:project:123.ideas}} {{gv:<b>ideas</b>}} {{first_name}}';

    expect(fillVariables(html, platformOnly, format)).toBe(html);
    expect(fillVariables(html, none, format)).toBe(html);
  });
});
