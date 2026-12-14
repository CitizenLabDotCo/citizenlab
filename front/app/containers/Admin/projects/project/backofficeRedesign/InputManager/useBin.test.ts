import { renderHook } from 'utils/testUtils/rtl';

import useBin from './useBin';

let mockMethod: string;
let mockPhaseMethods: string[];

jest.mock('utils/router', () => ({
  ...jest.requireActual('utils/router'),
  useParams: () => ({ projectId: 'project', phaseId: 'phase' }),
}));
jest.mock('hooks/useFeatureFlag', () => () => true);
jest.mock('api/phases/usePhase', () => () => ({
  data: { data: { attributes: { participation_method: mockMethod } } },
}));
jest.mock('api/phases/usePhases', () => () => ({
  data: {
    data: mockPhaseMethods.map((method) => ({
      attributes: { participation_method: method },
    })),
  },
}));

describe('useBin', () => {
  it('bins ideas and proposals, but not voting options or statements', () => {
    mockPhaseMethods = [];
    const canBinIn = (method: string) => {
      mockMethod = method;
      return renderHook(() => useBin()).result.current.canBin;
    };

    expect(canBinIn('ideation')).toBe(true);
    expect(canBinIn('proposals')).toBe(true);
    expect(canBinIn('voting')).toBe(false);
    expect(canBinIn('common_ground')).toBe(false);
  });

  it('says ideas also in a voting phase are deleted at once', () => {
    mockMethod = 'ideation';
    mockPhaseMethods = ['ideation', 'voting'];
    const { result } = renderHook(() => useBin());

    expect(result.current.binExplanation(2)).toBe(
      'They move to Deleted with their comments and reactions. You can restore them there for 30 days. Any that are also in a voting phase are deleted permanently, with their votes.'
    );
  });

  it('leaves the voting note out without a voting phase', () => {
    mockMethod = 'ideation';
    mockPhaseMethods = ['ideation'];
    const { result } = renderHook(() => useBin());

    expect(result.current.binExplanation(1)).toBe(
      'It moves to Deleted with its comments and reactions. You can restore it there for 30 days.'
    );
  });
});
