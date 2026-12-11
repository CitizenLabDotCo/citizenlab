import messages from './messages';
import suggestionsFor, { largestTagId } from './suggestions';

describe('largestTagId', () => {
  it('picks the tag on the most inputs', () => {
    expect(largestTagId({ a: 2, b: 7, c: 5 })).toBe('b');
  });

  it('has none without tagged inputs', () => {
    expect(largestTagId(undefined)).toBeUndefined();
    expect(largestTagId({})).toBeUndefined();
    expect(largestTagId({ a: 0 })).toBeUndefined();
  });
});

describe('suggestionsFor', () => {
  it("asks about the phase's largest tag", () => {
    expect(
      suggestionsFor({ inputTerm: 'idea', selectedCount: 0, topTag: 'Parks' })
    ).toEqual([
      messages.suggestionAboutTag,
      messages.suggestionWho,
      messages.suggestionSummary2,
    ]);
  });

  it('asks what people want most when nothing is tagged', () => {
    expect(suggestionsFor({ inputTerm: 'idea', selectedCount: 0 })).toEqual([
      messages.suggestionWantMost,
      messages.suggestionWho,
      messages.suggestionSummary2,
    ]);
  });

  it("asks about a survey's largest tag", () => {
    expect(
      suggestionsFor({ inputTerm: 'response', selectedCount: 0, topTag: 'X' })
    ).toEqual([
      messages.suggestionSurveySummary,
      messages.suggestionAboutTag,
      messages.suggestionSurveyWho,
    ]);
  });

  it('asks about the ticked rows', () => {
    expect(
      suggestionsFor({ inputTerm: 'idea', selectedCount: 3, topTag: 'Parks' })
    ).toEqual([
      messages.suggestionSelectedSummary,
      messages.suggestionSelectedAsk,
      messages.suggestionSelectedWho,
    ]);
  });
});
