import { explain } from './explain.ts';

describe('explain', () => {
  it('top 3 positive reasons then the main negative one, as translation keys', () => {
    expect(explain({ temp: 0.6, dawn: 0.3, windOn: 0.1, cur: -0.2, moon: 0 })).toEqual([
      'why.temp.up', 'why.dawn.up', 'why.windOn.up', 'why.cur.down',
    ]);
  });

  it('ignores contributions too small to mention', () => {
    expect(explain({ temp: 0.01, cloud: -0.02 })).toEqual([]);
  });
});
