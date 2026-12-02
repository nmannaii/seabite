import { cellIdFor, thermalSuitability, waveEnergyKwPerM, windComponents } from './factors.ts';

describe('factors', () => {
  it('splits wind into onshore and offshore (14 §2.5)', () => {
    expect(windComponents(20, 90, 90)).toEqual({ onshore: 20, offshore: 0 });
    expect(windComponents(20, 270, 90).offshore).toBeCloseTo(20, 6);
    expect(windComponents(20, 135, 90).onshore).toBeCloseTo(14.1421, 4);
  });

  it('wave energy flux (14 §2.6)', () => {
    expect(waveEnergyKwPerM(1, 8)).toBeCloseTo(3.9248, 3);
    expect(waveEnergyKwPerM(2, 10)).toBeCloseTo(19.6242, 3);
  });

  it('thermal envelope is a trapezoid (14 §2.1)', () => {
    const env = { min: 10, prefMin: 14, prefMax: 22, max: 27 };
    expect(thermalSuitability(12, env)).toBeCloseTo(0.5, 6);
    expect(thermalSuitability(18, env)).toBe(1);
    expect(thermalSuitability(24.5, env)).toBeCloseTo(0.5, 6);
    expect(thermalSuitability(9, env)).toBe(0);
    expect(thermalSuitability(27, env)).toBe(0);
  });

  it('names the 0.1° forecast cell by its centre', () => {
    expect(cellIdFor(36.87, 11.03)).toBe('36.85_11.05');
    expect(cellIdFor(36.8, 11.0)).toBe('36.85_11.05');
  });
});
