import test from 'node:test';
import assert from 'node:assert/strict';
import { getResistorColorCode, parseResistanceOhms } from './resistorColorCode';

test('parseResistanceOhms handles Ω, kΩ, MΩ, decimals, and commas', () => {
  assert.equal(parseResistanceOhms('330 Ω'), 330);
  assert.equal(parseResistanceOhms('10 kΩ'), 10000);
  assert.equal(parseResistanceOhms('1.2 kΩ'), 1200);
  assert.equal(parseResistanceOhms('1,500 Ω'), 1500);
  assert.equal(parseResistanceOhms('2.2 MΩ'), 2_200_000);
  assert.equal(parseResistanceOhms('47 Ω', 470), 470);
});

test('getResistorColorCode returns exact IEC 60062 4-band colors for common resistors', () => {
  const names = (ohms: number) => getResistorColorCode(ohms).bands.map((b) => b.name);

  assert.deepEqual(names(47), ['Yellow', 'Violet', 'Black', 'Gold (±5%)']);
  assert.deepEqual(names(100), ['Brown', 'Black', 'Brown', 'Gold (±5%)']);
  assert.deepEqual(names(220), ['Red', 'Red', 'Brown', 'Gold (±5%)']);
  assert.deepEqual(names(330), ['Orange', 'Orange', 'Brown', 'Gold (±5%)']);
  assert.deepEqual(names(470), ['Yellow', 'Violet', 'Brown', 'Gold (±5%)']);
  assert.deepEqual(names(500), ['Green', 'Black', 'Brown', 'Gold (±5%)']);
  assert.deepEqual(names(1000), ['Brown', 'Black', 'Red', 'Gold (±5%)']);
  assert.deepEqual(names(2200), ['Red', 'Red', 'Red', 'Gold (±5%)']);
  assert.deepEqual(names(10000), ['Brown', 'Black', 'Orange', 'Gold (±5%)']);
  assert.deepEqual(names(4.7), ['Yellow', 'Violet', 'Gold', 'Gold (±5%)']);
});
