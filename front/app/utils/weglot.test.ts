import { captureMessage } from '@sentry/react';

import { reportMissingWeglotLanguages } from './weglot';

const mockSetFingerprint = jest.fn();
jest.mock('@sentry/react', () => ({
  captureMessage: jest.fn(),
  withScope: (callback: (scope: unknown) => void) =>
    callback({
      setLevel: jest.fn(),
      setTags: jest.fn(),
      setContext: jest.fn(),
      setFingerprint: mockSetFingerprint,
    }),
}));

describe('reportMissingWeglotLanguages', () => {
  it('reports once, under one fingerprint', () => {
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    const message =
      'Weglot initialized but offered no languages to the navbar switcher';

    reportMissingWeglotLanguages();
    reportMissingWeglotLanguages();

    expect(captureMessage).toHaveBeenCalledTimes(1);
    expect(captureMessage).toHaveBeenCalledWith(message);
    expect(mockSetFingerprint).toHaveBeenCalledWith([message]);
  });
});
