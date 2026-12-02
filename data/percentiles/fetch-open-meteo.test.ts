import { test } from 'node:test';
import assert from 'node:assert/strict';
import { callWeight, toHours } from './fetch-open-meteo.ts';

test('weighted calls: more than 10 variables or 2 weeks counts as several calls', () => {
  assert.equal(callWeight(6, 7), 1);
  assert.equal(callWeight(20, 14), 2);
  assert.ok(callWeight(6, 365) > 26 && callWeight(6, 365) < 27); // one year of hourly data ≈ 26 calls
});

test('joins weather, waves and sea values by hour, keeping missing values null', () => {
  const weather = { hourly: { time: ['2016-01-01T00:00', '2016-01-01T01:00'], wind_speed_10m: [10, 12], wind_direction_10m: [90, 95], wind_gusts_10m: [20, 22], cloud_cover: [5, 6], pressure_msl: [1015, 1014], weather_code: [0, 1] } };
  const waves = { hourly: { time: ['2016-01-01T00:00'], wave_height: [0.5], wave_period: [5], wave_peak_period: [6] } };
  const sea = new Map([['2016-01-01T00:00:00.000Z', { sstC: 15.2, seaLevelM: 0.1, currentKmh: 0.3 }]]);
  const hours = toHours(weather, waves, sea);
  assert.equal(hours.length, 2);
  assert.deepEqual([hours[0].hsM, hours[0].sstC, hours[0].peakPeriodS], [0.5, 15.2, 6]);
  assert.deepEqual([hours[1].hsM, hours[1].sstC], [null, null]);
});

test('an hour with missing weather is dropped, not filled', () => {
  const weather = { hourly: { time: ['2016-01-01T00:00'], wind_speed_10m: [null], wind_direction_10m: [90], wind_gusts_10m: [20], cloud_cover: [5], pressure_msl: [1015], weather_code: [0] } };
  assert.equal(toHours(weather, { hourly: { time: [] } }, new Map()).length, 0);
});
