import { phasesData } from 'api/phases/__mocks__/_mockServer';
import { IPhaseData } from 'api/phases/types';

import {
  hasOfflineImport,
  isChannelOn,
  manualChannelsOn,
  offlineImports,
} from './channels';

const phaseWith = (
  channels: IPhaseData['attributes']['channels'],
  participation_method: IPhaseData['attributes']['participation_method'] = 'ideation'
) => ({
  ...phasesData[0],
  attributes: { ...phasesData[0].attributes, channels, participation_method },
});

describe('isChannelOn', () => {
  it('follows the phase setting', () => {
    expect(isChannelOn(phaseWith(['email']), 'email')).toBe(true);
    expect(isChannelOn(phaseWith(['email']), 'whatsapp')).toBe(false);
  });

  it('keeps online and phone always on', () => {
    expect(isChannelOn(phaseWith([]), 'online')).toBe(true);
    expect(isChannelOn(phaseWith([]), 'phone')).toBe(true);
  });

  it('counts every channel as on without the setting', () => {
    expect(isChannelOn(phaseWith(undefined), 'sms')).toBe(true);
  });
});

describe('manualChannelsOn', () => {
  it('lists the channels that are on, with phone always', () => {
    expect(manualChannelsOn(phaseWith(['paper', 'spreadsheet']))).toEqual([
      'paper',
      'phone',
    ]);
  });
});

describe('offlineImports', () => {
  it('offers scans while paper is on and a spreadsheet while it is on', () => {
    expect(offlineImports(phaseWith(['paper', 'spreadsheet']))).toEqual({
      scans: true,
      spreadsheet: true,
    });
    expect(offlineImports(phaseWith(['spreadsheet']))).toEqual({
      scans: false,
      spreadsheet: true,
    });
  });

  it('offers no scans where the method takes none', () => {
    expect(
      offlineImports(phaseWith(['paper'], 'community_monitor_survey')).scans
    ).toBe(false);
  });

  it('has nothing to import with paper and spreadsheet off', () => {
    expect(hasOfflineImport(phaseWith(['email']))).toBe(false);
    expect(hasOfflineImport(phaseWith(['paper']))).toBe(true);
  });
});
