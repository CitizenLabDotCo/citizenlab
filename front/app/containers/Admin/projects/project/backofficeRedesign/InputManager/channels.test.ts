import { phasesData } from 'api/phases/__mocks__/_mockServer';
import { IPhaseData } from 'api/phases/types';

import { isChannelOn } from './channels';

const phaseWith = (channels: IPhaseData['attributes']['channels']) => ({
  ...phasesData[0],
  attributes: { ...phasesData[0].attributes, channels },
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
