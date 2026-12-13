import { CircuitDefinition } from '../core/models/circuit';

export const ANALOG_CIRCUITS: CircuitDefinition[] = [
  {
    id: 'led-resistor-calculator',
    slug: 'led-resistor-calculator',
    route: '/analog/led-resistor-calculator',
    category: 'analog',
    title: 'LED & Resistor Configurations',
    shortDescription:
      'Experiment with LEDs, resistors, and batteries in series and parallel to master Ohm’s law, voltage division, and safe current limiting.',
    difficulty: 'Beginner',
    estimatedMinutes: 15,
    previewKind: 'led-config',
    understand: {
      whatItIs:
        'A foundational DC circuit workbench comparing how LEDs, resistors, and voltage sources behave when wired in series versus parallel.',
      whyUsed:
        'Every real electronics project starts with powering indicators safely and combining resistors or cells to reach exact voltages and currents without burning out components.',
      howItWorksSteps: [
        {
          title: 'Why an LED Always Needs a Series Resistor',
          summary: 'LEDs drop a nearly fixed forward voltage and have very low internal resistance once conducting.',
          detail:
            'Once the supply voltage exceeds an LED’s forward voltage (typically 2.0 V for red/amber or 3.0 V for blue/white), current surges exponentially. A series resistor absorbs the excess voltage and caps current safely around 10–20 mA.',
        },
        {
          title: 'Series vs. Parallel LEDs',
          summary: 'Series LEDs share the same current and add their forward voltages; parallel LEDs share the supply voltage and split current.',
          detail:
            'Connecting two 2.0 V LEDs in series requires at least 4.0 V to light both, with identical current through each. In parallel, each branch needs its own current-limiting resistor so small manufacturing differences do not cause one LED to hog current.',
        },
        {
          title: 'Series vs. Parallel Resistors & Batteries',
          summary: 'Series resistors add directly (R1 + R2); parallel resistors reduce total resistance. Series batteries add voltage; parallel batteries increase current capacity.',
          detail:
            'Two identical resistors in parallel halve the resistance and double the current drawn from the source. Two 4.5 V batteries in series deliver 9.0 V, whereas in parallel they stay at 4.5 V while sharing load current equally.',
        },
      ],
      applications: [
        'Power and status indicator panels on consumer hardware',
        'Battery pack design for laptops, EVs, and handheld devices',
        'Custom resistance networks when standard E12 resistor values are unavailable',
      ],
      keyConcepts: [
        { term: 'Ohm’s Law (V = I · R)', definition: 'Voltage across a resistor equals current multiplied by resistance.' },
        { term: 'Forward Voltage (Vf)', definition: 'Minimum voltage drop required across an LED before it conducts and emits light.' },
        { term: 'Kirchhoff’s Voltage Law (KVL)', definition: 'The sum of all voltage drops around any closed loop equals the source voltage.' },
      ],
    },
    construct: {
      components: [
        { id: 'bat', name: 'DC Battery Pack', symbol: 'battery', typicalValue: '9 V (or 2 × 4.5 V)', role: 'Provides electrical potential difference to drive current.' },
        { id: 'r1', name: 'Current-Limiting Resistor R1', symbol: 'resistor', typicalValue: '330 Ω, ¼ W', role: 'Drops excess supply voltage and caps LED current safely.' },
        { id: 'led1', name: 'Light Emitting Diode (LED)', symbol: 'led', typicalValue: 'Vf ≈ 2.0 V, 20 mA max', role: 'Emits visible light when forward biased above Vf.' },
        { id: 'sw', name: 'SPST Control Switch', symbol: 'switch', typicalValue: 'Toggle / Tactile', role: 'Opens or closes the conductive loop to control power.' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Identify LED Polarity',
          instruction: 'Locate the longer leg (Anode, +) and the shorter leg next to the flat casing edge (Cathode, −).',
          connectionNote: 'The anode must face the positive rail; reversing the LED blocks current.',
        },
        {
          stepNumber: 2,
          title: 'Place the Series Limiting Resistor',
          instruction: 'Connect R1 between the positive battery terminal (through the switch) and the LED anode.',
          connectionNote: 'Order in a single series loop does not change current, but placing R1 before the LED keeps probing consistent.',
        },
        {
          stepNumber: 3,
          title: 'Complete the Return Path to Ground',
          instruction: 'Connect the LED cathode (or second series LED cathode) back to the battery negative terminal.',
          connectionNote: 'For parallel LEDs, wire a dedicated resistor in each branch before joining at the common negative bus.',
        },
      ],
      calculations: [
        {
          id: 'calc-led-series',
          title: 'Selecting a Series Resistor for Two LEDs in Series',
          given: [
            { label: 'Supply Voltage (Vs)', value: '9.0 V' },
            { label: 'LED Forward Voltage (Vf)', value: '2.0 V each (2 × 2.0 V = 4.0 V)' },
            { label: 'Target Safe Current (I)', value: '15 mA (0.015 A)' },
          ],
          required: 'Series resistance R (Ω)',
          formula: 'R = (Vs − 2 · Vf) / I',
          substitution: 'R = (9.0 V − 4.0 V) / 0.015 A = 5.0 V / 0.015 A',
          result: '333.3 Ω → Choose standard 330 Ω resistor',
          rationale:
            '330 Ω is the closest standard E12 value, yielding 15.15 mA—well within the 20 mA LED limit while giving strong brightness.',
        },
        {
          id: 'calc-r-parallel',
          title: 'Equivalent Resistance of Two Parallel Resistors',
          given: [
            { label: 'Resistor R1', value: '330 Ω' },
            { label: 'Resistor R2', value: '660 Ω' },
          ],
          required: 'Equivalent parallel resistance Req (Ω)',
          formula: 'Req = (R1 × R2) / (R1 + R2)',
          substitution: 'Req = (330 × 660) / (330 + 660) = 217,800 / 990',
          result: '220 Ω',
          rationale:
            'Parallel paths always yield a lower equivalent resistance than the smallest individual branch resistor.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'led-q1',
          type: 'what-if',
          prompt: 'If you double the resistance R1 from 330 Ω to 660 Ω in a 9 V single-LED circuit, what happens to the LED current?',
          options: [
            'Current drops to roughly half and the LED appears dimmer',
            'Current doubles and the LED burns brighter',
            'LED forward voltage doubles to 4.0 V',
            'Current stops completely because 660 Ω blocks DC',
          ],
          correctIndex: 0,
          explanation: 'Since I = (Vs − Vf) / R, doubling R halves the current while Vf remains close to 2.0 V.',
          expectedOutcome: 'Current falls from ~21 mA to ~10.6 mA with noticeably softer illumination.',
        },
        {
          id: 'led-q2',
          type: 'conceptual',
          prompt: 'Why is connecting two 1.5 V batteries in series useful when powering a 2.0 V red LED?',
          options: [
            'Series batteries add voltages (3.0 V), exceeding the 2.0 V forward voltage threshold',
            'Series batteries lower voltage so the LED does not overheat',
            'Parallel batteries double voltage to 3.0 V instead',
            'Batteries in series eliminate the need for any resistor',
          ],
          correctIndex: 0,
          explanation: 'A single 1.5 V cell cannot overcome a 2.0 V LED junction barrier; two in series supply 3.0 V.',
          expectedOutcome: 'With two cells in series, V_effective reaches 3.0 V and the LED illuminates cleanly.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'What happens in "Two LEDs in Series" if you lower the supply voltage to 3.5 V?',
          hint: 'Compare 3.5 V against the combined forward voltage of two 2.0 V LEDs.',
          answer: 'Both LEDs turn OFF because 3.5 V is less than the combined 4.0 V forward voltage required to conduct.',
        },
        {
          question: 'Why should parallel LEDs each have their own resistor instead of sharing a single resistor?',
          hint: 'Think about tiny differences in Vf between two physical LEDs.',
          answer: 'With one shared resistor, the LED with a slightly lower Vf draws disproportionately more current, causing uneven brightness or thermal runaway.',
        },
      ],
    },
  },
  {
    id: 'wheatstone-bridge',
    slug: 'wheatstone-bridge',
    route: '/analog/wheatstone-bridge',
    category: 'analog',
    title: 'Wheatstone Bridge',
    shortDescription:
      'Balance four resistive arms and observe opposite-polarity center LEDs reveal voltage imbalance and current direction.',
    difficulty: 'Foundational',
    estimatedMinutes: 18,
    previewKind: 'wheatstone',
    understand: {
      whatItIs:
        'A diamond-shaped bridge of two parallel voltage dividers used to measure unknown resistances or detect tiny sensor changes with high sensitivity.',
      whyUsed:
        'Instead of measuring absolute voltage, a bridge detects zero difference (null balance) between two midpoints—making it ideal for strain gauges, thermistors, and precision ohmmeters.',
      howItWorksSteps: [
        {
          title: 'Two Side-by-Side Voltage Dividers',
          summary: 'Left arm (R1, R2) sets Node A voltage; right arm (R3, R4) sets Node B voltage.',
          detail:
            'Node A sits at Vs · R2 / (R1 + R2) and Node B sits at Vs · R4 / (R3 + R4). Both nodes are referenced to the same supply and ground rails.',
        },
        {
          title: 'The Null Balance Condition',
          summary: 'When R1 / R2 = R3 / R4, Node A and Node B have identical voltages.',
          detail:
            'Because V_A − V_B = 0 V, zero current flows across the center bridge branch regardless of supply voltage. Both opposite-polarity indicator LEDs stay completely OFF.',
        },
        {
          title: 'Opposite-Polarity LEDs Reveal Imbalance Direction',
          summary: 'Two anti-parallel LEDs replace a delicate galvanometer needle.',
          detail:
            'When V_A > V_B (by more than ~1.6 V), conventional current flows left-to-right (A → B) and illuminates LED 1. When V_B > V_A, current reverses (B → A) and illuminates LED 2.',
        },
      ],
      applications: [
        'Load cells and digital weighing scales using strain gauges',
        'Precision resistance measurement in laboratory bridges',
        'Temperature sensing with RTDs and industrial pressure transducers',
      ],
      keyConcepts: [
        { term: 'Bridge Balance Equation', definition: 'R1 / R2 = R3 / R4, or equivalently R1 · R4 = R2 · R3.' },
        { term: 'Null Detection', definition: 'Determining balance by confirming zero potential difference across the detector branch.' },
        { term: 'Anti-Parallel LEDs', definition: 'Two LEDs wired in parallel with opposite polarity so each responds to only one direction of current.' },
      ],
    },
    construct: {
      components: [
        { id: 'r1-r4', name: 'Four Bridge Resistors (R1–R4)', symbol: 'resistor', typicalValue: '1 kΩ nominal / adjustable', role: 'Form the two matched voltage-divider legs of the bridge.' },
        { id: 'led-ab', name: 'Indicator LED 1 (A → B)', symbol: 'led', typicalValue: 'Emerald / Green, Vf ≈ 1.6 V', role: 'Illuminates when Node A has higher potential than Node B.' },
        { id: 'led-ba', name: 'Indicator LED 2 (B → A)', symbol: 'led', typicalValue: 'Amber / Red, Vf ≈ 1.6 V', role: 'Illuminates when Node B has higher potential than Node A.' },
        { id: 'vs', name: 'DC Voltage Source', symbol: 'battery', typicalValue: '9 V DC', role: 'Energizes the top and bottom nodes of the bridge.' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Wire the Left Divider Arm (R1 & R2)',
          instruction: 'Connect R1 from +Vs to Node A, and R2 from Node A to Ground.',
          connectionNote: 'Node A is the midpoint between R1 and R2.',
        },
        {
          stepNumber: 2,
          title: 'Wire the Right Divider Arm (R3 & R4)',
          instruction: 'Connect R3 from +Vs to Node B, and R4 from Node B to Ground.',
          connectionNote: 'Verify R1 and R3 share the positive node while R2 and R4 share Ground.',
        },
        {
          stepNumber: 3,
          title: 'Connect Anti-Parallel Center LEDs',
          instruction: 'Wire LED 1 anode to Node A and cathode to Node B; wire LED 2 anode to Node B and cathode to Node A.',
          connectionNote: 'This anti-parallel pair clearly displays which side of the bridge has higher voltage.',
        },
      ],
      calculations: [
        {
          id: 'calc-wheatstone-r4',
          title: 'Finding Unknown Resistance R4 at Balance',
          given: [
            { label: 'R1', value: '1,000 Ω' },
            { label: 'R2', value: '500 Ω' },
            { label: 'R3', value: '1,200 Ω' },
          ],
          required: 'Resistance R4 required to balance the bridge (V_AB = 0 V)',
          formula: 'R4 = (R2 × R3) / R1',
          substitution: 'R4 = (500 Ω × 1,200 Ω) / 1,000 Ω',
          result: '600 Ω',
          rationale:
            'Setting R4 to 600 Ω makes R1/R2 = 2.0 and R3/R4 = 2.0, equalizing Node A and Node B at 3.0 V each (for Vs = 9 V).',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'wb-q1',
          type: 'observation',
          prompt: 'In a balanced 9 V bridge (all resistors 1 kΩ), you sharply lower R1 to 200 Ω. Which node rises in voltage and which way does conventional current flow across the center?',
          options: [
            'Node A rises above Node B; conventional current flows A → B',
            'Node B rises above Node A; conventional current flows B → A',
            'Both nodes rise equally so the bridge remains balanced',
            'Node A drops to 0 V immediately',
          ],
          correctIndex: 0,
          explanation: 'Lowering top resistor R1 pulls Node A closer to +9 V (V_A = 9 × 1000/1200 = 7.5 V), while V_B stays 4.5 V.',
          expectedOutcome: 'LED 1 (A → B) illuminates while LED 2 remains OFF.',
        },
        {
          id: 'wb-q2',
          type: 'what-if',
          prompt: 'If the bridge is balanced at 9 V and you raise the supply voltage to 12 V, what happens to the center LEDs?',
          options: [
            'Both LEDs stay OFF because balance depends only on resistor ratios',
            'Both LEDs turn ON brightly',
            'LED 1 turns ON because 12 V is higher',
            'R4 must be doubled to restore balance',
          ],
          correctIndex: 0,
          explanation: 'Both V_A and V_B scale proportionally with Vs, so V_A − V_B remains 0 V.',
          expectedOutcome: 'V_A and V_B both move to 6.0 V, leaving V_AB = 0.00 V.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'Why do neither LEDs light when V_AB is only 0.8 V?',
          hint: 'Check the forward threshold voltage of an LED.',
          answer: 'Although the bridge is slightly unbalanced, 0.8 V is smaller than the ~1.6 V forward turn-on threshold required for either LED to conduct.',
        },
      ],
    },
  },
  {
    id: 'clipper-circuits',
    slug: 'clipper-circuits',
    route: '/analog/clipper-circuits',
    category: 'analog',
    title: 'Clipper Circuits',
    shortDescription:
      'Slice positive or negative AC peaks with series, shunt, +ve biased, −ve biased, and dual diode clippers on a live oscilloscope.',
    difficulty: 'Foundational',
    estimatedMinutes: 18,
    previewKind: 'clipper',
    understand: {
      whatItIs:
        'A diode wave-shaping network (also called a limiter) that removes or flattens portions of an AC waveform exceeding a chosen voltage threshold without distorting the remaining part of the signal.',
      whyUsed:
        'Engineers use clippers to protect sensitive amplifier and microcontroller inputs from voltage surges, strip noise spikes from radio/FM signals, and reshape sine waves into flat-topped pulses.',
      howItWorksSteps: [
        {
          title: 'Series Positive & Series Negative Clippers',
          summary: 'The diode sits directly in series with the load and blocks an entire half-cycle.',
          detail:
            'In a Series Negative Clipper, the diode points toward the load, passing the positive half-cycle (minus 0.7 V) and blocking the negative half at 0 V. Reversing the diode makes a Series Positive Clipper that blocks the positive half-cycle.',
        },
        {
          title: 'Shunt Positive & Shunt Negative Clippers',
          summary: 'The diode is placed in parallel (shunt) across the load behind a current-limiting resistor R1.',
          detail:
            'In a Shunt Positive Clipper, when V_in exceeds +0.7 V the shunt diode conducts straight to ground, clamping V_out flat at +0.7 V while the negative half passes untouched. Flipping the shunt diode creates a Shunt Negative Clipper that clips at −0.7 V.',
        },
        {
          title: 'Shunt Clippers with +ve Bias & −ve Bias',
          summary: 'Placing a DC bias battery in series with the shunt diode shifts the clipping threshold anywhere you want.',
          detail:
            'With a +ve bias (+V_bias), a positive shunt clipper allows V_in to climb to +(V_bias + 0.7 V) before flattening. With a −ve bias (−V_bias), the diode turns on even during part of the negative cycle, clipping everything above (−V_bias + 0.7 V).',
        },
        {
          title: 'Dual (Combination) Biased Clipper',
          summary: 'Two anti-parallel biased shunt branches bound both the upper and lower peaks simultaneously.',
          detail:
            'Branch 1 limits positive peaks to +(V_bias1 + 0.7 V) while Branch 2 limits negative peaks to −(V_bias2 + 0.7 V), producing a clean symmetric or asymmetric flat-topped window.',
        },
      ],
      applications: [
        'Over-voltage ESD input clamping on ADC and microcontroller pins',
        'Amplitude limiting in FM radio receivers to strip impulse noise',
        'Audio soft/hard overdrive distortion and waveform squaring',
      ],
      keyConcepts: [
        { term: 'Shunt Clipper', definition: 'Diode connected in parallel with the output load; conducts during the clipped interval to divert excess current through series resistor R1.' },
        { term: 'Positive vs. Negative Bias', definition: 'Adding +V_bias raises the diode turn-on knee upward; adding −V_bias shifts the turn-on knee downward below 0 V.' },
        { term: 'Dual Limiter Window', definition: 'Two opposite-facing biased diodes that confine V_out strictly between −(V_bias2 + Vf) and +(V_bias1 + Vf).' },
      ],
    },
    construct: {
      components: [
        { id: 'ac', name: 'AC Sine Wave Source', symbol: 'ac-source', typicalValue: '±8 V peak, 50 Hz', role: 'Supplies the alternating waveform to be amplitude-limited.' },
        { id: 'r1', name: 'Series Current-Limiting Resistor', symbol: 'resistor', typicalValue: '10 kΩ', role: 'Drops the excess input voltage safely whenever the shunt diode conducts.' },
        { id: 'd1', name: 'Silicon Diode (1N4148 / 1N4007)', symbol: 'diode', typicalValue: 'Vf ≈ 0.7 V', role: 'Acts as a voltage-controlled switch that clips peaks past threshold.' },
        { id: 'vb', name: 'DC Bias Source (+V_bias / −V_bias)', symbol: 'battery', typicalValue: '2.5 V DC', role: 'Shifts the exact clipping threshold upward (+ve bias) or downward (−ve bias).' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Place Series Resistor R1 in the Signal Path',
          instruction: 'Connect R1 (10 kΩ) between the AC input source and the output node V_out.',
          connectionNote: 'Never omit R1 in a shunt clipper—without it the conducting diode shorts the AC source.',
        },
        {
          stepNumber: 2,
          title: 'Wire the Shunt Diode & Bias Polarity',
          instruction: 'Connect D1 from V_out to GND (anode up for positive clip, cathode up for negative clip). For biased clippers, insert V_bias in series with D1.',
          connectionNote: 'Reverse the battery terminals to switch between +ve Bias and −ve Bias.',
        },
        {
          stepNumber: 3,
          title: 'Compare V_in and V_out on Dual-Channel Scope',
          instruction: 'Probe Channel 1 at the AC input and Channel 2 at V_out across the load resistor.',
          connectionNote: 'Verify that the flat clipped ceiling equals ±V_bias ± 0.7 V.',
        },
      ],
      calculations: [
        {
          id: 'calc-biased-clip',
          title: 'Shunt Positive Clipper with +ve Bias vs. −ve Bias',
          given: [
            { label: 'Input Peak (Vp)', value: '±8.0 V' },
            { label: 'Bias Magnitude (|V_bias|)', value: '2.5 V' },
            { label: 'Silicon Diode Drop (Vf)', value: '0.7 V' },
          ],
          required: 'Upper clipping limit for +ve bias and −ve bias',
          formula: 'V_clip(+bias) = +V_bias + Vf   |   V_clip(−bias) = −V_bias + Vf',
          substitution: '+2.5 + 0.7 = +3.2 V   |   −2.5 + 0.7 = −1.8 V',
          result: '+3.2 V (with +ve bias) or −1.8 V (with −ve bias)',
          rationale:
            'In a positive shunt clipper, the diode conducts whenever V_in > V_battery + 0.7 V. Reversing the battery to −2.5 V causes clipping to start early at −1.8 V.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'clip-q1',
          type: 'observation',
          prompt: 'In a Shunt Positive Clipper with a +3.0 V positive bias (Vf = 0.7 V) and an ±8 V sine input, at what voltage is the positive peak flattened?',
          options: ['+3.7 V', '+2.3 V', '+0.7 V', '−3.7 V'],
          correctIndex: 0,
          explanation: 'The shunt diode begins conducting once V_in exceeds V_bias + Vf = 3.0 V + 0.7 V = +3.7 V.',
          expectedOutcome: 'The output clips flat at +3.7 V while the negative half-cycle reaches −8.0 V unclipped.',
        },
        {
          id: 'clip-q2',
          type: 'what-if',
          prompt: 'What happens in a Shunt Positive Clipper with −ve Bias (−2.5 V) when V_in is 0 V?',
          options: [
            'The diode is already forward-biased and clamps V_out down to −1.8 V',
            'The diode is off so V_out stays at 0 V',
            'V_out jumps to +3.2 V',
            'The entire negative half-cycle is removed',
          ],
          correctIndex: 0,
          explanation: 'Because the cathode sits at −2.5 V, any input above −2.5 V + 0.7 V = −1.8 V forward-biases the diode and clips V_out at −1.8 V.',
          expectedOutcome: 'Even the 0 V zero-crossing is clipped flat at −1.8 V; only valleys below −1.8 V appear.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'In a biased shunt clipper, what happens if you set +V_bias higher than the input peak Vp?',
          hint: 'Will the diode ever become forward biased?',
          answer: 'The diode remains reverse-biased throughout the entire cycle, so the output passes completely unclipped.',
        },
      ],
    },
  },
  {
    id: 'clamper-circuits',
    slug: 'clamper-circuits',
    route: '/analog/clamper-circuits',
    category: 'analog',
    title: 'Clamper Circuits',
    shortDescription:
      'Shift AC waveforms to a new DC baseline using shunt positive, shunt negative, +ve biased, and −ve biased diode-capacitor clampers.',
    difficulty: 'Foundational',
    estimatedMinutes: 18,
    previewKind: 'clamper',
    understand: {
      whatItIs:
        'A capacitor-diode DC restorer circuit that shifts an entire AC waveform vertically upward or downward to a chosen DC reference level while strictly preserving its original peak-to-peak amplitude and shape.',
      whyUsed:
        'When AC signals pass through coupling capacitors, their DC reference is lost. Clampers re-anchor the waveform peak or trough to 0 V or a precise ±V_bias voltage in video receivers, radar, and power electronics.',
      howItWorksSteps: [
        {
          title: 'Shunt Positive Clamper (Upward DC Shift)',
          summary: 'A series capacitor C1 and upward-pointing shunt diode D1 lift the entire waveform above ground.',
          detail:
            'During the first negative half-cycle, D1 conducts and rapidly charges C1 to V_C = Vp − 0.7 V. On subsequent cycles, C1 acts like a series DC battery adding +(Vp − 0.7 V) to V_in, so the waveform swings from −0.7 V up to +(2Vp − 0.7 V).',
        },
        {
          title: 'Shunt Negative Clamper (Downward DC Shift)',
          summary: 'Flipping the shunt diode downward locks the positive crest near +0.7 V and pushes the signal negative.',
          detail:
            'On the first positive half-cycle, D1 conducts to ground and charges C1 with opposite polarity to Vp − 0.7 V. That stored voltage subtracts from V_in, clamping the positive peak at +0.7 V and pushing the negative trough down to −(2Vp − 0.7 V).',
        },
        {
          title: 'Biased Clampers (+ve Bias & −ve Bias)',
          summary: 'Adding a DC battery in series with the shunt diode sets the exact clamping floor or ceiling.',
          detail:
            'In a Positive Clamper with +ve Bias, the negative trough locks to (+V_bias − 0.7 V), lifting the waveform even higher. With −ve Bias, the trough locks to (−V_bias − 0.7 V). Likewise, a Negative Clamper with +ve or −ve bias locks the positive crest to (±V_bias + 0.7 V).',
        },
        {
          title: 'Why the RC Time Constant (τ = R · C) Matters',
          summary: 'The capacitor must hold its charge steady across the non-conducting portion of each cycle.',
          detail:
            'Designers choose R_load · C1 ≥ 10 × T (at least ten AC periods) so the capacitor barely discharges between peaks, keeping the shifted sine wave undistorted.',
        },
      ],
      applications: [
        'DC baseline restoration (black-level clamping) in analog video and TV receivers',
        'Front-end input stage of Villard & Cockcroft–Walton voltage multipliers',
        'Shifting bipolar AC sensor signals into unipolar 0–5 V ADC ranges',
      ],
      keyConcepts: [
        { term: 'Peak-to-Peak Preservation', definition: 'Unlike a clipper, a clamper never cuts the waveform—a 12 Vpp input always remains 12 Vpp at the output.' },
        { term: 'Shunt Clamper Topology', definition: 'Series coupling capacitor C1 followed by a shunt diode (and optional ±V_bias battery) in parallel with R_load.' },
        { term: 'Time Constant Requirement', definition: 'τ = R_load · C1 must be much longer than the AC period T so V_C stays nearly constant.' },
      ],
    },
    construct: {
      components: [
        { id: 'ac', name: 'AC Sine Wave Source', symbol: 'ac-source', typicalValue: '±6 V peak (12 Vpp), 50 Hz', role: 'Provides the bipolar AC signal whose DC level will be shifted.' },
        { id: 'c1', name: 'Series Clamping Capacitor', symbol: 'capacitor', typicalValue: '10 µF', role: 'Charges rapidly through D1 and stores the steady DC offset voltage.' },
        { id: 'd1', name: 'Shunt Silicon Diode (1N4148)', symbol: 'diode', typicalValue: 'Vf ≈ 0.7 V', role: 'Clamps either the negative trough (anode to GND) or positive crest (cathode to GND).' },
        { id: 'vb', name: 'Optional Bias Battery (±V_bias)', symbol: 'battery', typicalValue: '2.5 V DC', role: 'Shifts the clamping reference level above (+ve bias) or below (−ve bias) ground.' },
        { id: 'rl', name: 'Load Resistor (R_load)', symbol: 'resistor', typicalValue: '100 kΩ', role: 'Provides a high-impedance discharge path so τ = R·C >> T.' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Place Capacitor C1 Directly in Series with V_in',
          instruction: 'Connect C1 (10 µF) between the AC source and the output node V_out.',
          connectionNote: 'The capacitor is what distinguishes a clamper from a clipper—it holds the DC shift.',
        },
        {
          stepNumber: 2,
          title: 'Wire the Shunt Diode & Optional Bias Battery',
          instruction: 'Place D1 in shunt from V_out to GND (pointing UP for a positive clamper, DOWN for a negative clamper). Add +V_bias or −V_bias in series with D1 for biased clamping.',
          connectionNote: 'Check diode arrow direction: pointing UP shifts the waveform UP; pointing DOWN shifts it DOWN.',
        },
        {
          stepNumber: 3,
          title: 'Attach High-Value Load R_load & Measure DC Shift',
          instruction: 'Connect R_load (100 kΩ) across the output and observe both V_in and V_out on the oscilloscope.',
          connectionNote: 'Confirm that V_out,max − V_out,min still equals 2 × Vp.',
        },
      ],
      calculations: [
        {
          id: 'calc-biased-clamp',
          title: 'Positive Clamper with +ve Bias Output Swing',
          given: [
            { label: 'Input Peak (Vp)', value: '±6.0 V (12.0 Vpp)' },
            { label: 'Positive Bias (+V_bias)', value: '+2.5 V' },
            { label: 'Silicon Diode Drop (Vf)', value: '0.7 V' },
          ],
          required: 'Clamped minimum, maximum, and DC shift of V_out',
          formula: 'V_out,min = +V_bias − Vf   |   V_C = Vp + V_bias − Vf   |   V_out,max = V_out,min + 2Vp',
          substitution: 'V_out,min = 2.5 − 0.7 = +1.8 V   |   V_out,max = 1.8 + 12.0 = +13.8 V',
          result: 'Swings from +1.8 V to +13.8 V (DC shift = +7.8 V)',
          rationale:
            'C1 charges to 7.8 V during the negative input crest, lifting the entire 12 Vpp sine wave so its lowest valley rests cleanly at +1.8 V.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'clamp-q1',
          type: 'conceptual',
          prompt: 'An ±6 V (12 Vpp) sine wave enters an unbiased Shunt Positive Clamper (Vf = 0.7 V). What is the output peak-to-peak swing and minimum voltage?',
          options: [
            '12.0 Vpp swing from −0.7 V to +11.3 V',
            '6.0 Vpp swing from 0 V to +6.0 V',
            '12.0 Vpp swing from −11.3 V to +0.7 V',
            'Flat DC line at +5.3 V',
          ],
          correctIndex: 0,
          explanation: 'A positive clamper preserves the full 12 Vpp height while clamping the negative trough to −0.7 V.',
          expectedOutcome: 'The trace shifts upward by +5.3 V, peaking at +11.3 V with valleys touching −0.7 V.',
        },
        {
          id: 'clamp-q2',
          type: 'what-if',
          prompt: 'In a Shunt Negative Clamper with +2.0 V positive bias (Vf = 0.7 V) and ±6 V input, where is the positive peak clamped?',
          options: [
            '+2.7 V (swinging down to −9.3 V)',
            '−2.7 V (swinging down to −14.7 V)',
            '+1.3 V (swinging up to +13.3 V)',
            '+0.7 V (bias has no effect)',
          ],
          correctIndex: 0,
          explanation: 'The downward diode conducts whenever V_out reaches V_bias + Vf = +2.0 + 0.7 = +2.7 V, locking the positive crest there.',
          expectedOutcome: 'The 12 Vpp wave hangs downward from +2.7 V to −9.3 V.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'What happens if you replace the 100 kΩ load resistor with a tiny 100 Ω resistor in a clamper?',
          hint: 'Calculate τ = R · C and compare it to a 20 ms (50 Hz) cycle.',
          answer: 'The capacitor discharges rapidly during every cycle instead of holding a steady DC offset, causing severe tilt/droop and losing clamping action.',
        },
      ],
    },
  },
  {
    id: 'voltage-multiplier',
    slug: 'voltage-multiplier',
    route: '/analog/voltage-multiplier',
    category: 'analog',
    title: 'Voltage Multipliers',
    shortDescription:
      'Step up AC peak voltages into 2× or 3× DC levels using diode-capacitor ladder stages without heavy step-up transformers.',
    difficulty: 'Intermediate',
    estimatedMinutes: 18,
    previewKind: 'multiplier',
    understand: {
      whatItIs:
        'Cascaded diode-and-capacitor rectifier stages (Cockcroft–Walton / Villard ladders) that produce a DC output close to an integer multiple (2×, 3×) of the AC input peak voltage.',
      whyUsed:
        'When a circuit needs high voltage at low current—such as air ionizers, Geiger tubes, or photomultipliers—voltage multipliers avoid bulky, expensive high-ratio transformers.',
      howItWorksSteps: [
        {
          title: 'Stage 1: Charging the First Capacitor',
          summary: 'On the negative half-cycle, D1 conducts and charges C1 up to approximately Vp − 0.7 V.',
          detail:
            'Think of C1 as a temporary battery charged by the AC source during one half-cycle.',
        },
        {
          title: 'Stage 2: Voltage Doubling',
          summary: 'On the positive half-cycle, the AC peak adds in series with C1’s stored voltage to charge C2 to ~2·Vp.',
          detail:
            'Because D1 is reverse-biased during this half-cycle, D2 conducts and transfers the combined voltage (Vp + V_C1 − 0.7 V) onto C2.',
        },
        {
          title: 'Stage 3: Cascading to a Tripler',
          summary: 'Adding one more diode-capacitor pair pumps charge one rung higher to ~3·Vp.',
          detail:
            'Each added stage boosts no-load voltage by roughly Vp, though real output ripple increases when heavier loads draw current.',
        },
      ],
      applications: [
        'Electrostatic air purifiers and negative-ion generators',
        'Geiger–Müller radiation detector bias supplies',
        'CRT displays and high-voltage test probes',
      ],
      keyConcepts: [
        { term: 'Charge Pumping', definition: 'Transferring stored charge sequentially from lower-potential capacitors to higher ones each AC cycle.' },
        { term: 'Load Regulation Droop', definition: 'Output voltage falls and ripple grows as load current rises because capacitors discharge between cycles.' },
      ],
    },
    construct: {
      components: [
        { id: 'ac', name: 'Low-Voltage AC Source', symbol: 'ac-source', typicalValue: '10 V peak, 50 Hz', role: 'Supplies alternating charge-pump cycles.' },
        { id: 'diodes', name: 'Rectifier Diodes (D1–D3)', symbol: 'diode', typicalValue: '1N4007 (Vf ≈ 0.7 V)', role: 'Direct charge flow forward while blocking back-discharge.' },
        { id: 'caps', name: 'Electrolytic Capacitors (C1–C3)', symbol: 'capacitor', typicalValue: '100 µF, 50 V rated', role: 'Store and stack charge across successive stages.' },
        { id: 'rl', name: 'High-Impedance Load (RL)', symbol: 'resistor', typicalValue: '10 kΩ', role: 'Represents the low-current circuit powered by the multiplier.' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Build the Doubler Core (C1, D1, D2, C2)',
          instruction: 'Place C1 in series with the AC input, shunt D1 to ground, then connect D2 to output capacitor C2.',
          connectionNote: 'Ensure capacitor voltage ratings exceed the final multiplied DC output by at least 50%.',
        },
        {
          stepNumber: 2,
          title: 'Extend to a Tripler (Optional Stage 3)',
          instruction: 'Add C3 and D3 after the doubler node to stack a third peak increment.',
          connectionNote: 'Measure output across the stacked capacitor terminals with respect to reference.',
        },
      ],
      calculations: [
        {
          id: 'calc-doubler',
          title: 'Estimating Practical Voltage Doubler Output',
          given: [
            { label: 'AC Input Peak (Vp)', value: '10.0 V' },
            { label: 'Number of Stages (N)', value: '2 (Doubler)' },
            { label: 'Diode Drop (Vf)', value: '0.7 V × 2 = 1.4 V' },
          ],
          required: 'Approximate lightly-loaded DC output voltage',
          formula: 'V_out ≈ N · Vp − N · Vf',
          substitution: 'V_out ≈ 2(10.0 V) − 2(0.7 V) = 20.0 V − 1.4 V',
          result: '≈ 18.6 V DC',
          rationale:
            'Each diode introduces ~0.7 V of loss; under load, capacitor discharge ripple subtracts slightly more.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'vm-q1',
          type: 'what-if',
          prompt: 'If you decrease the load resistance from 10 kΩ to 1 kΩ (drawing 10× more current), what happens to the multiplier output?',
          options: [
            'Ripple voltage increases significantly and average DC voltage droops',
            'Output voltage jumps to 4× the AC peak',
            'Diode drops disappear completely',
            'Ripple drops to zero',
          ],
          correctIndex: 0,
          explanation: 'Higher load current discharges the ladder capacitors faster between AC peaks, increasing ripple and lowering average voltage.',
          expectedOutcome: 'Oscilloscope trace shows a larger sawtooth ripple and lower average DC output.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'Why are voltage multipliers rarely used for high-current power supplies?',
          hint: 'Notice how capacitors must carry all output current in series.',
          answer: 'Because output impedance rises steeply with the number of stages, heavy currents cause severe voltage droop and ripple.',
        },
      ],
    },
  },
  {
    id: 'zener-regulator',
    slug: 'zener-regulator',
    route: '/analog/zener-regulator',
    category: 'analog',
    title: 'Zener Diode Voltage Regulator',
    shortDescription:
      'Stabilize a fluctuating DC input into a steady reference voltage using a reverse-biased Zener diode and series resistor.',
    difficulty: 'Foundational',
    estimatedMinutes: 16,
    previewKind: 'zener',
    understand: {
      whatItIs:
        'A simple shunt voltage regulator that exploits a Zener diode’s sharp reverse breakdown characteristic to hold output voltage constant across a load.',
      whyUsed:
        'Provides an inexpensive, compact voltage reference or low-current regulated rail even when the input battery voltage or load current fluctuates.',
      howItWorksSteps: [
        {
          title: 'Reverse-Biased Operation',
          summary: 'Unlike regular diodes, a Zener regulator is intentionally connected cathode-to-positive (reverse biased).',
          detail:
            'Below its breakdown voltage (Vz), the Zener blocks current. Once the voltage across it reaches Vz (for example, 5.1 V), it conducts smoothly in reverse while holding its voltage nearly flat.',
        },
        {
          title: 'The Role of Series Resistor Rs',
          summary: 'Rs absorbs the voltage difference (Vin − Vz) and limits safe current through the Zener.',
          detail:
            'Without Rs, connecting a Zener directly to a higher-voltage supply would cause destructive current. Rs drops excess voltage and divides current between the load (IL) and the Zener (Iz).',
        },
        {
          title: 'Self-Adjusting Current Sharing',
          summary: 'When load current decreases, the Zener absorbs the extra current; when load current increases, Iz decreases so V_out stays locked at Vz.',
          detail:
            'Regulation continues as long as the unloaded divider voltage exceeds Vz and Zener power dissipation (Vz · Iz) stays within the diode’s wattage rating.',
        },
      ],
      applications: [
        'Precision voltage references for ADC and comparator inputs',
        'Low-current 3.3 V or 5.1 V auxiliary rails on control boards',
        'Over-voltage clamping and surge protection across signal lines',
      ],
      keyConcepts: [
        { term: 'Zener Breakdown Voltage (Vz)', definition: 'The engineered reverse voltage at which the Zener clamps stably.' },
        { term: 'Shunt Regulation', definition: 'Maintaining constant load voltage by diverting excess current through a parallel element.' },
        { term: 'Maximum Power Rating (Pz,max)', definition: 'Product Vz × Iz,max (often 500 mW) above which the Zener overheats.' },
      ],
    },
    construct: {
      components: [
        { id: 'vin', name: 'Unregulated DC Input', symbol: 'battery', typicalValue: '12 V DC', role: 'Input supply higher than desired Zener voltage.' },
        { id: 'rs', name: 'Series Limiting Resistor (Rs)', symbol: 'resistor', typicalValue: '220 Ω, ½ W', role: 'Drops Vin − Vz and sets total available source current.' },
        { id: 'dz', name: 'Zener Diode (e.g., 1N4733A)', symbol: 'zener', typicalValue: 'Vz = 5.1 V, 0.5 W', role: 'Clamps output node steadily at Vz when reverse biased.' },
        { id: 'rl', name: 'Load Resistor (RL)', symbol: 'resistor', typicalValue: '500 Ω', role: 'Represents the downstream circuit receiving regulated DC.' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Connect Series Resistor Rs',
          instruction: 'Wire Rs from the unregulated +Vin supply to the regulated output node.',
          connectionNote: 'Verify resistor wattage rating: P_Rs = (Vin − Vz)² / Rs.',
        },
        {
          stepNumber: 2,
          title: 'Place Zener Diode in Reverse Bias',
          instruction: 'Connect the Zener cathode (marked band) to the output node and the anode to Ground.',
          connectionNote: 'Installing it forward-biased clamps output at ~0.7 V instead of Vz.',
        },
        {
          stepNumber: 3,
          title: 'Connect the Load Across the Zener',
          instruction: 'Wire RL in parallel with the Zener diode between the output node and Ground.',
          connectionNote: 'Measure V_out while sweeping Vin to verify flat regulation.',
        },
      ],
      calculations: [
        {
          id: 'calc-zener-currents',
          title: 'Verifying Zener Current and Power Dissipation',
          given: [
            { label: 'Input Voltage (Vin)', value: '12.0 V' },
            { label: 'Zener Voltage (Vz)', value: '5.1 V' },
            { label: 'Series Resistor (Rs)', value: '220 Ω' },
            { label: 'Load Resistor (RL)', value: '500 Ω' },
          ],
          required: 'Source current Is, Load current IL, Zener current Iz, and Zener power Pz',
          formula: 'Is = (Vin − Vz)/Rs,  IL = Vz/RL,  Iz = Is − IL,  Pz = Vz · Iz',
          substitution: 'Is = (12 − 5.1)/220 = 31.4 mA;  IL = 5.1/500 = 10.2 mA;  Iz = 21.2 mA',
          result: 'Iz = 21.2 mA,  Pz = 5.1 V × 21.2 mA = 108 mW',
          rationale:
            '108 mW is well under a 500 mW Zener’s maximum rating, and 21.2 mA keeps the diode firmly in its regulated knee.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'zn-q1',
          type: 'what-if',
          prompt: 'What happens if the load resistor RL is disconnected (open circuit) while Vin = 12 V and Rs = 220 Ω?',
          options: [
            'All 31.4 mA of source current flows through the Zener diode, raising its power dissipation',
            'Output voltage jumps immediately to 12 V',
            'Zener current drops to 0 mA',
            'Series resistor Rs stops conducting',
          ],
          correctIndex: 0,
          explanation: 'With IL = 0, Iz = Is = 31.4 mA. That is why Zener wattage is always sized for the no-load worst case.',
          expectedOutcome: 'V_out remains 5.1 V while Iz and Pz rise to their peak values.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'When does a Zener regulator drop out of regulation?',
          hint: 'Look at the voltage divider ratio RL / (Rs + RL) multiplied by Vin.',
          answer: 'Whenever Vin · RL / (Rs + RL) falls below Vz, the Zener stops conducting (Iz = 0) and V_out sags below Vz.',
        },
      ],
    },
  },
  {
    id: 'dc-power-supply',
    slug: 'dc-power-supply',
    route: '/analog/dc-power-supply',
    category: 'analog',
    title: 'AC-to-DC Regulated Power Supply',
    shortDescription:
      'Trace 230 V AC through a step-down transformer, bridge rectifier, filter capacitor, and 7805 linear regulator to clean 5 V DC.',
    difficulty: 'Intermediate',
    estimatedMinutes: 25,
    previewKind: 'power-supply',
    safetyNotice:
      'Virtual Simulation Only: 230 V AC mains electricity is lethal. Never construct or probe exposed mains-voltage circuits physically—practice using this virtual model or low-voltage bench supplies.',
    understand: {
      whatItIs:
        'A complete five-stage linear DC power supply that converts high-voltage alternating current (230 V AC, 50 Hz) into a smooth, rock-steady 5 V DC rail for digital circuits and microcontrollers.',
      whyUsed:
        'Wall outlets provide high-voltage AC for efficient grid transmission, yet almost every electronic circuit requires low-voltage, ripple-free DC power.',
      howItWorksSteps: [
        {
          title: 'Stage 1: Step-Down Transformer',
          summary: 'Electromagnetically steps 230 V AC down to a safe low-voltage AC (e.g., 12 V RMS) while providing galvanic isolation.',
          detail:
            'The secondary peak reaches V_rms × √2 ≈ 17.0 V peak while oscillating at the same 50 Hz mains frequency.',
        },
        {
          title: 'Stage 2: Full-Wave Bridge Rectifier',
          summary: 'Four diodes arranged in a bridge steer both positive and negative AC half-cycles into the same positive output direction.',
          detail:
            'Two diodes conduct on each half-cycle, introducing ~1.4 V total forward drop and producing 100 Hz pulsating DC.',
        },
        {
          title: 'Stage 3: Electrolytic Filter Capacitor',
          summary: 'Charges up at each rectified peak and supplies the load between peaks, dramatically smoothing the pulses into DC with small sawtooth ripple.',
          detail:
            'Larger capacitance reduces peak-to-peak ripple voltage (V_ripple ≈ I_load / (2·f·C)), keeping the minimum trough comfortably above the regulator’s dropout requirement.',
        },
        {
          title: 'Stage 4 & 5: Linear Voltage Regulator (LM7805) & Output Load',
          summary: 'Actively burns off excess voltage and ripple to lock the final output at an exact 5.00 V DC to power the load and status LED.',
          detail:
            'Linear regulators like the 7805 need at least ~2 V of headroom (≥ 7 V at input) to maintain tight regulation.',
        },
      ],
      applications: [
        'Benchtop laboratory power supplies and audio amplifiers',
        'Embedded microcontroller development boards',
        'Sensor instrumentation requiring ultra-low switching noise',
      ],
      keyConcepts: [
        { term: 'RMS vs. Peak Voltage', definition: 'V_peak = V_rms × √2 (12 V RMS has a 17.0 V peak).' },
        { term: 'Ripple Voltage (Vpp)', definition: 'Residual periodic variation on the filtered DC bus before regulation.' },
        { term: 'Regulator Dropout Headroom', definition: 'Minimum voltage (≈ 2 V for 78xx series) by which V_in must exceed V_out.' },
      ],
    },
    construct: {
      components: [
        { id: 'tx', name: 'Step-Down Transformer (230V : 12V)', symbol: 'transformer', typicalValue: '12 V AC secondary, 1 A', role: 'Isolates and lowers mains AC voltage safely.' },
        { id: 'br', name: 'Bridge Rectifier (4 × 1N4007)', symbol: 'diode', typicalValue: 'Vf ≈ 1.4 V (2 diodes)', role: 'Converts bidirectional AC into unidirectional pulsating DC.' },
        { id: 'cf', name: 'Filter Capacitor (C1)', symbol: 'capacitor', typicalValue: '1000 µF, 25 V electrolytic', role: 'Smooths pulsating peaks into a low-ripple DC bus.' },
        { id: 'reg', name: 'Linear Regulator IC (LM7805)', symbol: 'regulator', typicalValue: '5.0 V fixed, 1 A max', role: 'Eliminates remaining ripple and locks output at 5.0 V DC.' },
        { id: 'led', name: 'Power Indicator LED + Load', symbol: 'led', typicalValue: '5 V rail + 330 Ω + LED', role: 'Confirms live regulated DC output.' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Step Down & Rectify',
          instruction: 'Feed the low-voltage transformer secondary leads into the AC (~) inputs of the four-diode bridge.',
          connectionNote: 'Never connect a bridge rectifier directly to mains voltage without proper isolation.',
        },
        {
          stepNumber: 2,
          title: 'Attach Bulk Filter Capacitor',
          instruction: 'Connect the 1000 µF electrolytic capacitor directly across the bridge’s (+) and (−) DC outputs, observing polarity.',
          connectionNote: 'The capacitor’s voltage rating should be at least 1.5× the secondary peak voltage (≥ 25 V for a 12 V transformer).',
        },
        {
          stepNumber: 3,
          title: 'Wire the LM7805 Voltage Regulator',
          instruction: 'Connect Pin 1 (IN) to the filtered positive bus, Pin 2 (GND) to common ground, and Pin 3 (OUT) to the 5 V load and LED.',
          connectionNote: 'Small 0.1 µF decoupling capacitors on input and output prevent high-frequency oscillation in real builds.',
        },
      ],
      calculations: [
        {
          id: 'calc-psu-ripple',
          title: 'Calculating Peak Filtered Bus & Ripple Voltage',
          given: [
            { label: 'Transformer Secondary', value: '12 V RMS (50 Hz)' },
            { label: 'Bridge Drop (2 diodes)', value: '1.4 V' },
            { label: 'Filter Capacitor (C)', value: '1000 µF (0.001 F)' },
            { label: 'Load Current (I)', value: '100 mA (0.1 A)' },
          ],
          required: 'Peak rectified voltage (V_peak) and ripple voltage (V_ripple)',
          formula: 'V_peak = (V_rms × √2) − 1.4 V;   V_ripple ≈ I / (2 · f · C)',
          substitution: 'V_peak = (12 × 1.414) − 1.4 = 15.57 V;   V_ripple = 0.1 / (100 × 0.001)',
          result: 'V_peak ≈ 15.6 V,  V_ripple ≈ 1.0 Vpp (minimum trough ≈ 14.6 V)',
          rationale:
            'Because 14.6 V stays far above the 7805’s 7.0 V minimum input requirement, the 5.0 V output stays completely ripple-free.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'psu-q1',
          type: 'what-if',
          prompt: 'If you swap the 1000 µF filter capacitor for a much smaller 100 µF capacitor under a heavy load, what happens?',
          options: [
            'Ripple voltage grows 10× larger and the trough may dip below 7 V, causing regulator dropout',
            'Output voltage increases to 15 V',
            'Transformer secondary frequency changes to 500 Hz',
            'Ripple disappears because smaller capacitors charge faster',
          ],
          correctIndex: 0,
          explanation: 'Since V_ripple = I / (2·f·C), cutting C by 10× makes ripple 10× larger, risking dropout on the 7805.',
          expectedOutcome: 'The filter waveform displays deep sawtooth valleys and the regulator warning activates.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'Why does selecting the LM7812 regulator with a 9 V transformer secondary trigger a dropout warning?',
          hint: 'Calculate the rectified peak of 9 V AC and compare it to 12 V + 2 V headroom.',
          answer: '9 V RMS peaks at ~12.7 V, minus 1.4 V bridge drop = 11.3 V—already lower than the 14 V needed for a 7812 to regulate.',
        },
      ],
    },
  },
  {
    id: 'passive-filters',
    slug: 'passive-filters',
    route: '/analog/passive-filters',
    category: 'analog',
    title: 'Passive Filters (RC, RL & RLC)',
    shortDescription:
      'Explore Low-Pass, High-Pass, Band-Pass, and Band-Stop frequency-selective filters built with resistors, capacitors, and inductors.',
    difficulty: 'Intermediate',
    estimatedMinutes: 25,
    previewKind: 'passive-filters',
    understand: {
      whatItIs:
        'Frequency-selective circuits made only from passive components (Resistors, Capacitors, and Inductors — no external DC power supply) that allow desired signal frequencies to pass while blocking unwanted frequencies.',
      whyUsed:
        'Real-world signals contain mixtures of many frequencies (bass vs. treble in audio, radio stations in the air, or 50/60 Hz hum on sensor lines). Passive filters cleanly separate the frequencies you want from noise.',
      howItWorksSteps: [
        {
          title: 'How Capacitors & Inductors React to Frequency',
          summary: 'A capacitor’s opposition (X_C = 1 / 2πfC) drops at high frequencies; an inductor’s opposition (X_L = 2πfL) rises at high frequencies.',
          detail:
            'Think of a capacitor as an open gate for fast-changing (high-frequency) signals and a closed wall for slow/DC signals. An inductor is the exact opposite: it lets slow/DC signals glide through easily while blocking rapid high-frequency spikes.',
        },
        {
          title: 'Low-Pass & High-Pass Filters (RC and RL)',
          summary: 'A Low-Pass filter passes frequencies below cutoff fc; a High-Pass filter passes frequencies above fc.',
          detail:
            'At the cutoff frequency fc (where Gain drops by −3 dB, or 70.7% of input voltage), the resistor equals the reactance (R = X_C or R = X_L). For RC filters fc = 1 / (2πRC); for RL filters fc = R / (2πL).',
        },
        {
          title: 'Band-Pass & Band-Stop (Notch) Filters with RLC Resonance',
          summary: 'Combining L and C creates resonance at f₀ = 1 / (2π√LC) where X_L and X_C cancel each other out.',
          detail:
            'In a series RLC circuit, taking the output across R creates a Band-Pass filter (only frequencies near f₀ pass). Taking the output across L + C creates a Band-Stop / Notch filter (frequencies near f₀ are blocked while all others pass).',
        },
      ],
      applications: [
        'Audio speaker crossovers sending bass to woofers (Low-Pass) and treble to tweeters (High-Pass)',
        'Radio receivers tuning a single station frequency using RLC Band-Pass resonance',
        'Removing 50 Hz / 60 Hz power-line hum from ECG medical sensors using a Band-Stop notch filter',
      ],
      keyConcepts: [
        { term: 'Cutoff Frequency (fc, −3 dB point)', definition: 'The boundary frequency where output voltage falls to 70.7% (−3 dB, half power) of the passband level.' },
        { term: 'Reactance (X_C & X_L)', definition: 'Frequency-dependent opposition to AC current: X_C = 1/(2πfC) and X_L = 2πfL.' },
        { term: 'Resonant Frequency (f₀) & Q-Factor', definition: 'In RLC networks, f₀ = 1/(2π√LC) is the center frequency and Q = (1/R)√(L/C) controls how sharp or narrow the pass/stop band is.' },
      ],
    },
    construct: {
      components: [
        { id: 'ac', name: 'AC Function Generator', symbol: 'ac-source', typicalValue: '5 Vpk, 20 Hz – 100 kHz', role: 'Supplies variable-frequency sine waves to test the filter response.' },
        { id: 'r', name: 'Resistor (R)', symbol: 'resistor', typicalValue: '1 kΩ', role: 'Sets filter cutoff frequency and damping/Q-factor.' },
        { id: 'c', name: 'Film / Ceramic Capacitor (C)', symbol: 'capacitor', typicalValue: '100 nF (0.1 µF)', role: 'Low impedance at high frequency, high impedance at low frequency.' },
        { id: 'l', name: 'Inductor Coil (L)', symbol: 'inductor', typicalValue: '47 mH', role: 'Low impedance at low frequency, high impedance at high frequency; resonates with C.' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Choose RC, RL, or RLC Topology',
          instruction: 'For RC Low-Pass, place R in series with input and C to ground (probe V_out across C). Swap R and C to turn it into a High-Pass filter.',
          connectionNote: 'For RL Low-Pass, place L in series and R to ground; swap them for RL High-Pass.',
        },
        {
          stepNumber: 2,
          title: 'Wire Series RLC for Band-Pass or Band-Stop',
          instruction: 'Connect R, L, and C in series across the AC generator. Probe across R for Band-Pass, or across the L+C pair for Band-Stop (Notch).',
          connectionNote: 'Lowering R makes the RLC peak/notch sharper (higher Q-factor).',
        },
        {
          stepNumber: 3,
          title: 'Sweep Frequency & Observe Bode + Oscilloscope',
          instruction: 'Measure V_out / V_in across decades of frequency and locate the −3 dB cutoff or resonant center frequency.',
          connectionNote: 'Notice how phase shift reaches ±45° at fc in RC/RL filters and 0° at resonance f₀ in RLC Band-Pass.',
        },
      ],
      calculations: [
        {
          id: 'calc-rc-lpf',
          title: 'RC Low-Pass / High-Pass Cutoff Frequency',
          given: [
            { label: 'Resistor (R)', value: '1,000 Ω (1 kΩ)' },
            { label: 'Capacitor (C)', value: '100 nF (0.1 µF = 10⁻⁷ F)' },
          ],
          required: '−3 dB cutoff frequency fc (Hz)',
          formula: 'fc = 1 / (2 · π · R · C)',
          substitution: 'fc = 1 / (2 × 3.1416 × 1000 × 100 × 10⁻⁹)',
          result: 'fc ≈ 1,592 Hz (1.59 kHz)',
          rationale:
            'Below 1.59 kHz, the RC Low-Pass passes signals cleanly; above 1.59 kHz, output rolls off at −20 dB per decade.',
        },
        {
          id: 'calc-rlc-f0',
          title: 'RLC Band-Pass / Band-Stop Resonant Frequency',
          given: [
            { label: 'Inductor (L)', value: '47 mH (0.047 H)' },
            { label: 'Capacitor (C)', value: '100 nF (10⁻⁷ F)' },
          ],
          required: 'Resonant center frequency f₀ (Hz)',
          formula: 'f₀ = 1 / (2 · π · √(L · C))',
          substitution: 'f₀ = 1 / (2π · √(0.047 × 10⁻⁷)) = 1 / (2π × 6.856 × 10⁻⁵)',
          result: 'f₀ ≈ 2,322 Hz (2.32 kHz)',
          rationale:
            'At 2.32 kHz, inductive reactance X_L equals capacitive reactance X_C, maximizing Band-Pass output or creating a deep Band-Stop notch.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'pf-q1',
          type: 'conceptual',
          prompt: 'In an RC Low-Pass filter, what happens to the output amplitude as input frequency rises far above the cutoff frequency fc?',
          options: [
            'Output voltage drops sharply because capacitor reactance X_C becomes very small, shunting high frequencies to ground',
            'Output voltage increases above the input voltage',
            'Output voltage stays 100% constant at all frequencies',
            'The resistor turns into a short circuit',
          ],
          correctIndex: 0,
          explanation: 'Since X_C = 1/(2πfC), higher frequency lowers the capacitor’s impedance toward 0 Ω, pulling V_out down toward ground.',
          expectedOutcome: 'Above fc, the Bode magnitude rolls off at −20 dB/decade and the oscilloscope trace shrinks dramatically.',
        },
        {
          id: 'pf-q2',
          type: 'what-if',
          prompt: 'In a series RLC Band-Stop (Notch) filter, what happens right at the resonant frequency f₀?',
          options: [
            'X_L and X_C cancel to zero impedance, pulling the output across L+C down to nearly 0 V (deep notch)',
            'The circuit acts as a voltage amplifier',
            'Only DC is blocked while f₀ passes at 0 dB',
            'Phase shift locks at 180° for all frequencies',
          ],
          correctIndex: 0,
          explanation: 'At resonance, Z_LC = j(X_L − X_C) = 0 Ω, shorting the f₀ frequency away while letting lower and higher frequencies pass.',
          expectedOutcome: 'The Bode plot shows a sharp V-shaped dip at f₀ and V_out approaches 0 V when signal frequency equals f₀.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'How do you double the cutoff frequency fc of an RC filter?',
          hint: 'Look at fc = 1 / (2πRC).',
          answer: 'Halve either the resistor R or the capacitor C—since fc is inversely proportional to R·C, cutting either in half doubles fc.',
        },
      ],
    },
  },
  {
    id: 'bjt-amplifier',
    slug: 'bjt-amplifier',
    route: '/analog/bjt-amplifier',
    category: 'analog',
    title: 'BJT Amplifier with Biasing',
    shortDescription:
      'Design and bias a Common-Emitter Bipolar Junction Transistor amplifier, center its DC Q-point, and inspect AC voltage gain and rail clipping.',
    difficulty: 'Intermediate',
    estimatedMinutes: 24,
    previewKind: 'bjt-amplifier',
    understand: {
      whatItIs:
        'A single-stage Common-Emitter (CE) amplifier using an NPN Bipolar Junction Transistor (BJT) and a voltage-divider bias network (R1, R2, RC, RE) to boost tiny millivolt AC signals into large, clean voltage swings.',
      whyUsed:
        'Microphones, radio antennas, and biomedical sensors produce tiny signals (just a few millivolts). Without a properly biased transistor amplifier, those signals are too weak to drive speakers, ADCs, or display stages.',
      howItWorksSteps: [
        {
          title: 'Step 1: Why Biasing (Setting the Q-Point) Is Essential',
          summary: 'A BJT only conducts when V_BE > 0.7 V; DC biasing parks the transistor midway in its Active Region before any AC signal arrives.',
          detail:
            'If you feed a ±40 mV audio wave straight into an unbiased BJT, it will never even reach 0.7 V and nothing comes out! Resistors R1 and R2 form a voltage divider that applies a steady DC bias voltage to the base, parking the collector near Vcc/2 (the Quiescent Point, or Q-point) so the output can swing equally up and down without clipping.',
        },
        {
          title: 'Step 2: Emitter Stabilization (RE) & Bypass Capacitor (CE)',
          summary: 'RE provides negative DC feedback to stabilize the Q-point against temperature and β (hFE) variations; CE restores high AC gain.',
          detail:
            'Adding RE keeps I_CQ rock-steady even if transistor β changes from 100 to 250. However, RE also reduces AC gain to Av ≈ −RC / RE. Connecting an emitter bypass capacitor CE in parallel with RE shorts AC signals around RE, boosting gain dramatically to Av ≈ −RC / re′ while keeping DC stability intact!',
        },
        {
          title: 'Step 3: 180° Phase Inversion & Clipping Limits',
          summary: 'When input Vin rises, collector current IC rises, causing V_out = Vcc − IC·RC to fall — a 180° inverted, amplified replica.',
          detail:
            'Because V_out cannot rise above Vcc or fall below V_E + 0.2 V, an off-center Q-point or excessive input amplitude slices off the peaks of the sine wave (cutoff or saturation clipping).',
        },
      ],
      applications: [
        'Microphone preamplifiers and guitar pedal boost stages',
        'Sensor signal conditioning before analog-to-digital conversion',
        'Radio-frequency intermediate amplifier stages in receivers',
      ],
      keyConcepts: [
        { term: 'Q-Point (V_CEQ, I_CQ)', definition: 'The steady DC operating point of the transistor with zero AC input; ideally centered near Vcc/2.' },
        { term: 'Active Region vs. Cutoff & Saturation', definition: 'Amplification only works cleanly in the Active region; Cutoff (OFF) and Saturation (fully ON) clip the waveform.' },
        { term: 'Voltage Gain (Av)', definition: 'Ratio V_out / V_in: approximately −RC/(re′ + RE) without CE, or −RC/re′ with CE bypassed (negative sign means 180° inversion).' },
      ],
    },
    construct: {
      components: [
        { id: 'q1', name: 'NPN Transistor (2N2222 / BC547)', symbol: 'transistor-npn', typicalValue: 'β (hFE) ≈ 150', role: 'Active amplifying device converting tiny base current changes into large collector current swings.' },
        { id: 'r1r2', name: 'Voltage-Divider Bias Resistors (R1, R2)', symbol: 'resistor', typicalValue: 'R1 = 33 kΩ, R2 = 10 kΩ', role: 'Establish a stable DC base voltage V_B independent of β.' },
        { id: 'rcre', name: 'Collector & Emitter Resistors (RC, RE)', symbol: 'resistor', typicalValue: 'RC = 2.2 kΩ, RE = 1 kΩ', role: 'RC converts collector current into output voltage; RE stabilizes the DC Q-point.' },
        { id: 'caps', name: 'Coupling & Bypass Capacitors (Cin, Cout, CE)', symbol: 'capacitor', typicalValue: '10 µF – 100 µF', role: 'Cin/Cout block DC bias from entering the source or load; CE boosts AC gain.' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Build the Voltage-Divider Bias Network',
          instruction: 'Wire R1 from +Vcc to the Base, and R2 from Base to Ground. Connect RC from +Vcc to Collector, and RE from Emitter to Ground.',
          connectionNote: 'Measure DC V_CE with no AC signal first—aim for roughly Vcc / 2 (e.g., ~6 V on a 12 V supply).',
        },
        {
          stepNumber: 2,
          title: 'Add Input & Output AC Coupling Capacitors',
          instruction: 'Feed the AC signal through Cin into the Base, and take the amplified output through Cout from the Collector.',
          connectionNote: 'Coupling capacitors prevent the signal source or load from disturbing the transistor’s DC bias point.',
        },
        {
          stepNumber: 3,
          title: 'Toggle Emitter Bypass Capacitor (CE)',
          instruction: 'Connect CE in parallel with RE to compare moderate stabilized gain against high bypassed AC gain.',
          connectionNote: 'Watch the oscilloscope carefully—too much gain with large Vin causes rail clipping!',
        },
      ],
      calculations: [
        {
          id: 'calc-bjt-qpoint',
          title: 'Finding the Voltage-Divider DC Q-Point',
          given: [
            { label: 'Supply Voltage (Vcc)', value: '12.0 V' },
            { label: 'Bias Divider (R1, R2)', value: 'R1 = 33 kΩ, R2 = 10 kΩ' },
            { label: 'Collector & Emitter (RC, RE)', value: 'RC = 2.2 kΩ, RE = 1.0 kΩ, β = 150' },
          ],
          required: 'Thevenin V_th, Collector Current I_CQ, and Collector-Emitter Voltage V_CEQ',
          formula: 'V_th = Vcc·R2/(R1+R2);  I_CQ ≈ (V_th − 0.7)/RE;  V_CEQ = Vcc − I_CQ(RC + RE)',
          substitution: 'V_th = 12×(10/43) = 2.79 V;  I_CQ ≈ 2.0 mA;  V_CEQ = 12 − 2.0mA×3.2kΩ',
          result: 'I_CQ ≈ 2.0 mA,  V_CEQ ≈ 5.6 V (cleanly centered near Vcc/2 = 6.0 V!)',
          rationale:
            'Centering V_CEQ near 6 V gives maximum symmetric voltage headroom before clipping against 12 V or saturation.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'amp-q1',
          type: 'what-if',
          prompt: 'What happens to the output waveform when you connect the Emitter Bypass Capacitor (CE) across RE?',
          options: [
            'AC voltage gain increases sharply (from ~RC/RE to ~RC/re′) while the DC Q-point stays unchanged',
            'The DC Q-point drops immediately into Cutoff',
            'The 180° phase inversion disappears',
            'Voltage gain drops below 1×',
          ],
          correctIndex: 0,
          explanation: 'Capacitor CE acts as an open circuit to DC (preserving bias stability) but shorts AC around RE, maximizing small-signal gain.',
          expectedOutcome: 'Amplitude jumps dramatically; you may need to lower Vin (mV) to avoid clipping.',
        },
        {
          id: 'amp-q2',
          type: 'conceptual',
          prompt: 'Why is the output sine wave of a Common-Emitter amplifier 180° out of phase with the input?',
          options: [
            'Rising Vin increases collector current IC, which increases the drop IC·RC and pulls V_out = Vcc − IC·RC downward',
            'The coupling capacitor flips the signal upside down',
            'Electrons reverse direction through the battery',
            'R1 and R2 invert AC voltages',
          ],
          correctIndex: 0,
          explanation: 'Because V_C = Vcc − I_C·R_C, higher input voltage pulls the collector closer to ground, inverting the signal.',
          expectedOutcome: 'When the sky-blue input trace peaks upward, the amber output trace peaks downward.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'What happens if R2 is reduced too far (e.g., down to 2 kΩ while R1 = 68 kΩ)?',
          hint: 'Calculate V_th = Vcc × R2 / (R1 + R2) and compare against 0.7 V.',
          answer: 'V_th drops below 0.7 V, pushing the BJT into Cutoff where I_CQ = 0 and no amplification occurs.',
        },
      ],
    },
  },
  {
    id: 'bjt-street-light',
    slug: 'bjt-street-light',
    route: '/analog/bjt-street-light',
    category: 'analog',
    title: 'BJT Switching: Automatic Street Light',
    shortDescription:
      'Use an NPN Bipolar Junction Transistor as an electronic switch driven by an LDR light sensor to turn a street light ON at night and OFF in daylight.',
    difficulty: 'Beginner',
    estimatedMinutes: 18,
    previewKind: 'street-light',
    understand: {
      whatItIs:
        'A classic transistor switching circuit where an NPN BJT acts like an automatic, silent, solid-state ON/OFF switch—using a Light Dependent Resistor (LDR) to sense darkness and illuminate a street lamp without human intervention.',
      whyUsed:
        'Unlike amplifiers (which stay in the Active region), digital and automation switches drive a BJT strictly between two extremes: Cutoff (fully OFF, zero wasted power) and Saturation (fully ON, minimal V_CE heat loss).',
      howItWorksSteps: [
        {
          title: 'How the LDR Senses Light & Darkness',
          summary: 'Bright sunlight makes the LDR’s resistance very low (~400 Ω); pitch darkness makes its resistance huge (~120 kΩ).',
          detail:
            'An LDR (photoresistor) is made of semiconductor material (CdS) that releases free charge carriers when photons strike it. More light = more carriers = much lower resistance.',
        },
        {
          title: 'The Voltage Divider Triggers the BJT Base',
          summary: 'The sensitivity potentiometer (R_pot) sits at the top (+Vcc) and the LDR sits at the bottom (GND), with their midpoint wired to the BJT Base.',
          detail:
            'In daylight, low LDR resistance pulls the base voltage down below 0.7 V → BJT enters CUTOFF → street light is OFF. At night, huge LDR resistance lets R_pot pull the base voltage above 0.7 V → base current flows → BJT snaps into SATURATION → street light turns ON!',
        },
        {
          title: 'Cutoff vs. Saturation Switching Efficiency',
          summary: 'A saturated transistor drops only ~0.2 V (V_CE,sat), delivering almost the full battery voltage to the street lamp safely.',
          detail:
            'Turning the sensitivity potentiometer shifts the exact dusk brightness level where V_B crosses 0.7 V, letting you calibrate whether the lamp turns on at early twilight or deep night.',
        },
      ],
      applications: [
        'Automatic municipal street lamps and solar garden lights',
        'Night-vision security camera infrared LED triggers',
        'Smartphone auto-brightness and automatic automotive headlights',
      ],
      keyConcepts: [
        { term: 'Cutoff Region (Switch OPEN)', definition: 'V_B < 0.7 V → I_B = 0, I_C = 0, V_CE ≈ Vcc. The lamp receives zero current.' },
        { term: 'Saturation Region (Switch CLOSED)', definition: 'Sufficient I_B drives I_C to its load-limited maximum and drops V_CE to ~0.2 V.' },
        { term: 'LDR Voltage Divider', definition: 'V_B = Vcc × R_LDR / (R_pot + R_LDR); putting the LDR on the bottom leg creates dark-activated switching.' },
      ],
    },
    construct: {
      components: [
        { id: 'ldr', name: 'Light Dependent Resistor (LDR)', symbol: 'ldr', typicalValue: '400 Ω (Sun) – 120 kΩ (Dark)', role: 'Converts ambient light intensity into a changing electrical resistance.' },
        { id: 'pot', name: 'Sensitivity Potentiometer (R_pot)', symbol: 'resistor', typicalValue: '22 kΩ adjustable', role: 'Forms the top arm of the voltage divider to set the dusk switching threshold.' },
        { id: 'q1', name: 'NPN Switching Transistor (BC547 / 2N2222)', symbol: 'transistor-npn', typicalValue: 'V_BE ≈ 0.7 V, V_CE,sat ≈ 0.2 V', role: 'Amplifies tiny microamp sensor current to switch the full street-lamp current ON/OFF.' },
        { id: 'lamp', name: 'Street Lamp LED + Limiting Resistor', symbol: 'led', typicalValue: 'White/Warm LED + 330 Ω', role: 'Provides street illumination whenever the BJT switches into saturation.' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Wire the Dark-Sensing Voltage Divider',
          instruction: 'Connect R_pot from +Vcc to the Base node (through a 1 kΩ protection resistor) and connect the LDR from the Base node to Ground.',
          connectionNote: 'Swapping R_pot and LDR turns the circuit into a light-activated alarm instead of a dark-activated street light!',
        },
        {
          stepNumber: 2,
          title: 'Connect the NPN Transistor & Street Lamp Load',
          instruction: 'Wire the Emitter to Ground. Connect the LED (in series with its 330 Ω resistor) between +Vcc and the Collector.',
          connectionNote: 'Placing the load on the Collector side (low-side switching) ensures clean saturation at V_CE ≈ 0.2 V.',
        },
        {
          stepNumber: 3,
          title: 'Calibrate the Dusk Threshold',
          instruction: 'Slide ambient light from Day (100%) to Night (0%) and tune R_pot until the lamp clicks ON right at dusk.',
          connectionNote: 'Watch the transfer curve graph to see the crisp Cutoff → Saturation switching transition.',
        },
      ],
      calculations: [
        {
          id: 'calc-street-threshold',
          title: 'Calculating the Switching Threshold Resistance',
          given: [
            { label: 'Supply Voltage (Vcc)', value: '9.0 V' },
            { label: 'Sensitivity Resistor (R_pot)', value: '22 kΩ' },
            { label: 'BJT Turn-On Voltage (V_BE)', value: '0.7 V' },
          ],
          required: 'LDR resistance at the exact turn-on dusk threshold',
          formula: 'V_B = Vcc · R_LDR / (R_pot + R_LDR) = 0.7 V  ⇒  R_LDR = R_pot · 0.7 / (Vcc − 0.7)',
          substitution: 'R_LDR = 22,000 × 0.7 / (9.0 − 0.7) = 15,400 / 8.3',
          result: 'R_LDR ≈ 1.86 kΩ (above 1.86 kΩ at dusk/night, the street light switches ON)',
          rationale:
            'When sunlight drops enough for the LDR to rise above 1.86 kΩ, V_B exceeds 0.7 V and drives the BJT into saturation.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'sl-q1',
          type: 'what-if',
          prompt: 'Why does the street light turn OFF during bright daylight?',
          options: [
            'Bright light lowers LDR resistance dramatically, pulling the BJT base voltage below 0.7 V into Cutoff',
            'Sunlight disconnects the battery from the street lamp',
            'High light increases LDR resistance to infinity',
            'The LED reverses polarity during the day',
          ],
          correctIndex: 0,
          explanation: 'Low LDR resistance shorts the voltage divider node toward ground, starving the BJT base of the 0.7 V needed to conduct.',
          expectedOutcome: 'As ambient light rises toward 100%, V_B falls below 0.65 V, I_C drops to 0 mA, and the lamp shuts OFF.',
        },
        {
          id: 'sl-q2',
          type: 'conceptual',
          prompt: 'How would you modify the circuit if you wanted it to turn ON in bright sunlight (a daylight alarm) instead of at night?',
          options: [
            'Swap the positions of the LDR and the sensitivity potentiometer R_pot in the voltage divider',
            'Remove the emitter ground wire',
            'Replace the 330 Ω resistor with a 10 MΩ resistor',
            'Lower Vcc to 0.5 V',
          ],
          correctIndex: 0,
          explanation: 'Placing the LDR on top (to +Vcc) means low resistance in bright light pulls the base HIGH toward +Vcc, turning the BJT ON in sunlight.',
          expectedOutcome: 'The switching behavior inverts: ON in daylight, OFF in darkness.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'What happens if you increase the sensitivity potentiometer R_pot from 10 kΩ to 45 kΩ?',
          hint: 'Look at V_B = Vcc × R_LDR / (R_pot + R_LDR).',
          answer: 'A larger R_pot requires an even darker sky (higher R_LDR) before V_B reaches 0.7 V, delaying turn-on until later at night.',
        },
      ],
    },
  },
];
