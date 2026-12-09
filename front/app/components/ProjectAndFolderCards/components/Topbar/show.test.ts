import { areasData } from 'api/areas/__mocks__/useAreas';
import { globalTopicsData } from 'api/global_topics/__mocks__/useGlobalTopics';

import { getShowFilters, getShowFiltersLabel } from './show';

describe('getShowFiltersLabel', () => {
  it('shows the label if there are topics', () => {
    expect(getShowFiltersLabel(globalTopicsData, [])).toBe(true);
  });

  it('shows the label if there are areas', () => {
    expect(getShowFiltersLabel([], areasData)).toBe(true);
  });

  it('does not show the label if there are no topics and no areas', () => {
    expect(getShowFiltersLabel([], [])).toBe(false);
    expect(getShowFiltersLabel(undefined, undefined)).toBe(false);
  });
});

describe('getShowFilters', () => {
  describe('desktop', () => {
    it('shows filters if there are admin publications', () => {
      const result = getShowFilters({
        isSmallerThanPhone: false,
        hasPublications: true,
        statusCounts: { all: 2, published: 2 },
        selectedTopics: [],
        selectedAreas: [],
      });

      expect(result).toBe(true);
    });

    it('does not show filters if there are no admin publications', () => {
      const result = getShowFilters({
        isSmallerThanPhone: false,
        hasPublications: false,
        statusCounts: { all: 0 },
        selectedTopics: [],
        selectedAreas: [],
      });

      expect(result).toBe(false);
    });

    it('always shows filters if any topics or areas selected', () => {
      const result1 = getShowFilters({
        isSmallerThanPhone: false,
        hasPublications: true,
        statusCounts: { all: 2, published: 2 },
        selectedTopics: ['test'],
        selectedAreas: [],
      });

      expect(result1).toBe(true);

      const result2 = getShowFilters({
        isSmallerThanPhone: false,
        hasPublications: false,
        statusCounts: { all: 0 },
        selectedTopics: ['test'],
        selectedAreas: [],
      });

      expect(result2).toBe(true);
    });
  });

  describe('phone', () => {
    it('shows filters if current tab has admin publications', () => {
      const result = getShowFilters({
        isSmallerThanPhone: true,
        hasPublications: true,
        statusCounts: { all: 2, published: 2 },
        selectedTopics: [],
        selectedAreas: [],
      });

      expect(result).toBe(true);
    });

    it('does not show filters if current tab no admin publications', () => {
      const result = getShowFilters({
        isSmallerThanPhone: true,
        hasPublications: false,
        statusCounts: { all: 2, published: 2 },
        selectedTopics: [],
        selectedAreas: [],
      });

      expect(result).toBe(false);
    });

    it('always shows filters if any topics or areas selected', () => {
      const result1 = getShowFilters({
        isSmallerThanPhone: true,
        hasPublications: true,
        statusCounts: { all: 2, published: 2 },
        selectedTopics: ['test'],
        selectedAreas: [],
      });

      expect(result1).toBe(true);

      const result2 = getShowFilters({
        isSmallerThanPhone: true,
        hasPublications: false,
        statusCounts: { all: 2, published: 2 },
        selectedTopics: ['test'],
        selectedAreas: [],
      });

      expect(result2).toBe(true);
    });
  });
});
