import { splitAfterIds } from './CodeRow';

describe('splitAfterIds', () => {
  it('splits just after each id placeholder', () => {
    expect(splitAfterIds('{{gv:projects/<id>/phases/<id>/ideas}}')).toEqual([
      '{{gv:projects/<id>',
      '/phases/<id>',
      '/ideas}}',
    ]);
  });

  it('leaves no empty part when the code ends with an id', () => {
    expect(splitAfterIds('projects/<id>')).toEqual(['projects/<id>']);
  });

  it('keeps a code without ids whole', () => {
    expect(splitAfterIds('{{gv:participants}}')).toEqual([
      '{{gv:participants}}',
    ]);
  });
});
