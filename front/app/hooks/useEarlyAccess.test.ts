import { IUser, OfferedEarlyAccessFeatures } from 'api/users/types';

import { renderHook } from 'utils/testUtils/rtl';

import useEarlyAccess from './useEarlyAccess';

let mockAuthUser: IUser | undefined;
jest.mock('api/me/useAuthUser', () => () => ({ data: mockAuthUser }));

const buildUser = (
  offered: OfferedEarlyAccessFeatures,
  optedIn: string[],
  promptsDue: string[] = []
) =>
  ({
    data: {
      id: 'user-id',
      type: 'user',
      attributes: {
        early_access_opt_ins: optedIn,
        early_access_prompts_due: promptsDue,
        offered_early_access_features: offered,
      },
    },
  } as unknown as IUser);

const renderIt = () =>
  renderHook(() => useEarlyAccess('project_backoffice_redesign')).result
    .current;

describe('useEarlyAccess', () => {
  it('reports an offered feature the user opted into', () => {
    mockAuthUser = buildUser({ project_backoffice_redesign: 'internal' }, [
      'project_backoffice_redesign',
    ]);

    expect(renderIt()).toEqual({
      offered: true,
      tier: 'internal',
      optedIn: true,
      promptDue: false,
    });
  });

  it('reports an offered feature the user has not opted into', () => {
    mockAuthUser = buildUser({ project_backoffice_redesign: 'internal' }, []);

    expect(renderIt()).toEqual({
      offered: true,
      tier: 'internal',
      optedIn: false,
      promptDue: false,
    });
  });

  it('ignores a stored opt-in for a feature that is no longer offered', () => {
    mockAuthUser = buildUser({}, ['project_backoffice_redesign']);

    expect(renderIt()).toEqual({
      offered: false,
      tier: undefined,
      optedIn: false,
      promptDue: false,
    });
  });

  it('reports an invitation that is due for an offered feature', () => {
    mockAuthUser = buildUser(
      { project_backoffice_redesign: 'internal' },
      [],
      ['project_backoffice_redesign']
    );

    expect(renderIt().promptDue).toBe(true);
  });

  it('ignores a due invitation for a feature that is no longer offered', () => {
    mockAuthUser = buildUser({}, [], ['project_backoffice_redesign']);

    expect(renderIt().promptDue).toBe(false);
  });

  it('reports nothing when nobody is signed in', () => {
    mockAuthUser = undefined;

    expect(renderIt()).toEqual({
      offered: false,
      tier: undefined,
      optedIn: false,
      promptDue: false,
    });
  });
});
