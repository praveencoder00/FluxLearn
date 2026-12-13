import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ledConfigSimulator,
  wheatstoneSimulator,
  clipperClamperSimulator,
  multiplierSimulator,
  zenerSimulator,
  powerSupplySimulator,
} from './analogSimulator';
import {
  logicGateSimulator,
  transistorGateSimulator,
  solveKMap,
  universalGateSimulator,
} from './digitalSimulator';
import {
  waterLevelSimulator,
  streetLightSimulator,
  tempMonitorSimulator,
} from './miniProjectSimulator';

test('LED series config calculates current correctly and respects open switch', () => {
  const closed = ledConfigSimulator.evaluate({
    mode: 'leds-series',
    supplyVoltage: 9,
    r1: 250,
    r2: 250,
    ledVf: 2.0,
    switchClosed: true,
  });
  // (9 - 4) / 250 = 20 mA
  assert.equal(Math.round(closed.totalCurrentMa), 20);
  assert.equal(closed.led1On, true);
  assert.equal(closed.led2On, true);

  const open = ledConfigSimulator.evaluate({
    ...ledConfigSimulator.defaultInput,
    switchClosed: false,
  });
  assert.equal(open.totalCurrentMa, 0);
  assert.equal(open.led1On, false);
});

test('Batteries series doubles supply voltage while parallel holds voltage steady', () => {
  const series = ledConfigSimulator.evaluate({
    ...ledConfigSimulator.defaultInput,
    mode: 'batteries-series',
    supplyVoltage: 4.5,
  });
  const parallel = ledConfigSimulator.evaluate({
    ...ledConfigSimulator.defaultInput,
    mode: 'batteries-parallel',
    supplyVoltage: 4.5,
  });
  assert.equal(series.effectiveSupplyV, 9);
  assert.equal(parallel.effectiveSupplyV, 4.5);
});

test('Wheatstone bridge balances when R1/R2 == R3/R4 and detects directional polarity when unbalanced', () => {
  const balanced = wheatstoneSimulator.evaluate({
    supplyVoltage: 9,
    r1: 1000,
    r2: 1000,
    r3: 500,
    r4: 500,
    switchClosed: true,
  });
  assert.equal(balanced.isBalanced, true);
  assert.equal(balanced.ledAtoBOn, false);
  assert.equal(balanced.ledBtoAOn, false);

  // R1 smaller -> Node A voltage rises above Node B -> LED A->B ON
  const rightFlow = wheatstoneSimulator.evaluate({
    supplyVoltage: 9,
    r1: 200,
    r2: 1500,
    r3: 1500,
    r4: 200,
    switchClosed: true,
  });
  assert.equal(rightFlow.isBalanced, false);
  assert.equal(rightFlow.ledAtoBOn, true);
  assert.equal(rightFlow.ledBtoAOn, false);

  // Reverse -> LED B->A ON
  const leftFlow = wheatstoneSimulator.evaluate({
    supplyVoltage: 9,
    r1: 1500,
    r2: 200,
    r3: 200,
    r4: 1500,
    switchClosed: true,
  });
  assert.equal(leftFlow.ledAtoBOn, false);
  assert.equal(leftFlow.ledBtoAOn, true);
  assert.equal(leftFlow.isBelowLedThreshold, false);

  // Unbalanced but below LED forward voltage threshold Vf (1.6 V):
  // R1=R2=R3=1000, R4=2000 at 9V -> VA=4.50V, VB=6.00V -> |V_AB|=1.50V < 1.60V
  const belowVf = wheatstoneSimulator.evaluate({
    supplyVoltage: 9,
    r1: 1000,
    r2: 1000,
    r3: 1000,
    r4: 2000,
    switchClosed: true,
  });
  assert.equal(belowVf.isBalanced, false);
  assert.equal(belowVf.ledAtoBOn, false);
  assert.equal(belowVf.ledBtoAOn, false);
  assert.equal(belowVf.isBelowLedThreshold, true);
  assert.equal(belowVf.pendingLedDirection, 'B_TO_A');
  assert.ok(Math.abs(belowVf.voltageShortfallV - 0.1) < 0.001);
});

test('Clipper bounds peaks and clamper shifts DC level while preserving Vpp', () => {
  const shuntClip = clipperClamperSimulator.evaluate({
    mode: 'shunt-clipper',
    peakInputV: 8,
    biasVoltage: 0,
    diodeDropV: 0.7,
  });
  assert.ok(shuntClip.vOutMax <= 0.75);
  assert.ok(shuntClip.vOutMin < -7.5);

  const posClamp = clipperClamperSimulator.evaluate({
    mode: 'series-clamper',
    peakInputV: 8,
    biasVoltage: 0,
    diodeDropV: 0.7,
  });
  assert.ok(posClamp.dcShiftV > 6.5);
  assert.ok(posClamp.vOutMax > 14.5);
});

test('Voltage doubler and tripler step output DC above peak AC', () => {
  const doubler = multiplierSimulator.evaluate({
    mode: 'doubler',
    acPeakV: 10,
    capacitanceUf: 220,
    loadResistanceKOhm: 10,
  });
  const tripler = multiplierSimulator.evaluate({
    mode: 'tripler',
    acPeakV: 10,
    capacitanceUf: 220,
    loadResistanceKOhm: 10,
  });
  assert.ok(doubler.outputDcV > 16 && doubler.outputDcV < 20);
  assert.ok(tripler.outputDcV > 24 && tripler.outputDcV < 30);
});

