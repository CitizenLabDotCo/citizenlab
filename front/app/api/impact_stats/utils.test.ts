import { HttpError } from 'utils/cl-react-query/fetcher';

import { getRefetchDelay, toImpactStatsProblem } from './utils';

describe('toImpactStatsProblem', () => {
  it('reads a bare string body as not found', () => {
    expect(toImpactStatsProblem("Couldn't find Project")).toBe('not_found');
  });

  it('reads the feature being off', () => {
    expect(
      toImpactStatsProblem({
        errors: { base: [{ error: 'themed_widgets_disabled' }] },
      })
    ).toBe('feature_off');
  });

  it('reads a body that is not JSON by its status', () => {
    expect(toImpactStatsProblem(new HttpError('No JSON', 404))).toBe(
      'not_found'
    );
    expect(toImpactStatsProblem(new HttpError('No JSON', 401))).toBe(
      'feature_off'
    );
    expect(toImpactStatsProblem(new HttpError('No JSON', 500))).toBe('failed');
  });

  it('reads anything else as failed', () => {
    expect(
      toImpactStatsProblem({ errors: { scope_type: [{ error: 'inclusion' }] } })
    ).toBe('failed');
    expect(toImpactStatsProblem(new Error('Gateway timeout'))).toBe('failed');
    expect(toImpactStatsProblem(undefined)).toBe('failed');
  });
});

describe('getRefetchDelay', () => {
  const counts = (dataUpdateCount: number, errorUpdateCount = 0) => ({
    dataUpdateCount,
    errorUpdateCount,
  });

  it('asks again while the figures are being counted, at most twice', () => {
    expect(getRefetchDelay({ refreshing: true, ...counts(1) })).toBe(5000);
    expect(getRefetchDelay({ refreshing: true, ...counts(2) })).toBe(5000);
    expect(getRefetchDelay({ refreshing: true, ...counts(3) })).toBe(false);
  });

  it('counts failed asks, so a failing endpoint is not asked forever', () => {
    expect(getRefetchDelay({ refreshing: true, ...counts(1, 1) })).toBe(5000);
    expect(getRefetchDelay({ refreshing: true, ...counts(1, 2) })).toBe(false);
  });

  it('does not ask again for fresh figures', () => {
    expect(getRefetchDelay({ refreshing: false, ...counts(1) })).toBe(false);
    expect(getRefetchDelay({ refreshing: undefined, ...counts(0) })).toBe(
      false
    );
  });
});
