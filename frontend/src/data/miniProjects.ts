import { CircuitDefinition } from '../core/models/circuit';

/**
 * Extensible Mini Projects registry.
 * Additional practical projects (e.g., Automatic Plant Watering, Smart Dustbin)
 * can be added directly to this array without changing overview or learning layouts.
 */
export const MINI_PROJECTS: CircuitDefinition[] = [
  {
    id: 'audio-equalizer',
    slug: 'audio-equalizer',
    route: '/mini-projects/audio-equalizer',
    category: 'mini-projects',
    title: '3-Band Audio Equalizer (Analog + Digital)',
    shortDescription:
      'Physically simulated 9 V 3-band equalizer on a virtual breadboard: 2N3904 followers, passive RC filters, 16-step E96 resistor ladders, CD4008B 4-bit CMOS adders, CD4067B 16:1 multiplexers, Q_sum/Q_out stage, and live audio playback.',
    difficulty: 'Intermediate',
    estimatedMinutes: 30,
    previewKind: 'audio-eq',
    understand: {
      whatItIs:
        'A 9 V CMOS and 2N3904 3-band analog equalizer simulator where every dB, cutoff frequency, bias voltage, mux swing, and LED bar is solved directly from the physical component values.',
      problemSolved:
        'Demonstrates exact analog RC filtering, BJT impedance buffering, logarithmic 16-step E96 attenuation, and 9 V CMOS binary control with real-time audio equalization and electrical safety checks.',
      workingPrinciple:
        'Audio passes through Q1 into three passive RC filters (257 Hz Bass LP, 257 Hz–3.9 kHz Mid BP, 4.08 kHz Treble HP), QA buffers, 16-step E96 ladders switched by CD4067B 16:1 multiplexers (addressed by DIP switches + 10 kΩ pull-downs + CD4008B adders), QB buffers, and a Q_sum/Q_out stage.',
      whyUsed:
        'Unites real-world analog filter/transistor design with 9 V CMOS digital selection and live headroom verification.',
      howItWorksSteps: [],
      applications: [
        'Home stereo and studio mixing consoles',
        'Live PA sound reinforcement and headphone tuning',
      ],
      keyConcepts: [],
    },
    construct: {
      components: [],
      steps: [],
      calculations: [],
    },
    master: {
      challenges: [],
      whatIfPrompts: [],
    },
  },
  {
    id: 'exam-hall-management',
    slug: 'exam-hall-management',
    route: '/mini-projects/exam-hall-management',
    category: 'mini-projects',
    title: 'Examination Hall Management System',
    shortDescription:
      'A digital logic system (74192, 7485, 7474, 7447) that counts student entry/exit, displays available seats, blocks entry when full, and alerts on unauthorized IDs.',
    difficulty: 'Intermediate',
    estimatedMinutes: 30,
    previewKind: 'exam-hall',
    understand: {
      whatItIs:
        'A standalone 74xx digital logic occupancy management system combining BCD up/down counters, magnitude comparators, a D flip-flop FSM, 7-segment displays, and 4-bit ID validation.',
      problemSolved:
        'Eliminates manual headcount errors, enforces room capacity limits, and blocks unauthorized students from entering the wrong examination hall.',
      workingPrinciple:
        'A 7474 FSM validates the 4-bit student ID (1–10) and checks 7485 comparator feedback before clocking cascaded 74192 BCD up/down counters driving 7447 seven-segment displays.',
      whyUsed:
        'Demonstrates full digital system integration combining combinational validation, sequential FSM control, bidirectional counting, and closed-loop capacity protection.',
      howItWorksSteps: [],
      applications: [
        'Examination halls and testing centers',
        'Controlled electronics labs and auditoriums',
      ],
      keyConcepts: [],
    },
    construct: {
      components: [],
      steps: [],
      calculations: [],
    },
    master: {
      challenges: [],
      whatIfPrompts: [],
    },
  },
  {
    id: 'water-level-detector',
    slug: 'water-level-detector',
    route: '/mini-projects/water-level-detector',
    category: 'mini-projects',
    title: 'Water-Level Detector',
    shortDescription:
      'Monitor tank water levels at Low, Mid, and Full thresholds using conductive probes, NPN transistor switches, LEDs, and an overflow buzzer.',
    difficulty: 'Beginner',
    estimatedMinutes: 20,
    previewKind: 'water-level',
    understand: {
      whatItIs:
        'A practical three-stage liquid level indicator that uses tiny conduction currents through tap water to switch indicator LEDs and sound a tank-full alarm.',
      problemSolved:
        'Prevents rooftop and household water tanks from overflowing and wasting water and electricity while giving clear visibility of remaining reserves.',
      workingPrinciple:
        'Tap water contains dissolved mineral ions that conduct a tiny micro-ampere current between a submerged +9 V reference probe and level sensing wires. Each sensing wire feeds the base of an NPN transistor, which amplifies that tiny signal enough to drive a bright LED or buzzer.',
      whyUsed:
        'Demonstrates how a transistor acts as a sensitive current amplifier for weak real-world sensors—without needing a microcontroller.',
      howItWorksSteps: [
        {
          title: 'Reference Probe at Tank Bottom',
          summary: 'A common +9 V probe sits near the tank floor so the water itself becomes a conductive bridge.',
          detail:
            'Because water resistance is relatively high (tens of kΩ), current through the water is tiny and safe, yet sufficient to bias an NPN transistor base.',
        },
        {
          title: 'Progressive Level Probes (Low, Mid, Full)',
          summary: 'Three probes sit at 25%, 60%, and 90% tank height, each wired to its own transistor stage.',
          detail:
            'As water rises past each probe, that transistor saturates and illuminates its corresponding LED (Emerald → Amber → Red).',
        },
        {
          title: 'Full-Tank Overflow Buzzer',
          summary: 'When the top 90% probe makes contact, Q3 drives both the Full LED and an audible piezo buzzer.',
          detail:
            'Alerting the operator immediately saves thousands of liters of water over a year.',
        },
      ],
      applications: [
        'Domestic overhead water tanks and sump monitoring',
        'Aquarium evaporation alerts and rainwater harvesting barrels',
        'Industrial coolant reservoir level alarms',
      ],
      keyConcepts: [
        { term: 'Transistor Current Amplification', definition: 'A ~50 µA base current through water switches a ~15 mA LED cleanly.' },
        { term: 'Electrolytic Corrosion Mitigation', definition: 'In long-term deployments, stainless steel probes or AC excitation prevent probe oxidation.' },
      ],
    },
    construct: {
      components: [
        { id: 'q', name: '3 × NPN Transistors (BC547 / 2N2222)', symbol: 'transistor-npn', typicalValue: 'β ≈ 100–250', role: 'Amplify tiny probe conduction currents to drive LEDs and buzzer.' },
        { id: 'r', name: '3 × LED Limiting Resistors', symbol: 'resistor', typicalValue: '470 Ω', role: 'Keep LED current near 15 mA from a 9 V battery.' },
        { id: 'led', name: '3 × Indicator LEDs (Low, Mid, Full)', symbol: 'led', typicalValue: 'Green, Amber, Red', role: 'Display tank level at a glance.' },
        { id: 'bz', name: 'Active Piezo Buzzer', symbol: 'buzzer', typicalValue: '9 V DC, 18 mA', role: 'Sounds an alert when water reaches the Full (90%) probe.' },
        { id: 'pr', name: 'Stainless Sensing Probes (4 wires)', symbol: 'probe', typicalValue: 'Bottom Ref + 25/60/90%', role: 'Detect water presence at three heights.' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Build Three Identical Transistor Switch Channels',
          instruction: 'Wire Q1, Q2, and Q3 emitters to Ground, and connect each collector through a 470 Ω resistor and LED to +9 V.',
          connectionNote: 'Keep a 2.2 kΩ protection resistor in series with each transistor base to prevent shorts if probes touch.',
        },
        {
          stepNumber: 2,
          title: 'Add Buzzer to the Full-Level Channel',
          instruction: 'Connect the active buzzer in parallel with the Red LED + resistor branch on Q3’s collector.',
          connectionNote: 'Observe buzzer (+) and (−) polarity.',
        },
        {
          stepNumber: 3,
          title: 'Position Probes Inside the Tank',
          instruction: 'Anchor the +9 V reference wire at the tank bottom, and mount Low, Mid, and Full wires at 25%, 60%, and 90% heights.',
          connectionNote: 'Ensure bare probe tips never touch each other mechanically.',
        },
      ],
      calculations: [
        {
          id: 'calc-water-led',
          title: 'Sizing LED Limiting Resistors for a 9 V Battery',
          given: [
            { label: 'Supply Voltage (Vs)', value: '9.0 V' },
            { label: 'LED Drop (Vf) + V_CE(sat)', value: '2.0 V + 0.2 V = 2.2 V' },
            { label: 'Target LED Current', value: '≈ 15 mA' },
          ],
          required: 'Series resistor R per LED channel',
          formula: 'R = (Vs − Vf − V_CE(sat)) / I',
          substitution: 'R = (9.0 − 2.2) / 0.015 A = 6.8 / 0.015',
          result: '453 Ω → Choose standard 470 Ω resistor',
          rationale:
            '470 Ω yields 14.5 mA per channel, keeping total battery draw under 65 mA even when all three LEDs and the buzzer are active.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'wl-q1',
          type: 'observation',
          prompt: 'Why does the circuit use transistors instead of wiring the LEDs directly through the water probes?',
          options: [
            'Water resistance is too high to supply 15 mA directly, so transistors amplify the tiny probe current',
            'Water conducts too much voltage and would create 230 V AC',
            'LEDs cannot operate in DC circuits without transistors',
            'Transistors turn water into a battery',
          ],
          correctIndex: 0,
          explanation: 'Tap water typically presents tens of kilohms between probes—far too small a current to light an LED directly, but plenty to saturate a BJT.',
          expectedOutcome: 'Even micro-ampere probe conduction cleanly switches full 15 mA LED current.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'What happens if the circuit is tested in pure distilled water?',
          hint: 'Does distilled water contain dissolved ions?',
          answer: 'Pure distilled water is a very poor conductor, so base current may be too weak to turn on the transistors until mineral ions are present.',
        },
      ],
    },
  },
  {
    id: 'automatic-street-light',
    slug: 'automatic-street-light',
    route: '/mini-projects/automatic-street-light',
    category: 'mini-projects',
    title: 'Automatic Street Light (LDR)',
    shortDescription:
      'Switch an outdoor lamp automatically at dusk using a Light-Dependent Resistor voltage divider and NPN transistor driver.',
    difficulty: 'Beginner',
    estimatedMinutes: 18,
    previewKind: 'street-light',
    understand: {
      whatItIs:
        'A light-sensing darkness switch that automatically turns a street lamp ON at dusk and OFF at dawn without manual switches or timers.',
      problemSolved:
        'Eliminates daytime energy waste from forgotten outdoor lights and adapts automatically to seasonal sunset changes and cloudy storms.',
      workingPrinciple:
        'An LDR’s resistance drops sharply in bright light (~2 kΩ) and climbs high in darkness (~200 kΩ). Placing the LDR in the lower half of a voltage divider causes the transistor base voltage to rise above 0.7 V only when ambient light falls below the potentiometer threshold.',
      whyUsed:
        'Shows how resistive sensors pair with a voltage divider and transistor threshold to create real-world automation.',
      howItWorksSteps: [
        {
          title: 'How an LDR Responds to Sunlight',
          summary: 'Photons release charge carriers inside the cadmium-sulfide track, dropping resistance dramatically in daylight.',
          detail:
            'In noon sun, R_LDR is low (~2 kΩ); in darkness, R_LDR jumps up to ~200 kΩ—a 100× resistance swing.',
        },
        {
          title: 'Dark-Activated Voltage Divider',
          summary: 'With potentiometer R_pot on top and LDR on bottom, darkness raises the midpoint node voltage.',
          detail:
            'During daytime, the low-resistance LDR pulls the transistor base close to 0 V (OFF). At dusk, rising R_LDR lifts V_base past 0.75 V, turning the lamp ON.',
        },
        {
          title: 'Threshold Calibration with R_pot',
          summary: 'Adjusting the series potentiometer lets you tune whether the light triggers at early dusk or full night.',
          detail:
            'A lower R_pot value triggers earlier (at higher light levels); a higher R_pot waits for deeper darkness.',
        },
      ],
      applications: [
        'Municipal street lights and solar garden pathway lamps',
        'Automatic dashboard and screen backlight dimming',
        'Porch security lighting and greenhouse shade control',
      ],
      keyConcepts: [
        { term: 'Photoresistor (LDR)', definition: 'A passive sensor whose resistance decreases inversely with incident light intensity.' },
        { term: 'Threshold Calibration', definition: 'Matching a potentiometer to the sensor resistance at the desired switching point.' },
      ],
    },
    construct: {
      components: [
        { id: 'ldr', name: 'Light-Dependent Resistor (LDR)', symbol: 'ldr', typicalValue: '2 kΩ light / 200 kΩ dark', role: 'Senses ambient daylight level.' },
        { id: 'pot', name: 'Sensitivity Potentiometer', symbol: 'resistor', typicalValue: '47 kΩ adjustable', role: 'Forms upper voltage divider arm to set dusk trip point.' },
        { id: 'q1', name: 'NPN Driver Transistor', symbol: 'transistor-npn', typicalValue: 'BC547 / 2N2222', role: 'Switches lamp LED ON once divider voltage exceeds ~0.75 V.' },
        { id: 'lamp', name: 'High-Brightness Street Lamp LED', symbol: 'led', typicalValue: 'White LED + 330 Ω', role: 'Provides illumination automatically at night.' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Wire the LDR Voltage Divider',
          instruction: 'Connect R_pot from +9 V to the base node, and connect the LDR from the base node to Ground.',
          connectionNote: 'Swapping R_pot and LDR turns this into a daylight-activated switch instead.',
        },
        {
          stepNumber: 2,
          title: 'Connect the Transistor Lamp Driver',
          instruction: 'Wire the divider midpoint to Q1 Base, Emitter to Ground, and Collector through 330 Ω + White LED to +9 V.',
          connectionNote: 'Shield the LDR from the LED’s own light so the lamp does not flicker ON and OFF!',
        },
      ],
      calculations: [
        {
          id: 'calc-ldr-divider',
          title: 'Calculating Base Trigger Voltage at Dusk',
          given: [
            { label: 'Supply Voltage (Vs)', value: '9.0 V' },
            { label: 'Potentiometer (R_pot)', value: '47 kΩ' },
            { label: 'LDR Resistance at Dusk', value: '5.5 kΩ' },
          ],
          required: 'Unloaded divider voltage at Q1 Base (V_B)',
          formula: 'V_B = Vs × R_LDR / (R_pot + R_LDR)',
          substitution: 'V_B = 9.0 V × 5.5 kΩ / (47 kΩ + 5.5 kΩ) = 49.5 / 52.5',
          result: '0.94 V (> 0.75 V trigger → Lamp switches ON)',
          rationale:
            'In bright noon light (R_LDR ≈ 2 kΩ), V_B drops to 0.37 V—firmly below 0.7 V so the street lamp stays completely OFF.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'sl-q1',
          type: 'what-if',
          prompt: 'If the street lamp shines directly onto its own LDR sensor at night, what problem occurs?',
          options: [
            'Optical feedback causes the lamp to flicker rapidly ON and OFF',
            'The battery recharges from the LED',
            'LDR resistance rises to infinity',
            'The transistor switches permanently ON forever',
          ],
          correctIndex: 0,
          explanation: 'Lamp light lowers R_LDR → turns lamp OFF → darkness raises R_LDR → turns lamp ON again in a loop.',
          expectedOutcome: 'Always mount the LDR facing upward away from the downward-facing street lamp.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'How would you modify the circuit so the LED turns ON in bright daylight instead of darkness?',
          hint: 'Look at the two resistors in the voltage divider.',
          answer: 'Swap the positions of the LDR and the potentiometer so the LDR sits on the top (+9 V) side of the divider.',
        },
      ],
    },
  },
  {
    id: 'temperature-monitor',
    slug: 'temperature-monitor',
    route: '/mini-projects/temperature-monitor',
    category: 'mini-projects',
    title: 'Temperature Monitoring Alert',
    shortDescription:
      'Detect overheating with an NTC thermistor divider and comparator threshold to activate a thermal warning LED and cooling fan.',
    difficulty: 'Foundational',
    estimatedMinutes: 18,
    previewKind: 'temp-monitor',
    understand: {
      whatItIs:
        'A thermal protection monitor that continuously converts ambient temperature into an analog voltage and triggers an overheat alarm and cooling fan whenever a setpoint is exceeded.',
      problemSolved:
        'Protects power electronics, battery packs, server enclosures, and incubators from thermal damage.',
      workingPrinciple:
        'A Negative Temperature Coefficient (NTC) thermistor decreases in resistance as temperature rises. Paired with a fixed pull-down resistor, higher temperatures push the sensor node voltage above a calibrated reference threshold V_ref, tripping the cooling output.',
      whyUsed:
        'Introduces analog sensor linearization, comparator thresholds, and closed-loop thermal safety.',
      howItWorksSteps: [
        {
          title: 'NTC Thermistor Sensing',
          summary: 'At 25°C the thermistor reads 10 kΩ; by 65°C its resistance drops near 2.1 kΩ.',
          detail:
            'Placing the NTC on the upper side of a 10 kΩ divider makes the sensor voltage rise smoothly as heat increases.',
        },
        {
          title: 'Threshold Comparison',
          summary: 'A comparator (or threshold stage) compares V_sensor against your adjustable temperature setpoint V_ref.',
          detail:
            'Whenever V_sensor ≥ V_ref, the overheat indicator LED and cooling fan driver switch ON immediately.',
        },
      ],
      applications: [
        'Power supply heatsink fan controllers',
        'Lithium-ion battery pack thermal cutoff protection',
        '3D printer and greenhouse temperature alarms',
      ],
      keyConcepts: [
        { term: 'NTC Thermistor', definition: 'Temperature-sensitive resistor whose resistance drops as temperature increases.' },
        { term: 'Comparator Setpoint (V_ref)', definition: 'Reference voltage representing the exact trip temperature.' },
      ],
    },
    construct: {
      components: [
        { id: 'ntc', name: '10 kΩ NTC Thermistor (B=3950)', symbol: 'thermistor', typicalValue: '10 kΩ @ 25°C', role: 'Converts temperature changes into resistance changes.' },
        { id: 'r1', name: 'Fixed Pull-Down Resistor', symbol: 'resistor', typicalValue: '10 kΩ, 1%', role: 'Completes the temperature voltage divider.' },
        { id: 'q1', name: 'Threshold & Fan Driver Stage', symbol: 'transistor-npn', typicalValue: 'Comparator + NPN', role: 'Switches the overheat LED and cooling fan cleanly.' },
        { id: 'led', name: 'Overheat & Normal LEDs', symbol: 'led', typicalValue: 'Red Alert / Emerald OK', role: 'Signal thermal status clearly.' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Assemble the Thermistor Divider',
          instruction: 'Connect the 10 kΩ NTC thermistor from +5 V to V_sensor, and the fixed 10 kΩ resistor from V_sensor to Ground.',
          connectionNote: 'At 25°C both resistances are equal, so V_sensor sits right at 2.50 V.',
        },
        {
          stepNumber: 2,
          title: 'Set the Trip Threshold & Driver',
          instruction: 'Feed V_sensor and the setpoint V_ref into the threshold stage driving the overheat LED and fan.',
          connectionNote: 'In physical builds, adding slight hysteresis prevents rapid fan chatter right at the trip temperature.',
        },
      ],
      calculations: [
        {
          id: 'calc-ntc-25c',
          title: 'Sensor Node Voltage at 25°C vs. 55°C',
          given: [
            { label: 'Supply Voltage (Vs)', value: '5.0 V' },
            { label: 'Pull-Down Resistor (R_fixed)', value: '10 kΩ' },
            { label: 'R_NTC at 25°C / 55°C', value: '10.0 kΩ / 3.0 kΩ' },
          ],
          required: 'V_sensor at room temperature and elevated heat',
          formula: 'V_sensor = Vs × R_fixed / (R_NTC + R_fixed)',
          substitution: 'At 25°C: 5 × 10 / 20 = 2.50 V;   At 55°C: 5 × 10 / 13 = 3.85 V',
          result: 'Rises cleanly from 2.50 V to 3.85 V (+1.35 V swing)',
          rationale:
            'Choosing R_fixed equal to the thermistor’s nominal resistance maximizes voltage sensitivity across the operating range.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'tm-q1',
          type: 'what-if',
          prompt: 'If the ambient temperature rises from 25°C to 65°C, what happens to the NTC thermistor’s resistance and V_sensor?',
          options: [
            'R_NTC decreases sharply, causing V_sensor to rise toward +5 V',
            'R_NTC increases sharply, causing V_sensor to fall to 0 V',
            'Both R_NTC and V_sensor stay fixed at 2.5 V',
            'Supply voltage drops to 2 V',
          ],
          correctIndex: 0,
          explanation: 'NTC stands for Negative Temperature Coefficient: resistance falls as temperature climbs, raising the bottom-resistor share of voltage.',
          expectedOutcome: 'Moving the temperature slider past the threshold triggers the Overheat LED and cooling fan.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'Why do practical thermostats include 1–2°C of hysteresis?',
          hint: 'Imagine temperature hovering at exactly 50.0°C.',
          answer: 'Without hysteresis, tiny noise around 50°C makes the cooling fan click ON and OFF dozens of times per minute.',
        },
      ],
    },
  },
];
