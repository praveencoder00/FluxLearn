import assert from 'node:assert/strict';
import { solveSandboxCircuit } from './circuitSolver';
import { SANDBOX_TEMPLATES } from './templates';

function runTests() {
  // 1. 9V Battery + 330 Ohm Resistor + Green LED template (~20 mA, lit, no burst)
  const ledTpl = SANDBOX_TEMPLATES.find((t) => t.id === 'led-resistor-basic')!;
  const ledRes = solveSandboxCircuit(ledTpl.circuit);
  const ledState = ledRes.components['led1'];
  assert.equal(ledState.active, true, 'LED should be ON');
  assert.equal(ledState.burst, false, 'LED should not burst with 330 Ohm resistor');
  assert.ok(
    ledState.currentMa > 17 && ledState.currentMa < 24,
    `Expected ~20 mA through LED, got ${ledState.currentMa.toFixed(2)} mA`
  );
  assert.ok(
    ledRes.components['dmm1'].voltageAcross > 2.0 && ledRes.components['dmm1'].voltageAcross < 2.8,
    `Expected ~2.5V across LED on DMM, got ${ledRes.components['dmm1'].voltageAcross.toFixed(2)} V`
  );

  // 2. Direct 9V battery across LED without resistor should BURST!
  const burstRes = solveSandboxCircuit({
    components: [
      { id: 'b1', type: 'battery-9v', label: 'BAT1', x: 100, y: 100, rotation: 0, props: { voltage: 9 } },
      { id: 'l1', type: 'led', label: 'LED1', x: 240, y: 100, rotation: 0, props: { ledColor: 'red' } },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'b1', fromPinId: 'pos', toComponentId: 'l1', toPinId: 'anode', color: '#ef4444' },
      { id: 'w2', fromComponentId: 'l1', fromPinId: 'cathode', toComponentId: 'b1', toPinId: 'neg', color: '#334155' },
    ],
  });
  assert.equal(burstRes.components['l1'].burst, true, 'Unprotected LED on 9V must burst');

  // 3. Zener 5.1V Regulator template should clamp output near ~5.2V
  const zenerTpl = SANDBOX_TEMPLATES.find((t) => t.id === 'zener-sandbox')!;
  const zenerRes = solveSandboxCircuit(zenerTpl.circuit);
  const vOut = zenerRes.components['dmm1'].voltageAcross;
  assert.ok(vOut > 5.0 && vOut < 5.5, `Expected Zener Vout ~5.2V, got ${vOut.toFixed(2)} V`);

  // 4. Digital AND Gate template: 1 AND 1 -> LED ON; 1 AND 0 -> LED OFF
  const andTpl = SANDBOX_TEMPLATES.find((t) => t.id === 'digital-logic-gate')!;
  const andHigh = solveSandboxCircuit(andTpl.circuit);
  assert.equal(andHigh.components['g1'].logicHigh, true, 'AND(1,1) must be HIGH');
  assert.equal(andHigh.components['led1'].active, true, 'LED driven by AND(1,1) must be ON');

  const andLowCircuit = {
    ...andTpl.circuit,
    components: andTpl.circuit.components.map((c) =>
      c.id === 'inB' ? { ...c, props: { ...c.props, logicHigh: false } } : c
    ),
  };
  const andLow = solveSandboxCircuit(andLowCircuit);
  assert.equal(andLow.components['g1'].logicHigh, false, 'AND(1,0) must be LOW');
  assert.equal(andLow.components['led1'].active, false, 'LED driven by AND(1,0) must be OFF');

  // 5. Automatic LDR Night Lamp: dark (15%) -> ON, bright (95%) -> OFF
  const ldrTpl = SANDBOX_TEMPLATES.find((t) => t.id === 'mini-street-light')!;
  const darkRes = solveSandboxCircuit(ldrTpl.circuit);
  assert.equal(darkRes.components['led1'].active, true, 'Night lamp should turn ON in the dark');

  const brightCircuit = {
    ...ldrTpl.circuit,
    components: ldrTpl.circuit.components.map((c) =>
      c.id === 'ldr1' ? { ...c, props: { ...c.props, lightLevel: 95 } } : c
    ),
  };
  const brightRes = solveSandboxCircuit(brightCircuit);
  assert.equal(brightRes.components['led1'].active, false, 'Night lamp should turn OFF in bright light');

  // 6. DC Motor template spins when button is closed
  const motorTpl = SANDBOX_TEMPLATES.find((t) => t.id === 'mini-motor-switch')!;
  const motorRes = solveSandboxCircuit(motorTpl.circuit);
  assert.ok((motorRes.components['m1'].rpm ?? 0) > 5000, 'DC motor should spin when powered');

  console.log('All sandbox MNA circuit solver tests passed!');
}

runTests();
