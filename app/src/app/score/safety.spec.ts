import type { Hour } from './model.ts';
import { dangerAt, dangerFromMembers, dangerLevel } from './safety.ts';

function h(over: Partial<Hour> = {}): Hour {
  return {
    time: '2026-06-21T11:00:00Z', windKmh: 10, gustKmh: 15, windFromDeg: 90, cloudPct: 20, pressureHpa: 1015, weatherCode: 0,
    hsM: 0.5, periodS: 6, peakPeriodS: 7, sstC: 20, currentKmh: 0.5, seaLevelM: 0, ...over,
  };
}

describe('safety (CLAUDE.md fixed limits)', () => {
  it('gusts', () => {
    expect(dangerAt(h({ gustKmh: 46 }), 'beach').causes).toEqual(['gust']);
    expect(dangerAt(h({ gustKmh: 45 }), 'beach').dangerous).toBe(false);
  });

  it('waves depend on the structure', () => {
    expect(dangerAt(h({ hsM: 1.9 }), 'rocks').causes).toEqual(['waves']);
    expect(dangerAt(h({ hsM: 1.2, peakPeriodS: 10 }), 'pier').dangerous).toBe(true);
    expect(dangerAt(h({ hsM: 1.2, peakPeriodS: 9 }), 'pier').dangerous).toBe(false);
    expect(dangerAt(h({ hsM: 2.0 }), 'beach').dangerous).toBe(false);
    expect(dangerAt(h({ hsM: 2.6 }), 'beach').causes).toEqual(['waves']);
  });

  it('missing wave data is not counted as safe or dangerous waves', () => {
    expect(dangerAt(h({ hsM: null, peakPeriodS: null }), 'rocks').dangerous).toBe(false);
  });

  it('thunderstorm', () => {
    expect(dangerAt(h({ weatherCode: 95 }), 'beach').causes).toEqual(['storm']);
    expect(dangerAt(h({ weatherCode: 99, gustKmh: 60 }), 'beach').causes).toEqual(['gust', 'storm']);
  });

  it('counts ensemble members', () => {
    expect(dangerFromMembers([h({ gustKmh: 50 }), h(), h({ weatherCode: 96 })], 'beach')).toEqual({ hit: 2, total: 3 });
  });

  it('danger level from the share of members (14 §5.3)', () => {
    expect(dangerLevel({ hit: 7, total: 10 })).toBe('danger');
    expect(dangerLevel({ hit: 3, total: 10 })).toBe('danger');
    expect(dangerLevel({ hit: 2, total: 10 })).toBe('caution');
    expect(dangerLevel({ hit: 1, total: 10 })).toBe('caution');
    expect(dangerLevel({ hit: 0, total: 51 })).toBe('none');
  });
});
