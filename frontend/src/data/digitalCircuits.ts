import { CircuitDefinition } from '../core/models/circuit';
import { DIGITAL_COMBINATIONAL_CIRCUITS } from './digitalCombinationalCircuits';

export const DIGITAL_CIRCUITS: CircuitDefinition[] = [
  {
    id: 'logic-gates-basics',
    slug: 'logic-gates-basics',
    route: '/digital/logic-gates-basics',
    category: 'digital',
    title: 'Logic Gates',
    shortDescription:
      'Master the seven foundational digital logic gates—AND, OR, NOT, NAND, NOR, XOR, and XNOR—with symbols, Boolean expressions, truth tables, and IC numbers.',
    difficulty: 'Beginner',
    estimatedMinutes: 15,
    previewKind: 'logic-gates',
    understand: {
      whatItIs:
        'A logic gate is the elementary building block of every digital system. It accepts one or more binary inputs (0 = LOW / 0 V, 1 = HIGH / +5 V) and produces a single deterministic binary output according to a Boolean rule.',
      whyUsed:
        'Every digital device—from calculators and traffic controllers to modern multi-core CPUs—is constructed by combining basic logic gates into arithmetic, memory, and control circuits.',
      howItWorksSteps: [
        {
          title: 'Basic Gates — AND, OR, NOT',
          summary:
            'AND outputs 1 only when all inputs are 1 (Y = A·B); OR outputs 1 when any input is 1 (Y = A + B); NOT inverts a single input (Y = Ā).',
          detail:
            'These three operations form the core vocabulary of Boolean algebra: conjunction (AND), disjunction (OR), and negation (NOT).',
        },
        {
          title: 'Universal Gates — NAND and NOR',
          summary:
            'NAND is NOT-AND (Y = (A·B)′) and NOR is NOT-OR (Y = (A + B)′). Either gate alone can construct every other logic gate.',
          detail:
            'The small circle (inversion bubble) at the gate output signifies logical inversion. Because NAND and NOR are cheaper and faster in CMOS silicon, they dominate real chip fabrication.',
        },
        {
          title: 'Derived Exclusive Gates — XOR and XNOR',
          summary:
            'XOR outputs 1 when inputs differ (Y = A ⊕ B); XNOR outputs 1 when inputs match (Y = A ⊙ B).',
          detail:
            'XOR is the core of binary addition (Sum = A ⊕ B) and parity generation, while XNOR serves as a 1-bit equality detector.',
        },
        {
          title: 'Reading Truth Tables & 74xx IC Families',
          summary:
            'An n-input gate has 2ⁿ rows in its truth table, and standard 74xx DIP-14 chips package multiple gates per chip.',
          detail:
            'Common 74xx part numbers: 7408 (Quad AND), 7432 (Quad OR), 7404 (Hex NOT), 7400 (Quad NAND), 7402 (Quad NOR), and 7486 (Quad XOR).',
        },
      ],
      applications: [
        'Binary arithmetic units (adders, subtractors, and multipliers)',
        'Digital comparators, multiplexers, encoders, and parity checkers',
        'Alarm interlocks, access-control systems, and microprocessor ALUs',
      ],
      keyConcepts: [
        {
          term: 'Basic Gates (AND, OR, NOT)',
          definition: 'The three elementary Boolean operations from which logical rules are written.',
        },
        {
          term: 'Universal Gates (NAND, NOR)',
          definition: 'Functionally complete gates capable of implementing any Boolean function without other gate types.',
        },
        {
          term: 'Truth Table',
          definition: 'Exhaustive tabular mapping of all 2ⁿ input combinations to their exact output value.',
        },
        {
          term: 'Inversion Bubble',
          definition: 'A small circle on a gate terminal indicating logical complement (0 ↔ 1).',
        },
      ],
    },
    construct: {
      components: [
        {
          id: 'lg-7408',
          name: '74HC08 / 74LS08 Quad 2-Input AND',
          symbol: 'logic-gate',
          typicalValue: 'DIP-14 · VCC=5V (Pin 14), GND (Pin 7)',
          role: 'Provides four independent 2-input AND gates inside one IC package.',
        },
        {
          id: 'lg-7432',
          name: '74HC32 / 74LS32 Quad 2-Input OR',
          symbol: 'logic-gate',
          typicalValue: 'DIP-14 · 4× OR Gates',
          role: 'Outputs HIGH whenever either input A or B is HIGH.',
        },
        {
          id: 'lg-7404',
          name: '74HC04 / 74LS04 Hex Inverter (NOT)',
          symbol: 'logic-gate',
          typicalValue: 'DIP-14 · 6× NOT Gates',
          role: 'Provides six single-input inverters to complement logic signals.',
        },
        {
          id: 'lg-7400-86',
          name: '74HC00 (NAND), 74HC02 (NOR), 74HC86 (XOR)',
          symbol: 'logic-gate',
          typicalValue: 'DIP-14 · Universal & Exclusive Gates',
          role: 'Implements universal synthesis and binary sum / inequality logic.',
        },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Identify Gate Category & Symbol',
          instruction: 'Match the desired Boolean operation to its ANSI/IEEE schematic shape: flat back for AND, curved back for OR, triangle + bubble for NOT, and double curved back for XOR.',
          connectionNote: 'A bubble on the output always inverts the result (AND → NAND, OR → NOR, XOR → XNOR).',
        },
        {
          stepNumber: 2,
          title: 'Write & Verify the Truth Table',
          instruction: 'List all 2ⁿ input combinations (00, 01, 10, 11 for 2 inputs) and determine output Y for every row before wiring.',
          connectionNote: 'For n inputs, there are always 2ⁿ distinct rows in the truth table.',
        },
        {
          stepNumber: 3,
          title: 'Check IC Pinout & Logic Levels',
          instruction: 'Verify VCC (+5 V on Pin 14) and GND (0 V on Pin 7) for standard DIP-14 74xx chips before connecting input switches and LED outputs.',
          connectionNote: 'TTL/CMOS logic defines distinct voltage thresholds for valid LOW (0) and HIGH (1) states with noise margin.',
        },
      ],
      calculations: [
        {
          id: 'calc-tt-rows',
          title: 'Truth Table Size for an n-Input Logic Gate',
          given: [
            { label: 'Number of binary inputs (n)', value: '3 inputs (A, B, C)' },
            { label: 'States per input', value: '2 (Logic 0 or Logic 1)' },
          ],
          required: 'Total unique input combinations (Rows)',
          formula: 'Rows = 2ⁿ',
          substitution: 'Rows = 2³ = 2 × 2 × 2',
          result: '8 rows',
          rationale:
            'Each additional binary input doubles the number of combinations in the truth table (1→2, 2→4, 3→8, 4→16).',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'lgb-q1',
          type: 'conceptual',
          prompt: 'Which gate outputs HIGH (1) only when ALL of its inputs are HIGH (1)?',
          options: ['AND gate', 'OR gate', 'XOR gate', 'NOR gate'],
          correctIndex: 0,
          explanation: 'An AND gate implements logical multiplication (Y = A·B), outputting 1 only when every input is 1.',
          expectedOutcome: 'In the simulator, AND produces Y = 1 only for A = 1, B = 1.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'What happens if you tie both inputs of a 2-input NAND gate together (A = B)?',
          hint: 'Evaluate (A · A)′ for A = 0 and A = 1.',
          answer: 'By the idempotent law A·A = A, so (A·A)′ = Ā — the NAND gate behaves identically to a NOT inverter!',
        },
        {
          question: 'Why are NAND and NOR called universal gates?',
          hint: 'Think about constructing NOT, AND, and OR from a single gate type.',
          answer: 'Because any Boolean function—including NOT, AND, OR, XOR, and XNOR—can be built using ONLY NAND gates (or ONLY NOR gates).',
        },
      ],
    },
  },
  {
    id: 'logic-gates',
    slug: 'logic-gates',
    route: '/digital/logic-gates',
    category: 'digital',
    title: 'Logic Gates Using Pushbuttons',
    shortDescription:
      'Explore AND, OR, NOT, NAND, NOR, XOR, and XNOR gates with tactile pushbutton inputs, live LED outputs, and highlighted truth tables.',
    difficulty: 'Beginner',
    estimatedMinutes: 15,
    previewKind: 'logic-gates',
    understand: {
      whatItIs:
        'Digital logic gates are the fundamental decision-making blocks of every computer, transforming binary voltage inputs (0 = LOW / 0 V, 1 = HIGH / 5 V) into deterministic binary outputs.',
      whyUsed:
        'By combining simple rules like AND, OR, and NOT, engineers build adders, memory cells, safety interlocks, and complete microprocessors.',
      howItWorksSteps: [
        {
          title: 'Binary Logic Levels',
          summary: 'Digital circuits interpret voltages near 0 V as Logic 0 (LOW) and voltages near 5 V as Logic 1 (HIGH).',
          detail:
            'Pushbuttons with pull-down resistors guarantee that an unpressed button reads cleanly as 0 V rather than floating unpredictably.',
        },
        {
          title: 'Basic Gates (AND, OR, NOT)',
          summary: 'AND requires all inputs HIGH; OR requires any input HIGH; NOT inverts its single input.',
          detail:
            'Each gate’s behavior is completely specified by its Truth Table—listing every possible input combination and its exact output.',
        },
        {
          title: 'Inverted & Exclusive Gates (NAND, NOR, XOR, XNOR)',
          summary: 'NAND and NOR invert AND/OR; XOR outputs HIGH only when inputs differ; XNOR checks equality.',
          detail:
            'Notice the small inversion bubble on NAND, NOR, NOT, and XNOR schematic symbols—it always indicates logical inversion.',
        },
      ],
      applications: [
        'Safety interlocks (machine runs only when guard is closed AND start is pressed)',
        'Binary arithmetic units (XOR computes sum bits in half-adders)',
        'Digital comparators and parity error checkers',
      ],
      keyConcepts: [
        { term: 'Truth Table', definition: 'A complete table mapping every combination of binary inputs to the resulting output.' },
        { term: 'Pull-Down Resistor', definition: 'A resistor (typically 10 kΩ) holding an open pushbutton input firmly at Logic 0.' },
        { term: 'Inversion Bubble', definition: 'A small circle on a gate’s output signifying logical NOT.' },
      ],
    },
    construct: {
      components: [
        { id: 'sw', name: 'Pushbutton Switches (A, B)', symbol: 'switch', typicalValue: 'SPST Momentary', role: 'Apply Logic 1 (+5 V) when pressed or Logic 0 via pull-down.' },
        { id: 'ic', name: 'Logic Gate IC (74HC Series)', symbol: 'logic-gate', typicalValue: '74HC08 / 74HC32 / 74HC86', role: 'Evaluates the Boolean function on inputs A and B.' },
        { id: 'r', name: 'Pull-Down & LED Resistors', symbol: 'resistor', typicalValue: '10 kΩ pull-down, 330 Ω LED', role: 'Prevent floating inputs and limit output LED current.' },
        { id: 'led', name: 'Output Indicator LED', symbol: 'led', typicalValue: 'Green 5 mm, Vf ≈ 2.0 V', role: 'Visually indicates Logic 1 (ON) vs Logic 0 (OFF).' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Wire Pull-Down Input Switches',
          instruction: 'Connect each pushbutton from +5 V to the gate input pin, and place a 10 kΩ pull-down resistor from that input pin to Ground.',
          connectionNote: 'Without pull-down resistors, CMOS gate inputs float and pick up stray noise.',
        },
        {
          stepNumber: 2,
          title: 'Power the Logic IC',
          instruction: 'Connect the IC’s VCC pin to +5 V and GND pin to 0 V.',
          connectionNote: 'Always double-check pin 1 notch orientation before applying power.',
        },
        {
          stepNumber: 3,
          title: 'Connect Output Indicator LED',
          instruction: 'Wire a 330 Ω resistor in series with the LED from output Y to Ground.',
          connectionNote: 'When Y = HIGH (5 V), roughly 9 mA illuminates the LED safely.',
        },
      ],
      calculations: [
        {
          id: 'calc-gate-led',
          title: 'Output LED Current from a 5 V Logic Gate',
          given: [
            { label: 'Logic HIGH Output (V_OH)', value: '5.0 V' },
            { label: 'LED Forward Voltage (Vf)', value: '2.0 V' },
            { label: 'Series Resistor (R)', value: '330 Ω' },
          ],
          required: 'Output pin sourcing current (I_OH)',
          formula: 'I_OH = (V_OH − Vf) / R',
          substitution: 'I_OH = (5.0 V − 2.0 V) / 330 Ω = 3.0 V / 330 Ω',
          result: '9.1 mA',
          rationale:
            '9.1 mA is safely below the 20–25 mA per-pin current limit of standard 74HC logic ICs while keeping the LED clearly visible.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'lg-q1',
          type: 'conceptual',
          prompt: 'Which gate outputs HIGH (1) when A = 1 and B = 0, but outputs LOW (0) when both A = 1 and B = 1?',
          options: ['XOR', 'OR', 'AND', 'XNOR'],
          correctIndex: 0,
          explanation: 'XOR (Exclusive-OR) outputs HIGH only when its two inputs are different.',
          expectedOutcome: 'Selecting XOR and toggling A=1, B=1 turns the output LED OFF.',
        },
        {
          id: 'lg-q2',
          type: 'observation',
          prompt: 'When both inputs A and B are LOW (0), which gates still turn the output LED ON?',
          options: ['NAND, NOR, and XNOR', 'AND and OR', 'XOR and AND', 'Only OR'],
          correctIndex: 0,
          explanation: 'NAND(0,0)=1, NOR(0,0)=1, and XNOR(0,0)=1 because both inputs match.',
          expectedOutcome: 'Leaving both buttons unpressed illuminates the LED for NAND, NOR, and XNOR.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'Why must unused CMOS logic gate inputs never be left disconnected?',
          hint: 'Think about electrostatic charge on an ultra-high-impedance gate.',
          answer: 'Floating CMOS inputs drift into the undefined voltage middle zone, causing erratic switching and excessive power draw.',
        },
      ],
    },
  },
  {
    id: 'transistor-logic-gates',
    slug: 'transistor-logic-gates',
    route: '/digital/transistor-logic-gates',
    category: 'digital',
    title: 'Logic Gates Using Transistors',
    shortDescription:
      'Construct NOT, AND, OR, and NAND gates from discrete NPN transistors and calculate base resistors for clean saturation switching.',
    difficulty: 'Foundational',
    estimatedMinutes: 20,
    previewKind: 'transistor-gates',
    understand: {
      whatItIs:
        'A peek inside logic integrated circuits showing how discrete NPN bipolar junction transistors (BJTs) act as electrically controlled switches to build real logic gates.',
      whyUsed:
        'Understanding transistor-level switching bridges analog electronics (Ohm’s law, saturation, base current) with digital abstraction (1s and 0s).',
      howItWorksSteps: [
        {
          title: 'Transistor as a Switch (Cutoff vs. Saturation)',
          summary: 'When base input is 0 V, the transistor is in Cutoff (open switch). When driven above 0.7 V with enough base current, it enters Saturation (closed switch).',
          detail:
            'In saturation, collector-emitter voltage drops to just ~0.2 V, cleanly pulling a node down to Logic 0 or passing supply current to a load.',
        },
        {
          title: 'Inverter (NOT) vs. Series/Parallel Topologies',
          summary: 'A single common-emitter NPN forms a NOT gate; two transistors in series build AND (or NAND); two in parallel build OR.',
          detail:
            'In a NOT or NAND gate, turning on the transistor(s) creates a low-resistance path to ground that steals voltage away from the output node—inverting the logic.',
        },
        {
          title: 'Why Base Resistor Selection Matters',
          summary: 'Rb must be small enough to drive full saturation (Ib ≥ Ic / β) yet large enough to protect the base-emitter junction.',
          detail:
            'If Rb is too high (e.g., 82 kΩ), the transistor gets stuck in its half-on active region, causing weak LED illumination and invalid logic levels.',
        },
      ],
      applications: [
        'Discrete level shifters and microcontroller relay/LED drivers',
        'Foundational concept behind TTL and CMOS digital IC families',
        'Simple hardware interlocks without needing a full logic IC',
      ],
      keyConcepts: [
        { term: 'Saturation Region', definition: 'Operating state where the BJT is fully ON with minimal V_CE(sat) ≈ 0.2 V.' },
        { term: 'Current Gain (β / hFE)', definition: 'Ratio of collector current to base current (typically ~100 for 2N2222 / BC547).' },
        { term: 'Overdrive Factor', definition: 'Supplying 2×–5× the bare minimum base current to guarantee hard saturation.' },
      ],
    },
    construct: {
      components: [
        { id: 'q1', name: 'NPN Transistors (2N2222 / BC547)', symbol: 'transistor-npn', typicalValue: 'β ≈ 100, V_BE ≈ 0.7 V', role: 'Act as voltage-controlled electronic switches.' },
        { id: 'rb', name: 'Base Resistors (Rb)', symbol: 'resistor', typicalValue: '10 kΩ', role: 'Limit base current while supplying enough drive for saturation.' },
        { id: 'rc', name: 'Collector / Load Resistor (Rc)', symbol: 'resistor', typicalValue: '470 Ω', role: 'Limits collector current and defines output HIGH voltage.' },
        { id: 'led', name: 'Output Indicator LED', symbol: 'led', typicalValue: 'Vf ≈ 2.0 V', role: 'Shows whether the transistor gate output is HIGH or LOW.' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Verify Transistor Pinout (E-B-C)',
          instruction: 'Identify Emitter, Base, and Collector leads from the component datasheet before inserting.',
          connectionNote: 'Swapping collector and emitter drastically lowers current gain.',
        },
        {
          stepNumber: 2,
          title: 'Add Base Resistors to Every Input',
          instruction: 'Always connect a 10 kΩ resistor between each input switch and the transistor Base pin.',
          connectionNote: 'Never wire +5 V directly to a BJT base without Rb—it acts like a forward diode to ground and will burn out.',
        },
        {
          stepNumber: 3,
          title: 'Wire Collector Resistor and Output LED',
          instruction: 'For NOT/NAND, connect Rc from +5 V to the collector and take the output from the collector node; for AND/OR, place load at the emitter side.',
          connectionNote: 'Toggle inputs A and B to verify sharp switching between ~0.2 V and ~5 V.',
        },
      ],
      calculations: [
        {
          id: 'calc-base-r',
          title: 'Calculating Base Resistor Rb for Hard Saturation',
          given: [
            { label: 'Supply Voltage (Vcc)', value: '5.0 V' },
            { label: 'Collector Resistor (Rc)', value: '470 Ω' },
            { label: 'Transistor Gain (β)', value: '100' },
            { label: 'Base-Emitter Drop (V_BE)', value: '0.7 V' },
          ],
          required: 'Maximum Rb for saturation and practical overdrive choice',
          formula: 'Ic(sat) = (Vcc − 0.2)/Rc;   Ib(min) = Ic(sat)/β;   Rb = (Vcc − V_BE) / (4 · Ib(min))',
          substitution: 'Ic(sat) = 4.8/470 = 10.2 mA;   Ib(min) = 102 µA;   4·Ib = 408 µA;   Rb = 4.3 V / 0.000408 A',
          result: '10.5 kΩ → Choose standard 10 kΩ base resistor',
          rationale:
            'Using 10 kΩ supplies ~430 µA of base current (≈ 4× minimum), guaranteeing deep saturation across temperature and β tolerances.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'tg-q1',
          type: 'what-if',
          prompt: 'In the Transistor NOT gate, you increase base resistor Rb from 10 kΩ to 100 kΩ while Input A is HIGH. What happens?',
          options: [
            'Base current drops too low to saturate Q1, triggering a weak base drive warning',
            'Transistor switches faster and draws more collector current',
            'Output becomes 10 V',
            'Nothing changes because Rb has no effect on a BJT',
          ],
          correctIndex: 0,
          explanation: 'At 100 kΩ, Ib drops to ~43 µA; multiplied by β=100, Q1 can only sink 4.3 mA—less than the 10.2 mA saturation current.',
          expectedOutcome: 'The simulator flags Weak Base Drive and warns you to reduce Rb.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'Why does a Transistor NOT gate still draw current from Vcc when its output LED is OFF?',
          hint: 'Trace the path from +5 V through Rc and saturated Q1 to Ground.',
          answer: 'When Input A = 1, Q1 turns ON and shunts current directly through Rc to Ground to hold the output node LOW (~0.2 V).',
        },
      ],
    },
  },
  {
    id: 'karnaugh-maps',
    slug: 'karnaugh-maps',
    route: '/digital/karnaugh-maps',
    category: 'digital',
    title: 'Boolean Algebra & Karnaugh Maps',
    shortDescription:
      'Toggle truth table rows and 2- or 3-variable K-map cells, visualize prime implicant groupings in SOP or POS form, and inspect the resulting logic circuit.',
    difficulty: 'Foundational',
    estimatedMinutes: 22,
    previewKind: 'kmap',
    understand: {
      whatItIs:
        'A visual simplification method invented by Maurice Karnaugh that arranges truth table outputs in Gray-code order so adjacent cells differ by only one variable.',
      whyUsed:
        'Unoptimized Boolean formulas waste logic gates, silicon area, power, and propagation delay. K-maps let you spot minimal Sum-of-Products (SOP) or Product-of-Sums (POS) circuits at a glance.',
      howItWorksSteps: [
        {
          title: 'Gray Code Adjacency',
          summary: 'Column headers follow 00, 01, 11, 10—not standard binary—so every neighboring cell changes only one bit.',
          detail:
            'Even opposite edges of the map wrap around and are logically adjacent, allowing groups to bridge across left/right or top/bottom borders.',
        },
        {
          title: 'Power-of-Two Grouping Rules',
          summary: 'Group adjacent 1s (for SOP) or 0s (for POS) into rectangles of size 1, 2, 4, or 8—always making each group as large as possible.',
          detail:
            'A group of 2 eliminates 1 variable; a group of 4 eliminates 2 variables. Overlapping groups are encouraged whenever they make a group larger.',
        },
        {
          title: 'Reading SOP vs. POS Expressions',
          summary: 'SOP groups 1s into AND terms joined by OR (+); POS groups 0s into OR terms joined by AND (·).',
          detail:
            'Each resulting simplified expression maps directly to a two-level logic gate schematic.',
        },
      ],
      applications: [
        'Minimizing combinational logic for 7-segment display decoders',
        'Designing compact state-machine next-state decoders',
        'Verifying Boolean algebra simplifications visually',
      ],
      keyConcepts: [
        { term: 'Minterm (SOP)', definition: 'A product (AND) term corresponding to a single row where the function outputs 1.' },
        { term: 'Maxterm (POS)', definition: 'A sum (OR) term corresponding to a single row where the function outputs 0.' },
        { term: 'Prime Implicant', definition: 'The largest possible power-of-two rectangle that cannot be expanded further.' },
      ],
    },
    construct: {
      components: [
        { id: 'and', name: 'AND Gates (Product Terms)', symbol: 'logic-gate', typicalValue: '74HC08 / 74HC11', role: 'Combine literals within each SOP group.' },
        { id: 'or', name: 'OR Gate (Sum Output)', symbol: 'logic-gate', typicalValue: '74HC32', role: 'Combines all product terms into final output Y.' },
        { id: 'not', name: 'Inverters (NOT Gates)', symbol: 'logic-gate', typicalValue: '74HC04', role: 'Generate complemented variables (A̅, B̅, C̅).' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Fill the Truth Table or K-Map',
          instruction: 'Enter 1s and 0s for each minterm from your problem specification.',
          connectionNote: 'Double-check column 11 vs 10 order on 3-variable maps.',
        },
        {
          stepNumber: 2,
          title: 'Identify Largest Valid Groups',
          instruction: 'Cover all 1s (SOP) or all 0s (POS) with the fewest, largest power-of-two rectangles.',
          connectionNote: 'Drop any variable that takes both 0 and 1 inside a group.',
        },
        {
          stepNumber: 3,
          title: 'Translate Terms into Two-Level Gates',
          instruction: 'Wire one first-level gate per group and feed all group outputs into the final combining gate.',
          connectionNote: 'Count total gates before and after simplification to confirm hardware savings.',
        },
      ],
      calculations: [
        {
          id: 'calc-kmap-3var',
          title: 'Simplifying F(A,B,C) = Σm(2, 3, 6, 7)',
          given: [
            { label: 'Variables', value: '3 (A, B, C)' },
            { label: 'Active Minterms', value: 'm2 (010), m3 (011), m6 (110), m7 (111)' },
            { label: 'Target Form', value: 'Sum of Products (SOP)' },
          ],
          required: 'Minimal Boolean expression',
          formula: 'Group of 4 adjacent cells eliminates 2 variables (A and C change; B stays 1)',
          substitution: "F = A'BC' + A'BC + ABC' + ABC = B(A' + A)(C' + C)",
          result: 'F = B',
          rationale:
            'Instead of four 3-input AND gates and a 4-input OR gate, the entire function collapses to a single wire connected to input B!',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'km-q1',
          type: 'conceptual',
          prompt: 'In a 3-variable K-map, how many variables are eliminated by a valid group of 4 adjacent 1s?',
          options: ['2 variables (leaving a 1-literal term)', '1 variable', '3 variables', '0 variables'],
          correctIndex: 0,
          explanation: 'A group of 2^k cells always eliminates k variables; since 4 = 2², it eliminates 2 variables.',
          expectedOutcome: 'Grouping four 1s yields a single variable such as B or C\'.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'When is POS form simpler to build than SOP form?',
          hint: 'Count how many 0s vs 1s appear in the truth table.',
          answer: 'When a truth table has very few 0s (many 1s), grouping the 0s in POS form typically produces fewer terms and fewer gates.',
        },
      ],
    },
  },
  {
    id: 'universal-gates',
    slug: 'universal-gates',
    route: '/digital/universal-gates',
    category: 'digital',
    title: 'Universal Gates & 4-Variable K-Map',
    shortDescription:
      'Construct NOT, AND, OR, and XOR solely from NAND or NOR gates, and simplify complex logic with an interactive 4-variable Karnaugh map.',
    difficulty: 'Intermediate',
    estimatedMinutes: 25,
    previewKind: 'universal',
    understand: {
      whatItIs:
        'NAND and NOR are called Universal Gates because either type alone can implement every other Boolean operation—paired here with 4-variable K-map minimization for real-world circuits.',
      whyUsed:
        'In IC manufacturing and lab kits, standardizing on a single universal gate IC (like the quad-NAND 74HC00) cuts chip count, lowers cost, and simplifies inventory.',
      howItWorksSteps: [
        {
          title: 'Building a NOT Gate from NAND or NOR',
          summary: 'Tie both inputs of a NAND or NOR gate together to create a clean inverter.',
          detail:
            'Since NAND(A, A) = (A · A)\' = A\' and NOR(A, A) = (A + A)\' = A\', one gate gives instant inversion.',
        },
        {
          title: 'De Morgan’s Transformation',
          summary: 'A NAND gate with inverted inputs behaves like an OR gate; a NOR gate with inverted inputs behaves like an AND gate.',
          detail:
            'By De Morgan’s laws, (A\' · B\')\' = A + B and (A\' + B\')\' = A · B. That allows converting any SOP network directly to NAND-NAND form!',
        },
        {
          title: '4-Variable Karnaugh Maps (16 Cells)',
          summary: 'Extends Gray-code mapping to rows AB (00, 01, 11, 10) and columns CD (00, 01, 11, 10), including corner wrap-around groups.',
          detail:
            'Four corners (m0, m2, m8, m10) are mutually adjacent in a 4-variable K-map and simplify cleanly to B\'D\'.',
        },
      ],
      applications: [
        'NAND-flash memory arrays and ASIC standard-cell libraries',
        'Minimizing IC packages on breadboards using quad 74HC00 (NAND) chips',
        'BCD-to-7-segment decoder synthesis using 4-variable K-maps',
      ],
      keyConcepts: [
        { term: 'Functional Completeness', definition: 'The property of NAND or NOR alone being able to express any truth table.' },
        { term: 'NAND-NAND Equivalence', definition: 'Any two-level AND-OR (SOP) circuit converts gate-for-gate into a two-level NAND-NAND circuit.' },
        { term: 'Toroidal Wrap-Around', definition: 'Top/bottom and left/right edges of a 4-variable K-map are adjacent, including all four corners.' },
      ],
    },
    construct: {
      components: [
        { id: 'nand-ic', name: 'Quad 2-Input NAND IC (74HC00)', symbol: 'logic-gate', typicalValue: '4 NAND gates / package', role: 'Implements NOT, AND, OR, and XOR from one chip.' },
        { id: 'nor-ic', name: 'Quad 2-Input NOR IC (74HC02)', symbol: 'logic-gate', typicalValue: '4 NOR gates / package', role: 'Alternative universal building block for POS designs.' },
        { id: 'led', name: 'Stage & Output LEDs', symbol: 'led', typicalValue: '5 mm LED + 330 Ω', role: 'Let you probe intermediate gate nodes as well as final output.' },
      ],
      steps: [
        {
          stepNumber: 1,
          title: 'Select Universal Gate Family',
          instruction: 'Choose NAND-only (ideal for SOP) or NOR-only (ideal for POS).',
          connectionNote: 'Remember 74HC00 has inputs on pins 1,2 and output on pin 3; 74HC02 reverses output to pin 1!',
        },
        {
          stepNumber: 2,
          title: 'Cascade Intermediate Stages',
          instruction: 'Wire the output of stage 1 directly into the input(s) of stage 2 according to De Morgan’s identity.',
          connectionNote: 'Inspect intermediate node values in the simulator to verify how double inversion cancels out.',
        },
      ],
      calculations: [
        {
          id: 'calc-nand-xor',
          title: 'Gate Count Optimization: XOR Using Only NAND Gates',
          given: [
            { label: 'Target Function', value: 'Y = A ⊕ B = A·B\' + A\'·B' },
            { label: 'Available Gate Type', value: '2-Input NAND only' },
          ],
          required: 'Minimum number of NAND gates needed',
          formula: "G1 = (A·B)';  G2 = (A·G1)';  G3 = (B·G1)';  Y = (G2·G3)'",
          substitution: 'Reusing G1 = (A·B)\' saves one inverter compared to a naive 5-gate build',
          result: '4 NAND gates (fits inside a single 74HC00 chip!)',
          rationale:
            'Because a 74HC00 contains exactly four 2-input NAND gates, this clever 4-gate topology builds a full XOR with zero spare chips.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'ug-q1',
          type: 'conceptual',
          prompt: 'How many 2-input NAND gates are needed to construct a 2-input OR gate?',
          options: ['3 NAND gates', '1 NAND gate', '2 NAND gates', '5 NAND gates'],
          correctIndex: 0,
          explanation: 'Two NAND gates invert A and B into A\' and B\', and a third NAND computes (A\' · B\')\' = A + B.',
          expectedOutcome: 'Selecting NAND + OR in the simulator displays exactly 3 cascaded NAND gates.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'In a 4-variable K-map, what does grouping all four corners (m0, m2, m8, m10) simplify to?',
          hint: 'Write out the binary codes 0000, 0010, 1000, 1010 and check which bits stay constant.',
          answer: 'Bits B and D stay 0 across all four corners while A and C toggle, giving the 2-literal term B\'D\'.',
        },
      ],
    },
  },
  ...DIGITAL_COMBINATIONAL_CIRCUITS,
];
