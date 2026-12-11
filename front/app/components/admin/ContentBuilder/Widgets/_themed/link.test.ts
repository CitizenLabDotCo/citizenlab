import { isSafeUrl, toLinkTarget } from './link';

describe('isSafeUrl', () => {
  it('accepts web and mail addresses', () => {
    expect(isSafeUrl('https://example.org/report')).toBe(true);
    expect(isSafeUrl('http://example.org')).toBe(true);
    expect(isSafeUrl('mailto:mayor@example.org')).toBe(true);
  });

  it('rejects other schemes, even with a web address inside', () => {
    expect(isSafeUrl('javascript:alert(1)//http://example.org')).toBe(false);
    expect(isSafeUrl('example.org')).toBe(false);
    expect(isSafeUrl('/projects/park')).toBe(false);
    expect(isSafeUrl('https://exa mple.org')).toBe(false);
  });
});

describe('toLinkTarget', () => {
  const host = 'city.example.org';

  it('opens a page of this platform through the router, without its locale', () => {
    expect(
      toLinkTarget('https://city.example.org/en/projects/park?tab=1#top', host)
    ).toEqual({ internal: true, path: '/projects/park?tab=1#top' });
  });

  it('compares the host, so an address that only contains it is elsewhere', () => {
    expect(
      toLinkTarget('https://evil.org/?next=city.example.org', host)
    ).toEqual({
      internal: false,
      url: 'https://evil.org/?next=city.example.org',
    });
  });

  it('keeps a mail address as it is', () => {
    expect(toLinkTarget(' mailto:mayor@example.org ', host)).toEqual({
      internal: false,
      url: 'mailto:mayor@example.org',
    });
  });

  it('gives no link for an empty or unsafe address', () => {
    expect(toLinkTarget(undefined, host)).toBeNull();
    expect(toLinkTarget('', host)).toBeNull();
    expect(toLinkTarget('javascript:alert(1)', host)).toBeNull();
  });
});