test('Zener regulator locks output at Vz when input exceeds breakdown', () => {
  const reg = zenerSimulator.evaluate({
    inputVoltage: 12,
    seriesResistor: 220,
    zenerVoltage: 5.1,
    loadResistor: 1000,
  });
  assert.equal(reg.isRegulating, true);
  assert.equal(reg.outputVoltage, 5.1);
  assert.ok(reg.zenerCurrentMa > 0);
});

test('AC-to-DC 230V to 5V power supply regulates cleanly with 7805 and reduces ripple with larger C', () => {
  const smallCap = powerSupplySimulator.evaluate({
    ...powerSupplySimulator.defaultInput,
    filterCapacitorUf: 220,
  });
  const largeCap = powerSupplySimulator.evaluate({
    ...powerSupplySimulator.defaultInput,
    filterCapacitorUf: 2200,
  });
  assert.equal(largeCap.isRegulating, true);
  assert.equal(largeCap.regulatedOutV, 5.0);
  assert.ok(largeCap.rippleVpp < smallCap.rippleVpp);
});

test('Digital logic gates and universal gate synthesis match truth tables', () => {
  assert.equal(logicGateSimulator.evaluate({ gate: 'XOR', inputA: true, inputB: false }).output, true);
  assert.equal(logicGateSimulator.evaluate({ gate: 'XOR', inputA: true, inputB: true }).output, false);
  assert.equal(logicGateSimulator.evaluate({ gate: 'NAND', inputA: true, inputB: true }).output, false);
  assert.equal(logicGateSimulator.evaluate({ gate: 'NOT', inputA: true, inputB: false }).output, false);

  const orFromNand = universalGateSimulator.evaluate({
    universalType: 'NAND',
    targetFunction: 'OR',
    inputA: false,
    inputB: true,
  });
  assert.equal(orFromNand.output, true);
  assert.equal(orFromNand.gateCount, 3);

  const txNot = transistorGateSimulator.evaluate({
    ...transistorGateSimulator.defaultInput,
    gate: 'NOT',
    inputA: true,
  });
  assert.equal(txNot.outputHigh, false);
  assert.equal(txNot.q1Conducting, true);
});

test('K-map solver simplifies 2, 3, and 4 variable SOP and POS expressions', () => {
  // 2-variable: minterms 2, 3 (A=1, B=0/1) => A
  const k2 = solveKMap([0, 0, 1, 1], 2, 'SOP');
  assert.equal(k2.expression, 'A');

  // 3-variable: minterms 0, 2, 4, 6 (C=0) => C'
  const k3 = solveKMap([1, 0, 1, 0, 1, 0, 1, 0], 3, 'SOP');
  assert.equal(k3.expression, "C'");

  // 4-variable: all 1s => 1
  const k4All = solveKMap(Array(16).fill(1) as Array<0 | 1>, 4, 'SOP');
  assert.equal(k4All.expression, '1');

  // 2-variable POS: zeros at 0, 1 (A=0) => (A)
  const k2Pos = solveKMap([0, 0, 1, 1], 2, 'POS');
  assert.equal(k2Pos.expression, '(A)');
});

test('Mini projects respond accurately to water, light, and temperature thresholds', () => {
  const fullTank = waterLevelSimulator.evaluate({ waterLevelPercent: 95, supplyVoltage: 9, buzzerEnabled: true });
  assert.equal(fullTank.fullProbeSubmerged, true);
  assert.equal(fullTank.buzzerActive, true);

  const nightLight = streetLightSimulator.evaluate({ ambientLuxPercent: 5, thresholdResistorKOhm: 47, supplyVoltage: 9 });
  const dayLight = streetLightSimulator.evaluate({ ambientLuxPercent: 95, thresholdResistorKOhm: 47, supplyVoltage: 9 });
  assert.equal(nightLight.transistorOn, true);
  assert.equal(dayLight.transistorOn, false);

  const hot = tempMonitorSimulator.evaluate({ temperatureC: 65, alertThresholdC: 50, supplyVoltage: 5 });
  assert.equal(hot.overheatActive, true);
  assert.equal(hot.fanRunning, true);
});

test('Overvoltage and overcurrent trigger Tinkercad-style burst flags on LEDs, Zener, Regulator IC, and Logic IC', () => {
  const ledBurst = ledConfigSimulator.evaluate({
    mode: 'leds-series',
    supplyVoltage: 12,
    r1: 47,
    r2: 47,
    ledVf: 2.0,
    switchClosed: true,
  });
  assert.equal(ledBurst.led1Burst, true);
  assert.equal(ledBurst.led1On, false);
  assert.equal(ledBurst.status.level, 'danger');

  const zenerBurst = zenerSimulator.evaluate({
    inputVoltage: 18,
    seriesResistor: 100,
    zenerVoltage: 5.1,
    loadResistor: 2000,
  });
  assert.equal(zenerBurst.zenerBurst, true);
  assert.equal(zenerBurst.outputVoltage, 0);

  const psuIcBurst = powerSupplySimulator.evaluate({
    ...powerSupplySimulator.defaultInput,
    mainsRmsV: 250,
    transformerRatio: 22,
    loadResistorOhm: 50,
  });
  assert.equal(psuIcBurst.icBurst, true);
  assert.equal(psuIcBurst.regulatedOutV, 0);

  const gateIcBurst = logicGateSimulator.evaluate({
    gate: 'AND',
    inputA: true,
    inputB: true,
    vcc: 8.5,
  });
  assert.equal(gateIcBurst.icBurst, true);
  assert.equal(gateIcBurst.output, false);
});

