import { CircuitDefinition } from '../core/models/circuit';

/**
 * 14 Mandatory Digital Electronics Combinational & Arithmetic Circuits:
 * Group 2a (5): Half Adder, Full Adder, Half Subtractor, Full Subtractor, Parity Generator & Checker
 * Group 2b (5): 4-Bit Incrementer, 4-Bit Decrementer, 1-Bit Magnitude Comparator, 2-Bit Multiplier, 2-Bit Carry Look-Ahead Adder
 * Group 2c (4): 4-Bit Ripple Carry Adder, 4-Bit Ripple Carry Subtractor, 4-Bit Adder / Subtractor, BCD Adder
 */
export const DIGITAL_COMBINATIONAL_CIRCUITS: CircuitDefinition[] = [
  /* ==========================================================================
   * 1. HALF ADDER
   * ======================================================================== */
  {
    id: 'half-adder',
    slug: 'half-adder',
    route: '/digital/half-adder',
    category: 'digital',
    title: 'Half Adder',
    shortDescription:
      'Add two single binary bits (A and B) using one XOR gate for Sum and one AND gate for Carry — the smallest building block of computer arithmetic.',
    difficulty: 'Beginner',
    estimatedMinutes: 12,
    previewKind: 'digital-arith',
    understand: {
      whatItIs:
        'A Half Adder is the simplest binary adding circuit: it takes two 1-bit inputs (A and B) and produces two 1-bit outputs — Sum (S) and Carry (C).',
      whyUsed:
        'Just like adding single decimal digits by hand (where 5 + 5 = 0 with a carry of 1), computers need a circuit to add two binary digits (where 1 + 1 = 0 with a carry of 1).',
      howItWorksSteps: [
        {
          title: 'Binary Addition Rules for 2 Bits',
          summary: '0+0 = 00, 0+1 = 01, 1+0 = 01, and 1+1 = 10 (Sum = 0, Carry = 1).',
          detail:
            'Look at the Sum column: it is 1 only when A and B are different — that is the exact truth table of an XOR gate (S = A ⊕ B)!',
        },
        {
          title: 'When Does a Carry Happen?',
          summary: 'A carry of 1 is generated only when BOTH A = 1 AND B = 1.',
          detail:
            'That matches an AND gate (C = A · B). Together, just two gates (1 XOR + 1 AND) completely compute 1-bit binary addition!',
        },
        {
          title: 'Why Is It Called a "Half" Adder?',
          summary: 'It has no Carry-In (Cin) input from a previous column.',
          detail:
            'Because it cannot accept a carry coming from a lower bit position, it works for the rightmost (LSB) column, whereas higher columns require a Full Adder.',
        },
      ],
      applications: [
        'LSB (rightmost bit) addition stage inside ALUs and incrementers',
        'Building block inside 2-bit and multi-bit binary multipliers',
        'Combining two Half Adders + one OR gate constructs a Full Adder',
      ],
      keyConcepts: [
        { term: 'Sum Equation (S = A ⊕ B)', definition: 'Outputs 1 when exactly one input bit is 1.' },
        { term: 'Carry Equation (C = A · B)', definition: 'Outputs 1 only when both A and B are 1 (1 + 1 = 2 = 10₂).' },
      ],
    },
    construct: {
      components: [
        { id: 'xor', name: 'Quad 2-Input XOR IC (74HC86)', symbol: 'logic-gate', typicalValue: '1 XOR gate', role: 'Computes the Sum bit S = A ⊕ B.' },
        { id: 'and', name: 'Quad 2-Input AND IC (74HC08)', symbol: 'logic-gate', typicalValue: '1 AND gate', role: 'Computes the Carry bit C = A · B.' },
        { id: 'sw', name: 'Input Switches (A, B)', symbol: 'switch', typicalValue: '2 logic toggles', role: 'Apply Logic 0 (0 V) or Logic 1 (+5 V) to inputs A and B.' },
        { id: 'leds', name: 'Sum & Carry LEDs + 330 Ω', symbol: 'led', typicalValue: 'Green (S), Amber (C)', role: 'Visually display the 2-bit binary result (C S).' },
      ],
      steps: [
        { stepNumber: 1, title: 'Connect Inputs A & B to Both Gates', instruction: 'Split input A to Pin 1 of 74HC86 (XOR) and Pin 1 of 74HC08 (AND); split input B to Pin 2 of both ICs.', connectionNote: 'Power Pin 14 (+5 V) and Pin 7 (GND) on both DIP-14 ICs.' },
        { stepNumber: 2, title: 'Wire Sum & Carry Indicator LEDs', instruction: 'Connect XOR Pin 3 to the Sum LED via 330 Ω, and AND Pin 3 to the Carry LED via 330 Ω.', connectionNote: 'Verify all 4 truth-table rows: 0+0=00, 0+1=01, 1+0=01, 1+1=10.' },
      ],
      calculations: [
        {
          id: 'calc-ha',
          title: 'Evaluating 1 + 1 in a Half Adder',
          given: [{ label: 'Input A', value: '1' }, { label: 'Input B', value: '1' }],
          required: 'Sum (S) and Carry (C)',
          formula: 'S = A ⊕ B,   C = A · B',
          substitution: 'S = 1 ⊕ 1 = 0,   C = 1 · 1 = 1',
          result: 'Binary (C S) = 10₂ = Decimal 2',
          rationale: 'In base-2, the largest single digit is 1, so 1 + 1 wraps to 0 and carries 1 to the 2’s place.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'ha-q1',
          type: 'conceptual',
          prompt: 'Which two basic logic gates are needed to build a Half Adder?',
          options: ['One XOR gate (Sum) and one AND gate (Carry)', 'One OR gate and one NOT gate', 'Two AND gates', 'One NAND gate and one NOR gate'],
          correctIndex: 0,
          explanation: 'Sum is A ⊕ B (XOR) and Carry is A · B (AND).',
          expectedOutcome: 'Toggle A=1 and B=1 to observe Sum=0 and Carry=1.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'Why can’t you chain two Half Adders directly to add two 2-bit numbers without an extra OR gate?',
          hint: 'Think about adding bit 1 (A1 + B1 + Carry from bit 0).',
          answer: 'Bit 1 must add THREE bits (A1, B1, and C0), which requires a Full Adder (two Half Adders plus an OR gate to merge their carries).',
        },
      ],
    },
  },

  /* ==========================================================================
   * 2. FULL ADDER
   * ======================================================================== */
  {
    id: 'full-adder',
    slug: 'full-adder',
    route: '/digital/full-adder',
    category: 'digital',
    title: 'Full Adder',
    shortDescription:
      'Add three single bits (A, B, and Carry-In Cin) to produce Sum and Carry-Out — enabling multi-bit binary addition of any word size.',
    difficulty: 'Beginner',
    estimatedMinutes: 15,
    previewKind: 'digital-arith',
    understand: {
      whatItIs:
        'A Full Adder adds three 1-bit binary inputs — A, B, and a Carry-In (Cin) from the previous stage — producing a Sum (S) and Carry-Out (Cout).',
      whyUsed:
        'Multi-bit numbers (4-bit, 8-bit, 64-bit CPUs) pass carries from right to left. Every bit column after bit 0 must accept Cin, making the Full Adder the universal arithmetic cell.',
      howItWorksSteps: [
        {
          title: 'Two Half Adders + One OR Gate',
          summary: 'Half Adder 1 adds A + B; Half Adder 2 adds that partial sum with Cin; an OR gate combines both carries.',
          detail:
            'Sum = A ⊕ B ⊕ Cin (1 whenever an odd number of inputs are 1). Cout = (A · B) + (Cin · (A ⊕ B)) (1 whenever at least two of the three inputs are 1 — a "majority" detector!).',
        },
        {
          title: 'Counting 0 to 3 in Binary',
          summary: 'Three 1-bit inputs can sum to 0 (00₂), 1 (01₂), 2 (10₂), or 3 (11₂).',
          detail:
            'When A=1, B=1, and Cin=1, the decimal total is 3, which is 11₂ in binary — so BOTH Sum = 1 and Cout = 1 turn ON simultaneously!',
        },
      ],
      applications: [
        'Cascaded in 4-bit, 16-bit, and 64-bit CPU Ripple Carry Adders',
        'High-speed Wallace-tree binary multipliers',
        'Address calculators and DSP accumulator units',
      ],
      keyConcepts: [
        { term: 'Sum (S = A ⊕ B ⊕ Cin)', definition: 'Odd-parity function of the three input bits.' },
        { term: 'Carry-Out (Cout = AB + Cin(A ⊕ B))', definition: 'HIGH whenever two or more inputs are 1.' },
      ],
    },
    construct: {
      components: [
        { id: 'xor', name: '74HC86 Quad XOR IC', symbol: 'logic-gate', typicalValue: '2 XOR gates', role: 'Computes A ⊕ B and final Sum = (A ⊕ B) ⊕ Cin.' },
        { id: 'and', name: '74HC08 Quad AND IC', symbol: 'logic-gate', typicalValue: '2 AND gates', role: 'Generates partial carries A·B and Cin·(A ⊕ B).' },
        { id: 'or', name: '74HC32 Quad OR IC', symbol: 'logic-gate', typicalValue: '1 OR gate', role: 'Combines both partial carries into final Cout.' },
      ],
      steps: [
        { stepNumber: 1, title: 'Build Half Adder 1 (A & B)', instruction: 'Feed A and B into XOR1 (producing P = A ⊕ B) and AND1 (producing G = A · B).', connectionNote: 'P is the partial sum and G is the generated carry.' },
        { stepNumber: 2, title: 'Build Half Adder 2 (P & Cin) + OR Gate', instruction: 'Feed P and Cin into XOR2 for final Sum, and into AND2. OR the outputs of AND1 and AND2 for Cout.', connectionNote: 'Test all 8 input combinations from 000 to 111.' },
      ],
      calculations: [
        {
          id: 'calc-fa',
          title: 'Evaluating 1 + 1 + 1 in a Full Adder',
          given: [{ label: 'A', value: '1' }, { label: 'B', value: '1' }, { label: 'Cin', value: '1' }],
          required: 'Sum (S) and Carry-Out (Cout)',
          formula: 'S = A ⊕ B ⊕ Cin,   Cout = (A·B) + Cin·(A ⊕ B)',
          substitution: 'A⊕B = 0 → S = 0 ⊕ 1 = 1;   Cout = (1·1) + 1·(0) = 1',
          result: 'Cout = 1, Sum = 1 → Binary 11₂ = Decimal 3',
          rationale: 'Three ones sum to 3 (binary 11), lighting both Sum and Cout LEDs.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'fa-q1',
          type: 'conceptual',
          prompt: 'When does a Full Adder produce Cout = 1 and Sum = 0?',
          options: ['When exactly two of the three inputs (A, B, Cin) are 1', 'When all three inputs are 1', 'When all three inputs are 0', 'When only one input is 1'],
          correctIndex: 0,
          explanation: 'Two ones sum to decimal 2 = 10₂, which means Carry-Out = 1 and Sum = 0.',
          expectedOutcome: 'Try A=1, B=0, Cin=1 in the simulator to verify Cout=1 and Sum=0.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'What does a Full Adder behave like if you permanently tie Cin = 0?',
          hint: 'Plug Cin = 0 into S = A ⊕ B ⊕ 0 and Cout = AB + 0.',
          answer: 'It simplifies cleanly to S = A ⊕ B and Cout = A · B — identical to a Half Adder!',
        },
      ],
    },
  },

  /* ==========================================================================
   * 3. HALF SUBTRACTOR
   * ======================================================================== */
  {
    id: 'half-subtractor',
    slug: 'half-subtractor',
    route: '/digital/half-subtractor',
    category: 'digital',
    title: 'Half Subtractor',
    shortDescription:
      'Subtract binary bit B from bit A (A − B) to produce Difference (D) and Borrow (Bout) using XOR, NOT, and AND gates.',
    difficulty: 'Beginner',
    estimatedMinutes: 12,
    previewKind: 'digital-arith',
    understand: {
      whatItIs:
        'A Half Subtractor computes A − B for two 1-bit binary numbers, generating a Difference bit (D) and a Borrow-Out bit (Bout).',
      whyUsed:
        'Introduces binary subtraction and borrowing logic before building multi-bit subtractors and decrementers.',
      howItWorksSteps: [
        {
          title: 'Binary Subtraction Truth Table (A − B)',
          summary: '0−0 = 0 (B=0), 1−0 = 1 (B=0), 1−1 = 0 (B=0), and 0−1 = 1 with Borrow = 1.',
          detail:
            'When subtracting 1 from 0, you must borrow 2 (10₂) from the next higher column: 2 − 1 = 1, leaving Difference = 1 and Borrow = 1.',
        },
        {
          title: 'Compare Half Adder vs. Half Subtractor',
          summary: 'The Difference gate is identical to Sum (D = A ⊕ B); only Borrow adds a NOT gate on A (Bout = A′ · B)!',
          detail:
            'Notice how elegant digital design is: swapping A for A′ on the AND gate transforms a Half Adder into a Half Subtractor.',
        },
      ],
      applications: [
        'LSB stage of binary decrementers and dedicated subtractors',
        'Hardware magnitude difference detectors',
      ],
      keyConcepts: [
        { term: 'Difference (D = A ⊕ B)', definition: '1 when A and B differ, 0 when they match.' },
        { term: 'Borrow (Bout = A′ · B)', definition: '1 only when A = 0 and B = 1 (attempting 0 − 1).' },
      ],
    },
    construct: {
      components: [
        { id: 'xor', name: '74HC86 XOR IC', symbol: 'logic-gate', typicalValue: '1 XOR gate', role: 'Computes Difference D = A ⊕ B.' },
        { id: 'not', name: '74HC04 NOT IC', symbol: 'logic-gate', typicalValue: '1 NOT gate', role: 'Inverts minuend bit A to produce A′.' },
        { id: 'and', name: '74HC08 AND IC', symbol: 'logic-gate', typicalValue: '1 AND gate', role: 'Computes Borrow Bout = A′ · B.' },
      ],
      steps: [
        { stepNumber: 1, title: 'Compute Difference D', instruction: 'Wire inputs A and B to the XOR gate for Difference output D.', connectionNote: 'Difference is identical to a Half Adder Sum.' },
        { stepNumber: 2, title: 'Compute Borrow Bout', instruction: 'Pass A through an inverter (74HC04) to get A′, then AND A′ with B to drive the Borrow LED.', connectionNote: 'Verify Bout lights ONLY when A = 0 and B = 1.' },
      ],
      calculations: [
        {
          id: 'calc-hs',
          title: 'Evaluating 0 − 1 in a Half Subtractor',
          given: [{ label: 'Minuend A', value: '0' }, { label: 'Subtrahend B', value: '1' }],
          required: 'Difference (D) and Borrow (Bout)',
          formula: 'D = A ⊕ B,   Bout = A′ · B',
          substitution: 'D = 0 ⊕ 1 = 1,   Bout = (0′) · 1 = 1 · 1 = 1',
          result: 'D = 1, Borrow = 1 (representing −1 = −2 + 1)',
          rationale: 'Borrowing 1 from the 2’s column adds +2, giving (2 + 0) − 1 = 1 with Borrow = 1.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'hs-q1',
          type: 'observation',
          prompt: 'For which input combination is the Half Subtractor Borrow output equal to 1?',
          options: ['A = 0, B = 1', 'A = 1, B = 0', 'A = 1, B = 1', 'A = 0, B = 0'],
          correctIndex: 0,
          explanation: 'You only need to borrow when subtracting a larger bit (1) from a smaller bit (0): Bout = A′ · B.',
          expectedOutcome: 'Set A=0, B=1 in the simulator to watch both Diff=1 and Borrow=1 illuminate.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'What happens if you accidentally put the NOT gate on input B instead of input A?',
          hint: 'Write out A · B′.',
          answer: 'You would compute the borrow for B − A instead of A − B (lighting Borrow on A=1, B=0).',
        },
      ],
    },
  },

  /* ==========================================================================
   * 4. FULL SUBTRACTOR
   * ======================================================================== */
  {
    id: 'full-subtractor',
    slug: 'full-subtractor',
    route: '/digital/full-subtractor',
    category: 'digital',
    title: 'Full Subtractor',
    shortDescription:
      'Subtract three bits (A − B − Bin) with incoming Borrow-In to output Difference and Borrow-Out for multi-bit subtraction.',
    difficulty: 'Beginner',
    estimatedMinutes: 15,
    previewKind: 'digital-arith',
    understand: {
      whatItIs:
        'A Full Subtractor performs A − B − Bin, accounting for a Borrow-In (Bin) requested by the previous lower bit column, and produces Difference (D) and Borrow-Out (Bout).',
      whyUsed:
        'Just as Full Adders cascade to add multi-bit numbers, Full Subtractors cascade to subtract multi-bit numbers (Ripple Carry Subtractor).',
      howItWorksSteps: [
        {
          title: 'Two Half Subtractors + One OR Gate',
          summary: 'HS1 computes A − B; HS2 subtracts Bin from that partial difference; an OR gate combines both borrows.',
          detail:
            'Difference D = A ⊕ B ⊕ Bin (identical structure to a Full Adder!). Borrow-Out Bout = (A′ · B) + (Bin · (A ⊕ B)′).',
        },
        {
          title: 'Understanding All 8 Cases (0 − 1 − 1 = −2)',
          summary: 'When A=0, B=1, and Bin=1, you subtract 2 from 0 — requiring Borrow-Out = 1 with Difference = 0.',
          detail:
            'Borrowing 1 from the next column provides +2: (2 + 0) − 1 − 1 = 0, leaving D = 0 and Bout = 1!',
        },
      ],
      applications: [
        'Cascaded multi-bit Ripple Carry Subtractors',
        'Dedicated hardware counters and countdown timers',
      ],
      keyConcepts: [
        { term: 'Difference (D = A ⊕ B ⊕ Bin)', definition: 'HIGH when an odd number of {A, B, Bin} are 1.' },
        { term: 'Borrow-Out (Bout = A′B + Bin(A ⊕ B)′)', definition: 'HIGH whenever (B + Bin) > A.' },
      ],
    },
    construct: {
      components: [
        { id: 'xor', name: '74HC86 XOR IC', symbol: 'logic-gate', typicalValue: '2 XOR gates', role: 'Computes A ⊕ B and final Difference D.' },
        { id: 'not', name: '74HC04 NOT IC', symbol: 'logic-gate', typicalValue: '2 NOT gates', role: 'Generates A′ and (A ⊕ B)′ for borrow detection.' },
        { id: 'and', name: '74HC08 AND + 74HC32 OR', symbol: 'logic-gate', typicalValue: '2 AND + 1 OR', role: 'Computes and combines the two borrow conditions into Bout.' },
      ],
      steps: [
        { stepNumber: 1, title: 'Wire First Half Subtractor (A − B)', instruction: 'Compute X = A ⊕ B and B1 = A′ · B.', connectionNote: 'B1 detects if A < B.' },
        { stepNumber: 2, title: 'Wire Second Half Subtractor (X − Bin)', instruction: 'Compute D = X ⊕ Bin and B2 = X′ · Bin, then OR B1 and B2 to produce Bout.', connectionNote: 'Test A=0, B=1, Bin=1 to confirm D=0, Bout=1.' },
      ],
      calculations: [
        {
          id: 'calc-fs',
          title: 'Evaluating 0 − 1 − 1 in a Full Subtractor',
          given: [{ label: 'A', value: '0' }, { label: 'B', value: '1' }, { label: 'Bin', value: '1' }],
          required: 'Difference (D) and Borrow-Out (Bout)',
          formula: 'D = A ⊕ B ⊕ Bin,   Bout = A′B + Bin·(A ⊕ B)′',
          substitution: 'A⊕B = 1 → D = 1 ⊕ 1 = 0;   Bout = (1·1) + 1·(0) = 1',
          result: 'D = 0, Bout = 1 (signed value −2)',
          rationale: 'Since 0 − 1 − 1 = −2, borrowing 1 (= +2) gives remainder 0.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'fs-q1',
          type: 'what-if',
          prompt: 'When A = 1, B = 1, and Bin = 1, what are the Difference (D) and Borrow-Out (Bout) outputs?',
          options: ['D = 1 and Bout = 1 (since 1 − 1 − 1 = −1)', 'D = 0 and Bout = 0', 'D = 1 and Bout = 0', 'D = 0 and Bout = 1'],
          correctIndex: 0,
          explanation: '1 − 1 − 1 = −1, which requires borrowing 2 from the next column: (2 + 1) − 2 = 1 → D=1, Bout=1.',
          expectedOutcome: 'Toggle A=1, B=1, Bin=1 to see both Difference and Borrow-Out LEDs turn ON.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'When is Bout = 0 even though Bin = 1?',
          hint: 'Check when A is large enough to cover B + Bin.',
          answer: 'When A = 1 and B = 0: 1 − 0 − 1 = 0, so A pays off the incoming borrow with zero borrow-out needed!',
        },
      ],
    },
  },

  /* ==========================================================================
   * 5. PARITY GENERATOR & CHECKER
   * ======================================================================== */
  {
    id: 'parity-gen-checker',
    slug: 'parity-gen-checker',
    route: '/digital/parity-gen-checker',
    category: 'digital',
    title: 'Parity Generator & Checker',
    shortDescription:
      'Detect single-bit transmission errors across noisy digital wires by appending an Even or Odd XOR parity bit at the sender and verifying it at the receiver.',
    difficulty: 'Beginner',
    estimatedMinutes: 16,
    previewKind: 'logic-gates',
    understand: {
      whatItIs:
        'A two-part digital error-detection system: the Parity Generator adds one extra check bit (P) to a 3-bit message before sending, and the Parity Checker inspects all 4 received bits to flag if noise flipped any bit.',
      whyUsed:
        'Electrical interference on cables, memory buses, and serial links (UART, RAM ECC) can accidentally flip a 0 into a 1. Parity checking catches single-bit corruption instantly with just a chain of XOR gates.',
      howItWorksSteps: [
        {
          title: 'Even Parity vs. Odd Parity',
          summary: 'Even parity forces the total number of 1s in the transmitted 4-bit packet to be EVEN; Odd parity forces it to be ODD.',
          detail:
            'For 3 data bits (D2, D1, D0), an XOR chain P_even = D2 ⊕ D1 ⊕ D0 outputs 1 whenever the data has an odd count of 1s—adding that 1 makes the total count of 1s even! Adding a NOT gate creates Odd Parity.',
        },
        {
          title: 'Catching a Flipped Bit at the Receiver',
          summary: 'The receiver XORs all 4 arriving bits (D2 ⊕ D1 ⊕ D0 ⊕ P). Under Even Parity, a clean packet ALWAYS evaluates to 0!',
          detail:
            'If noise flips ANY single bit (data OR parity bit), the total count of 1s switches from even to odd, immediately raising Error Flag E = 1.',
        },
      ],
      applications: [
        'UART / RS-232 serial communication frames',
        'ECC server memory and CPU L1/L2 cache integrity checks',
        'Industrial Modbus and barcode error checking',
      ],
      keyConcepts: [
        { term: 'Even Parity Generator', definition: 'P = D2 ⊕ D1 ⊕ D0 so total 1s in {D2, D1, D0, P} is always even (0, 2, or 4).' },
        { term: 'Parity Error Checker', definition: 'E = R2 ⊕ R1 ⊕ R0 ⊕ Rp; E = 0 means valid packet, E = 1 means single-bit error detected.' },
      ],
    },
    construct: {
      components: [
        { id: 'xor-tx', name: '74HC86 XOR Gates (Generator)', symbol: 'logic-gate', typicalValue: '2 XOR gates', role: 'Computes parity bit P = D2 ⊕ D1 ⊕ D0 at transmitter.' },
        { id: 'xor-rx', name: '74HC86 XOR Gates (Checker)', symbol: 'logic-gate', typicalValue: '3 XOR gates', role: 'Checks all 4 received bits to flag E = 1 on mismatch.' },
        { id: 'led-err', name: 'Error Alarm LED', symbol: 'led', typicalValue: 'Red LED + 330 Ω', role: 'Lights immediately whenever a channel bit flip is detected.' },
      ],
      steps: [
        { stepNumber: 1, title: 'Build the 3-Bit Generator', instruction: 'Cascade two XOR gates to compute P = (D2 ⊕ D1) ⊕ D0 (invert P for Odd Parity).', connectionNote: 'Transmit all 4 bits [D2, D1, D0, P] to the receiver.' },
        { stepNumber: 2, title: 'Build the 4-Bit Checker', instruction: 'XOR all four received lines together to drive the Error Flag LED.', connectionNote: 'Test by injecting a single bit flip on any channel line and watching the Error LED light up.' },
      ],
      calculations: [
        {
          id: 'calc-parity',
          title: 'Even Parity Packet for Data 101₂',
          given: [{ label: 'Data Bits (D2 D1 D0)', value: '1 0 1 (two 1s)' }, { label: 'Mode', value: 'Even Parity' }],
          required: 'Generated Parity Bit P and Receiver Check E (with 1-bit error on D1)',
          formula: 'P = D2 ⊕ D1 ⊕ D0;   E = R2 ⊕ R1 ⊕ R0 ⊕ Rp',
          substitution: 'P = 1 ⊕ 0 ⊕ 1 = 0 → Sent: 1010. Noise flips D1 → Received: 1110 → E = 1⊕1⊕1⊕0',
          result: 'E = 1 (Transmission Error Detected!)',
          rationale: 'Received packet 1110 has three 1s (odd), violating the Even Parity rule.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'par-q1',
          type: 'conceptual',
          prompt: 'Under Even Parity, what parity bit P is generated for the 3-bit data word 111?',
          options: ['P = 1 (making four 1s total, which is even)', 'P = 0 (leaving three 1s)', 'P = 11', 'Parity cannot work on all-1s data'],
          correctIndex: 0,
          explanation: '1 ⊕ 1 ⊕ 1 = 1, so appending P = 1 creates 1111 (4 ones = even).',
          expectedOutcome: 'Set Data = 111 in Even mode to confirm P = 1 and Error = 0.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'What is the main limitation of a single parity bit if TWO bits flip simultaneously during transmission?',
          hint: 'Does flipping two bits change an even count into an odd count?',
          answer: 'Two simultaneous bit flips keep the total count of 1s even, so a single parity bit misses double-bit errors (which is why CRC and Hamming codes exist).',
        },
      ],
    },
  },

  /* ==========================================================================
   * 6. 2b — 4-BIT INCREMENTER
   * ======================================================================== */
  {
    id: 'incrementer-4bit',
    slug: 'incrementer-4bit',
    route: '/digital/incrementer-4bit',
    category: 'digital',
    title: '4-Bit Incrementer',
    shortDescription:
      'Add exactly +1 to any 4-bit binary number (A + 1) using a fast cascade of 4 Half Adders with Logic 1 tied to the LSB carry input.',
    difficulty: 'Foundational',
    estimatedMinutes: 14,
    previewKind: 'digital-arith',
    understand: {
      whatItIs:
        'A 4-Bit Incrementer takes a 4-bit binary input A3 A2 A1 A0 (0 to 15) and outputs A + 1 along with a Carry-Out overflow flag when wrapping from 15 (1111) back to 0 (0000).',
      whyUsed:
        'Inside every CPU, the Program Counter (PC) must step forward by +1 after every instruction fetch. Using 4 simple Half Adders instead of Full Adders cuts transistor count and power in half!',
      howItWorksSteps: [
        {
          title: 'Why Only Half Adders Are Needed',
          summary: 'Because you are only adding a constant +1 (not a second 4-bit number B), each bit column only adds two bits: Ai and the incoming carry!',
          detail:
            'Bit 0 receives a hardwired Logic 1 (+5 V) as its carry-in, so S0 = A0 ⊕ 1 = A0′ (the LSB always toggles!) and C1 = A0 · 1 = A0. Each higher stage adds Ai + Ci.',
        },
        {
          title: 'Carry Propagation & Wrap-Around Overflow',
          summary: 'When A = 0111 (7), the carry ripples through three trailing 1s to flip bit 3, producing 1000 (8).',
          detail:
            'When A = 1111 (15), the carry ripples across all 4 Half Adders, producing Result = 0000 and Carry-Out = 1 (16 in 5-bit binary: 10000₂).',
        },
      ],
      applications: [
        'CPU Program Counter (PC ← PC + 1) instruction stepping',
        'Loop index counters and FIFO memory write pointers',
        'Digital stopwatch and frequency-counter registers',
      ],
      keyConcepts: [
        { term: 'Constant Carry Injection', definition: 'Hardwiring Cin = 1 at bit 0 performs +1 without any B input register.' },
        { term: 'Half-Adder Cascade', definition: 'Each stage computes Si = Ai ⊕ Ci and Ci+1 = Ai · Ci.' },
      ],
    },
    construct: {
      components: [
        { id: 'ha4', name: '4 × Half Adders (74HC86 + 74HC08)', symbol: 'logic-gate', typicalValue: '4 XOR + 4 AND gates', role: 'Increment each bit and ripple carry left when Ai = 1.' },
        { id: 'in4', name: '4-Bit Input Switch Bank (A3..A0)', symbol: 'switch', typicalValue: '4 DIP switches', role: 'Sets the 4-bit binary number 0–15.' },
        { id: 'out5', name: '4 Result LEDs + Overflow LED', symbol: 'led', typicalValue: 'S3..S0 + Cout', role: 'Displays A + 1 in binary.' },
      ],
      steps: [
        { stepNumber: 1, title: 'Tie Logic 1 (+5 V) to HA0', instruction: 'Feed A0 and constant Logic 1 into Half Adder 0.', connectionNote: 'Notice S0 is always the inverse of A0.' },
        { stepNumber: 2, title: 'Chain Carry Outputs Leftward', instruction: 'Connect C1 → HA1, C2 → HA2, and C3 → HA3; bring C4 out as the Overflow indicator.', connectionNote: 'Test A = 0111 (7) → 1000 (8) and A = 1111 (15) → 0000 with Cout = 1.' },
      ],
      calculations: [
        {
          id: 'calc-inc',
          title: 'Incrementing 0111₂ (7) by +1',
          given: [{ label: 'Input A (A3 A2 A1 A0)', value: '0 1 1 1 (Decimal 7)' }],
          required: 'Incremented 4-bit sum S3..S0 and Cout',
          formula: 'Si = Ai ⊕ Ci,   Ci+1 = Ai · Ci   (with C0 = 1)',
          substitution: 'Bit0: 1+1→S0=0,C1=1; Bit1: 1+1→S1=0,C2=1; Bit2: 1+1→S2=0,C3=1; Bit3: 0+1→S3=1,C4=0',
          result: '1000₂ (Decimal 8), Cout = 0',
          rationale: 'Carry ripples past all consecutive trailing 1s until it lands on the first 0.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'inc-q1',
          type: 'what-if',
          prompt: 'What does a 4-Bit Incrementer output when the input is A = 1111₂ (15)?',
          options: ['S = 0000 and Cout = 1', 'S = 1111 and Cout = 1', 'S = 1110 and Cout = 0', 'S = 0001 and Cout = 0'],
          correctIndex: 0,
          explanation: '15 + 1 = 16 = 10000₂, so the 4-bit sum wraps to 0000 and Carry-Out asserts 1.',
          expectedOutcome: 'Set all four input bits to 1 to watch the carry ripple all the way to Cout = 1.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'Why does the least significant bit S0 ALWAYS flip compared to A0?',
          hint: 'Evaluate A0 ⊕ 1.',
          answer: 'Adding 1 always changes an even number to odd and odd to even, so S0 = A0′ unconditionally.',
        },
      ],
    },
  },

  /* ==========================================================================
   * 7. 2b — 4-BIT DECREMENTER
   * ======================================================================== */
  {
    id: 'decrementer-4bit',
    slug: 'decrementer-4bit',
    route: '/digital/decrementer-4bit',
    category: 'digital',
    title: '4-Bit Decrementer',
    shortDescription:
      'Subtract exactly −1 from any 4-bit binary number (A − 1) using 4 cascaded Half Subtractors with Borrow-In tied to 1.',
    difficulty: 'Foundational',
    estimatedMinutes: 14,
    previewKind: 'digital-arith',
    understand: {
      whatItIs:
        'A 4-Bit Decrementer computes A − 1 for any 4-bit input A3 A2 A1 A0 (0–15) and asserts a Borrow-Out (underflow) flag when subtracting 1 from 0000.',
      whyUsed:
        'Essential for hardware countdown timers, stack-pointer push operations (SP ← SP − 1), and down-counters inside microcontrollers.',
      howItWorksSteps: [
        {
          title: 'Half-Subtractor Chain with Bin = 1',
          summary: 'Hardwiring Bin = 1 into the LSB Half Subtractor subtracts 1 without needing a second operand.',
          detail:
            'Each stage computes Di = Ai ⊕ Bi and passes a borrow leftward only when Ai = 0 AND Bi = 1 (Bi+1 = Ai′ · Bi).',
        },
        {
          title: 'Borrow Ripple Across Trailing Zeros',
          summary: 'Just as an incrementer ripples carry across trailing 1s, a decrementer ripples borrow across trailing 0s!',
          detail:
            'For example, 1000 (8) − 1 ripples borrow across bits 0, 1, and 2 until it clears bit 3, producing 0111 (7). At 0000 − 1, it wraps to 1111 (−1 in 2’s complement) with Borrow-Out = 1.',
        },
      ],
      applications: [
        'CPU Stack Pointer decrementing on PUSH / CALL instructions',
        'Countdown timers and PWM period counters',
        'DMA remaining-byte transfer counters',
      ],
      keyConcepts: [
        { term: 'Borrow Propagation', definition: 'Bi+1 = Ai′ · Bi — borrow continues leftward as long as input bits are 0.' },
        { term: 'Underflow Wrap (0000 − 1)', definition: 'Produces 1111₂ with Borrow-Out = 1 (signaling −1 / underflow).' },
      ],
    },
    construct: {
      components: [
        { id: 'hs4', name: '4 × Half Subtractors', symbol: 'logic-gate', typicalValue: '4 XOR + 4 NOT + 4 AND', role: 'Subtracts 1 and propagates borrow across zero bits.' },
        { id: 'in4', name: '4-Bit Input Toggles (A3..A0)', symbol: 'switch', typicalValue: '4 logic inputs', role: 'Sets the starting 4-bit value 0–15.' },
      ],
      steps: [
        { stepNumber: 1, title: 'Inject Borrow = 1 at Bit 0', instruction: 'Feed A0 and constant Logic 1 into HS0.', connectionNote: 'D0 = A0′, and B1 = A0′ (borrows whenever A0 was 0).' },
        { stepNumber: 2, title: 'Cascade Borrow Leftward to Bit 3', instruction: 'Wire B1 → HS1, B2 → HS2, B3 → HS3, and display B4 as Underflow/Borrow-Out.', connectionNote: 'Test A = 1000 (8) → 0111 (7) and A = 0000 (0) → 1111 with Bout = 1.' },
      ],
      calculations: [
        {
          id: 'calc-dec',
          title: 'Decrementing 1000₂ (8) by −1',
          given: [{ label: 'Input A', value: '1 0 0 0 (Decimal 8)' }],
          required: 'Decremented output D3..D0 and Bout',
          formula: 'Di = Ai ⊕ Bi,   Bi+1 = Ai′ · Bi   (with B0 = 1)',
          substitution: 'Bit0: 0−1→D0=1,B1=1; Bit1: 0−1→D1=1,B2=1; Bit2: 0−1→D2=1,B3=1; Bit3: 1−1→D3=0,B4=0',
          result: '0111₂ (Decimal 7), Bout = 0',
          rationale: 'Borrow cascades through all trailing 0s and stops as soon as it borrows from the 1 at bit 3.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'dec-q1',
          type: 'observation',
          prompt: 'For which input value does the 4-Bit Decrementer assert Borrow-Out (Underflow) = 1?',
          options: ['Only when A = 0000₂ (0)', 'When A = 1111₂ (15)', 'For every even number', 'Whenever A3 = 1'],
          correctIndex: 0,
          explanation: 'Borrow only reaches past bit 3 if every single bit A0..A3 is 0 (0 − 1 = −1).',
          expectedOutcome: 'Set A = 0000 in the simulator to observe D = 1111 and Bout = 1.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'How else can a 4-bit adder perform A − 1 without Half Subtractors?',
          hint: 'What is −1 in 4-bit 2’s complement binary?',
          answer: 'Add 1111₂ (−1 in 2’s complement) to A using a standard 4-bit adder!',
        },
      ],
    },
  },

  /* ==========================================================================
   * 8. 2b — 1-BIT MAGNITUDE COMPARATOR
   * ======================================================================== */
  {
    id: 'magnitude-comparator-1bit',
    slug: 'magnitude-comparator-1bit',
    route: '/digital/magnitude-comparator-1bit',
    category: 'digital',
    title: '1-Bit Magnitude Comparator',
    shortDescription:
      'Compare two binary bits A and B to assert exactly one of three mutually exclusive outputs: A > B, A = B, or A < B.',
    difficulty: 'Beginner',
    estimatedMinutes: 12,
    previewKind: 'logic-gates',
    understand: {
      whatItIs:
        'A combinational logic circuit that compares the numerical magnitude of two 1-bit binary inputs (A and B) and lights exactly one of three flags: Greater (A > B), Equal (A = B), or Less (A < B).',
      whyUsed:
        'Every "if (x > y)" branch instruction in a CPU, digital thermostat setpoint, and sorting hardware relies on magnitude comparators.',
      howItWorksSteps: [
        {
          title: 'Three Simple Boolean Rules',
          summary: 'A > B is A · B′; A < B is A′ · B; and A = B is A ⊙ B (XNOR).',
          detail:
            'Since single bits can only be 0 or 1: A > B happens ONLY when A=1 and B=0; A < B happens ONLY when A=0 and B=1; and A = B happens when both are 0 or both are 1 (XNOR).',
        },
        {
          title: 'Mutually Exclusive Outputs',
          summary: 'For every possible input pair, EXACTLY ONE of the three output LEDs is HIGH (1) and the other two are LOW (0).',
          detail:
            'This one-hot property makes magnitude comparators clean to cascade into 4-bit IC comparators like the 74HC85.',
        },
      ],
      applications: [
        'CPU branch comparison flags (Zero / Greater / Less)',
        'Digital thermostat & water-level threshold controllers',
        'PWM duty-cycle generators comparing counter against target',
      ],
      keyConcepts: [
        { term: 'A > B (A · B′)', definition: 'HIGH only when A = 1 and B = 0.' },
        { term: 'A = B (A ⊙ B = A′B′ + AB)', definition: 'XNOR gate — HIGH when both bits are identical.' },
        { term: 'A < B (A′ · B)', definition: 'HIGH only when A = 0 and B = 1.' },
      ],
    },
    construct: {
      components: [
        { id: 'not', name: '74HC04 NOT IC', symbol: 'logic-gate', typicalValue: '2 NOT gates', role: 'Creates A′ and B′ for inequality detection.' },
        { id: 'and', name: '74HC08 AND IC', symbol: 'logic-gate', typicalValue: '2 AND gates', role: 'Computes A > B (A·B′) and A < B (A′·B).' },
        { id: 'xnor', name: '74HC266 XNOR Gate (or NOR of > and <)', symbol: 'logic-gate', typicalValue: '1 XNOR gate', role: 'Computes equality A = B.' },
      ],
      steps: [
        { stepNumber: 1, title: 'Wire Greater & Less Gates', instruction: 'Feed A and B′ into AND1 (A > B), and feed A′ and B into AND2 (A < B).', connectionNote: 'Notice both AND gates can never be 1 at the same time.' },
        { stepNumber: 2, title: 'Wire Equality (XNOR) Gate', instruction: 'Feed A and B into an XNOR gate (or NOR the A>B and A<B outputs!) to drive the A = B LED.', connectionNote: 'Verify that for all 4 combinations, exactly one LED lights.' },
      ],
      calculations: [
        {
          id: 'calc-cmp',
          title: 'Comparing A = 1 and B = 0',
          given: [{ label: 'A', value: '1' }, { label: 'B', value: '0' }],
          required: 'Outputs (A > B), (A = B), (A < B)',
          formula: '(A>B) = A·B′,  (A=B) = A ⊙ B,  (A<B) = A′·B',
          substitution: '(A>B) = 1·1 = 1;  (A=B) = 0;  (A<B) = 0·0 = 0',
          result: 'A > B = 1 (Active), A = B = 0, A < B = 0',
          rationale: 'Exactly one condition holds true.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'cmp-q1',
          type: 'conceptual',
          prompt: 'Which single 2-input logic gate directly implements the A = B (Equality) output of a 1-bit comparator?',
          options: ['XNOR gate', 'XOR gate', 'AND gate', 'NAND gate'],
          correctIndex: 0,
          explanation: 'XNOR outputs 1 whenever both inputs are equal (0,0 or 1,1).',
          expectedOutcome: 'Test (0,0) and (1,1) to verify A = B lights up.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'Can you derive the A = B output without an XNOR gate if you already have (A > B) and (A < B)?',
          hint: 'If A is neither greater than B nor less than B, what must it be?',
          answer: 'Yes! Simply connect (A > B) and (A < B) to a 2-input NOR gate: (A=B) = ((A>B) + (A<B))′.',
        },
      ],
    },
  },

  /* ==========================================================================
   * 9. 2b — 2-BIT BINARY MULTIPLIER
   * ======================================================================== */
  {
    id: 'multiplier-2bit',
    slug: 'multiplier-2bit',
    route: '/digital/multiplier-2bit',
    category: 'digital',
    title: '2-Bit Binary Multiplier',
    shortDescription:
      'Multiply two 2-bit numbers (A1A0 × B1B0) into a 4-bit product (P3P2P1P0, up to 3 × 3 = 9) using 4 AND gates and 2 Half Adders.',
    difficulty: 'Foundational',
    estimatedMinutes: 18,
    previewKind: 'digital-arith',
    understand: {
      whatItIs:
        'A combinational hardware multiplier that multiplies two 2-bit binary numbers A (0–3) and B (0–3) instantaneously in hardware to produce a 4-bit binary product P3 P2 P1 P0 (0–9).',
      whyUsed:
        'Demonstrates how binary multiplication is literally identical to grade-school long multiplication — except multiplying two single bits is just a single AND gate!',
      howItWorksSteps: [
        {
          title: 'Step 1: Four Partial Products via 4 AND Gates',
          summary: 'Multiplying two 1-bit digits (0×0=0, 0×1=0, 1×0=0, 1×1=1) IS an AND gate!',
          detail:
            'We compute all 4 partial products simultaneously: A0·B0 (weight 1), A1·B0 & A0·B1 (weight 2), and A1·B1 (weight 4).',
        },
        {
          title: 'Step 2: Sum Shifted Columns with 2 Half Adders',
          summary: 'P0 = A0·B0 directly; HA1 adds (A1·B0 + A0·B1) for P1; HA2 adds (A1·B1 + Carry1) for P2 and P3!',
          detail:
            'Check the maximum case: 3 × 3 = 11₂ × 11₂. All four partial products are 1 → P0=1, HA1 gives P1=0 C1=1, HA2 adds 1+1 to give P2=0 P3=1 → 1001₂ = 9!',
        },
      ],
      applications: [
        'Digital Signal Processing (DSP) audio & image filters',
        'GPU shader matrix multiplication units',
        'Microcontroller hardware MUL instructions',
      ],
      keyConcepts: [
        { term: 'Bitwise Partial Product (Ai · Bj)', definition: 'Every 1-bit × 1-bit multiplication is implemented by one AND gate.' },
        { term: 'Output Width (2 + 2 = 4 bits)', definition: 'Multiplying an N-bit number by an M-bit number requires up to N + M output bits (max 3 × 3 = 9 = 1001₂).' },
      ],
    },
    construct: {
      components: [
        { id: 'and4', name: '74HC08 Quad AND IC', symbol: 'logic-gate', typicalValue: '4 AND gates', role: 'Generates all four partial products A0B0, A1B0, A0B1, A1B1.' },
        { id: 'ha2', name: '2 × Half Adders (74HC86 + 74HC08)', symbol: 'logic-gate', typicalValue: '2 XOR + 2 AND', role: 'Sums the shifted partial-product columns into P1, P2, P3.' },
      ],
      steps: [
        { stepNumber: 1, title: 'Generate All 4 Partial Products', instruction: 'Use all 4 gates of one 74HC08 IC to compute A0B0, A1B0, A0B1, and A1B1.', connectionNote: 'A0B0 routes directly to LSB output LED P0.' },
        { stepNumber: 2, title: 'Add Shifted Columns', instruction: 'Feed A1B0 and A0B1 into HA1 (Sum = P1, Carry = C1). Feed A1B1 and C1 into HA2 (Sum = P2, Carry = P3).', connectionNote: 'Test 3 × 3 (11 × 11) to verify output 1001₂ = 9.' },
      ],
      calculations: [
        {
          id: 'calc-mul',
          title: 'Hardware Multiplication of 3 × 2 (11₂ × 10₂)',
          given: [{ label: 'A (A1 A0)', value: '1 1 (Decimal 3)' }, { label: 'B (B1 B0)', value: '1 0 (Decimal 2)' }],
          required: '4-bit Product P3 P2 P1 P0',
          formula: 'P0=A0B0;  (C1,P1)=HA(A1B0,A0B1);  (P3,P2)=HA(A1B1,C1)',
          substitution: 'A0B0=0, A1B0=0, A0B1=1, A1B1=1 → P0=0; HA1(0,1)→P1=1,C1=0; HA2(1,0)→P2=1,P3=0',
          result: '0110₂ = Decimal 6',
          rationale: 'Matches 3 × 2 = 6 in just 3 gate delays with zero clock cycles!',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'mul-q1',
          type: 'conceptual',
          prompt: 'How many AND gates and Half Adders are used in a standard 2-bit × 2-bit combinational binary multiplier?',
          options: ['4 AND gates and 2 Half Adders', '2 AND gates and 4 Full Adders', '8 XOR gates only', '4 OR gates and 1 Half Adder'],
          correctIndex: 0,
          explanation: 'Four AND gates compute the 2×2 partial products, and two Half Adders sum the overlapping columns.',
          expectedOutcome: 'Test 11 × 11 = 1001 (9) in the simulator and trace both Half Adders.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'When is the MSB output bit P3 equal to 1?',
          hint: 'What decimal products are ≥ 8 when A ≤ 3 and B ≤ 3?',
          answer: 'ONLY when A = 3 (11₂) AND B = 3 (11₂), giving 9 = 1001₂!',
        },
      ],
    },
  },

  /* ==========================================================================
   * 10. 2b — 2-BIT CARRY LOOK-AHEAD ADDER (CLA)
   * ======================================================================== */
  {
    id: 'cla-adder-2bit',
    slug: 'cla-adder-2bit',
    route: '/digital/cla-adder-2bit',
    category: 'digital',
    title: '2-Bit Carry Look-Ahead Adder',
    shortDescription:
      'Eliminate slow carry ripple by computing Propagate (Pi) and Generate (Gi) signals in parallel so every carry arrives in constant gate delay.',
    difficulty: 'Intermediate',
    estimatedMinutes: 20,
    previewKind: 'digital-arith',
    understand: {
      whatItIs:
        'A high-speed 2-bit adder that predicts carries C1 and C2 directly from the inputs A, B, and C0 using Carry Generate (G) and Carry Propagate (P) logic — instead of waiting for carries to ripple stage by stage.',
      whyUsed:
        'In a standard 64-bit Ripple Carry Adder, bit 63 must wait for 63 carries to domino-cascade from bit 0. Carry Look-Ahead (CLA) makes modern gigahertz CPUs dramatically faster!',
      howItWorksSteps: [
        {
          title: 'Carry Generate (Gi) & Carry Propagate (Pi)',
          summary: 'Gi = Ai · Bi creates a carry no matter what; Pi = Ai ⊕ Bi passes an incoming carry forward.',
          detail:
            'Ask two simple questions for each bit column: (1) Are both Ai and Bi equal to 1? Then this column GENERATES a carry (Gi = 1). (2) Is exactly one of them 1? Then if a carry arrives, this column PROPAGATES it through (Pi = 1)!',
        },
        {
          title: 'Instant Parallel Carry Equations',
          summary: 'C1 = G0 + P0·C0, and C2 = G1 + P1·G0 + P1·P0·C0 — computed directly from C0 without waiting for C1!',
          detail:
            'Because C2 depends only on inputs (G1, P1, G0, P0, C0), a single 2-level AND-OR circuit computes C2 at the exact same instant as C1.',
        },
      ],
      applications: [
        'High-speed 32-bit and 64-bit microprocessor ALUs',
        'Classic 74HC283 4-bit fast adder IC (internal CLA logic)',
        'High-frequency FPGA arithmetic pipelines',
      ],
      keyConcepts: [
        { term: 'Generate (Gi = Ai · Bi)', definition: 'Column unconditionally generates a carry-out because 1 + 1 = 10₂.' },
        { term: 'Propagate (Pi = Ai ⊕ Bi)', definition: 'Column forwards incoming carry Ci to Ci+1.' },
        { term: 'Look-Ahead Carry (C2)', definition: 'C2 = G1 + P1·G0 + P1·P0·C0 — zero ripple wait!' },
      ],
    },
    construct: {
      components: [
        { id: 'pg', name: 'P/G Block (74HC86 XOR + 74HC08 AND)', symbol: 'logic-gate', typicalValue: '2 XOR + 2 AND', role: 'Computes P0, G0, P1, G1 in 1 gate delay.' },
        { id: 'cla', name: 'Look-Ahead Carry Network', symbol: 'logic-gate', typicalValue: 'AND + OR array', role: 'Computes C1 and C2 simultaneously in parallel.' },
        { id: 'sum', name: 'Output Sum XOR Gates', symbol: 'logic-gate', typicalValue: '2 XOR gates', role: 'Computes S0 = P0 ⊕ C0 and S1 = P1 ⊕ C1.' },
      ],
      steps: [
        { stepNumber: 1, title: 'Compute P0, G0, P1, G1 Simultaneously', instruction: 'XOR each bit pair for Pi and AND each bit pair for Gi.', connectionNote: 'All four P/G signals settle after just 1 gate delay.' },
        { stepNumber: 2, title: 'Wire Parallel CLA Logic & Final Sums', instruction: 'Build C1 = G0 + P0·C0 and C2 = G1 + P1·G0 + P1·P0·C0; finish with S0 = P0 ⊕ C0 and S1 = P1 ⊕ C1.', connectionNote: 'Test A = 11 (3), B = 00 (0), C0 = 1 to watch P0=1 and P1=1 propagate C0 all the way to C2 = 1!' },
      ],
      calculations: [
        {
          id: 'calc-cla',
          title: 'CLA Carry Prediction for 11₂ + 00₂ + Cin(1)',
          given: [{ label: 'A (A1 A0)', value: '1 1 (3)' }, { label: 'B (B1 B0)', value: '0 0 (0)' }, { label: 'C0', value: '1' }],
          required: 'P0, G0, P1, G1, C1, C2, S1, S0',
          formula: 'C1 = G0 + P0·C0;   C2 = G1 + P1·G0 + P1·P0·C0',
          substitution: 'P0=1, G0=0, P1=1, G1=0 → C1 = 0 + 1·1 = 1;  C2 = 0 + 0 + 1·1·1 = 1',
          result: 'C2 = 1, S1 S0 = 00 → 100₂ = Decimal 4',
          rationale: 'Both stages have P=1, so C2 immediately sees P1·P0·C0 = 1 without waiting for C1 to ripple.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'cla-q1',
          type: 'conceptual',
          prompt: 'What is the primary advantage of a Carry Look-Ahead Adder over a Ripple Carry Adder?',
          options: ['Much faster addition because carries are computed in parallel instead of rippling sequentially', 'It uses fewer logic gates than a Ripple Carry Adder', 'It eliminates the need for binary inputs', 'It only works for subtraction'],
          correctIndex: 0,
          explanation: 'CLA trades a few extra AND/OR gates for dramatically lower carry propagation delay.',
          expectedOutcome: 'Observe G0, P0, G1, P1 lighting up simultaneously in the simulator.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'When G1 = 1 (A1=1 and B1=1), does C2 care about A0, B0, or C0?',
          hint: 'Look at C2 = G1 + P1·G0 + P1·P0·C0.',
          answer: 'No! Once G1 = 1, the OR gate immediately forces C2 = 1 regardless of lower bits.',
        },
      ],
    },
  },

  /* ==========================================================================
   * 11. 2c — 4-BIT RIPPLE CARRY ADDER (RCA)
   * ======================================================================== */
  {
    id: 'ripple-carry-adder',
    slug: 'ripple-carry-adder',
    route: '/digital/ripple-carry-adder',
    category: 'digital',
    title: '4-Bit Ripple Carry Adder',
    shortDescription:
      'Cascade four Full Adders side-by-side to add two 4-bit binary numbers (A + B + Cin) up to 15 + 15 + 1 = 31 and watch carries ripple leftward.',
    difficulty: 'Foundational',
    estimatedMinutes: 18,
    previewKind: 'digital-arith',
    understand: {
      whatItIs:
        'A 4-Bit Ripple Carry Adder chains four 1-bit Full Adders (FA0 → FA1 → FA2 → FA3) so the Carry-Out of each stage feeds directly into the Carry-In of the next higher bit.',
      whyUsed:
        'It is the cleanest, most modular way to scale 1-bit addition to any bit width (4-bit, 8-bit, 16-bit) using identical repeating Full Adder blocks.',
      howItWorksSteps: [
        {
          title: 'Modular Full-Adder Chaining',
          summary: 'FA0 adds A0+B0+Cin; FA1 adds A1+B1+C1; FA2 adds A2+B2+C2; FA3 adds A3+B3+C3.',
          detail:
            'Each stage outputs one bit of the final sum (S0..S3). The final carry C4 becomes the 16’s-place bit (weight 16), letting the circuit represent sums from 0 to 31.',
        },
        {
          title: 'Why It Is Called "Ripple" Carry',
          summary: 'In the worst case (e.g., 1111 + 0001), the carry from FA0 must ripple through FA1, FA2, and FA3 like falling dominoes.',
          detail:
            'Try 1111 + 0001 in the simulator and trace the glowing carry arrows C1 → C2 → C3 → C4 across all four blocks!',
        },
      ],
      applications: [
        'Compact low-power microcontrollers and embedded calculators',
        'Internal stage inside BCD adders and 4-bit ALU chips (74HC283)',
      ],
      keyConcepts: [
        { term: '5-Bit Total Output (C4 S3 S2 S1 S0)', definition: 'Represents exact unsigned totals from 0 up to 31.' },
        { term: 'Carry Propagation Delay', definition: 'Total settling time grows linearly with bit width (N × t_FA).' },
      ],
    },
    construct: {
      components: [
        { id: 'fa4', name: '4 × Full Adder Blocks (or 74HC283 IC)', symbol: 'logic-gate', typicalValue: '4 Full Adders', role: 'Performs bit-by-bit addition with carry chaining.' },
        { id: 'in8', name: '4-Bit A & 4-Bit B Switches + Cin', symbol: 'switch', typicalValue: '9 logic inputs', role: 'Enters operands A (0–15), B (0–15), and Cin.' },
      ],
      steps: [
        { stepNumber: 1, title: 'Align Bits 0 through 3', instruction: 'Feed (A0, B0, Cin) into FA0, (A1, B1) into FA1, (A2, B2) into FA2, and (A3, B3) into FA3.', connectionNote: 'Bit 0 is always the rightmost Least Significant Bit (weight 1).' },
        { stepNumber: 2, title: 'Daisy-Chain the Carries', instruction: 'Connect Cout0 → Cin1, Cout1 → Cin2, and Cout2 → Cin3; route Cout3 to the Carry-Out LED.', connectionNote: 'Verify 9 + 7 (1001 + 0111) produces S = 0000 with Cout = 1 (16).' },
      ],
      calculations: [
        {
          id: 'calc-rca',
          title: '4-Bit Ripple Addition: 1011₂ (11) + 0110₂ (6)',
          given: [{ label: 'A', value: '1011₂ (11)' }, { label: 'B', value: '0110₂ (6)' }, { label: 'Cin', value: '0' }],
          required: '5-bit result (Cout S3 S2 S1 S0)',
          formula: 'Stage-by-stage Full Adder cascade',
          substitution: 'Bit0: 1+0+0=1(c0); Bit1: 1+1+0=0(c1); Bit2: 0+1+1=0(c1); Bit3: 1+0+1=0(c1)',
          result: 'Cout = 1, Sum = 0001 → 10001₂ = Decimal 17',
          rationale: '11 + 6 = 17, verified cleanly bit by bit.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'rca-q1',
          type: 'what-if',
          prompt: 'If A = 1111₂ (15), B = 0000₂ (0), and Cin = 1, how many internal carry wires (C1, C2, C3, Cout) become HIGH (1)?',
          options: ['All four carry wires become 1 (full ripple chain)', 'Only C1 becomes 1', 'Zero carry wires become 1', 'Only Cout becomes 1'],
          correctIndex: 0,
          explanation: '15 + 0 + 1 = 16 ripples a carry across every single stage from FA0 through FA3.',
          expectedOutcome: 'Set A=1111, B=0000, Cin=1 in the simulator to watch all 4 carry links light up.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'What is the maximum decimal sum a 4-bit Ripple Carry Adder with Cin can produce?',
          hint: 'Calculate 15 + 15 + 1.',
          answer: '31 (binary 11111₂: Cout = 1 and S3..S0 = 1111).',
        },
      ],
    },
  },

  /* ==========================================================================
   * 12. 2c — 4-BIT RIPPLE CARRY SUBTRACTOR
   * ======================================================================== */
  {
    id: 'ripple-carry-subtractor',
    slug: 'ripple-carry-subtractor',
    route: '/digital/ripple-carry-subtractor',
    category: 'digital',
    title: '4-Bit Ripple Carry Subtractor',
    shortDescription:
      'Subtract two 4-bit binary numbers (A − B − Bin) by chaining four Full Subtractors and tracing live borrow propagation.',
    difficulty: 'Foundational',
    estimatedMinutes: 18,
    previewKind: 'digital-arith',
    understand: {
      whatItIs:
        'A 4-Bit Ripple Carry (Borrow) Subtractor chains four 1-bit Full Subtractors (FS0 → FS1 → FS2 → FS3) so each stage’s Borrow-Out feeds the next higher stage’s Borrow-In.',
      whyUsed:
        'Shows directly how multi-bit binary subtraction works via borrow propagation — and motivates why CPUs often unify addition and subtraction using 2’s complement in the next lab!',
      howItWorksSteps: [
        {
          title: 'Stage-by-Stage Borrow Chaining',
          summary: 'FS0 computes A0 − B0 − Bin and sends Borrow B1 to FS1, continuing up to FS3.',
          detail:
            'Whenever A ≥ B (with Bin = 0), Borrow-Out (B4) stays 0 and D3..D0 shows the exact positive difference A − B.',
        },
        {
          title: 'What Happens When A < B (Negative Result)?',
          summary: 'Borrow-Out (B4) turns ON (1) to indicate a negative result, and D3..D0 shows the 2’s complement representation!',
          detail:
            'For example, 3 − 5 = −2: Borrow-Out = 1 and D3..D0 = 1110₂ (which equals 16 − 2 = 14 unsigned, or −2 in 4-bit 2’s complement).',
        },
      ],
      applications: [
        'Dedicated digital difference calculators and comparator stages',
        'Error-signal computation (Setpoint − Measured) in digital control loops',
      ],
      keyConcepts: [
        { term: 'Borrow-Out (Bout = 0)', definition: 'A ≥ B: positive (or zero) difference directly in D3..D0.' },
        { term: 'Borrow-Out (Bout = 1)', definition: 'A < B: underflow occurred; result is negative (D3..D0 is 2’s complement).' },
      ],
    },
    construct: {
      components: [
        { id: 'fs4', name: '4 × Full Subtractor Stages', symbol: 'logic-gate', typicalValue: 'FS0..FS3', role: 'Computes A − B bit by bit with borrow propagation.' },
        { id: 'in8', name: '4-Bit A & B Input Switches + Bin', symbol: 'switch', typicalValue: '9 logic inputs', role: 'Sets minuend A (0–15), subtrahend B (0–15), and Bin.' },
      ],
      steps: [
        { stepNumber: 1, title: 'Connect Bit Pairs to FS0..FS3', instruction: 'Feed (A0, B0, Bin) into FS0 and matching (Ai, Bi) pairs into FS1..FS3.', connectionNote: 'Ensure A is always wired to the minuend input.' },
        { stepNumber: 2, title: 'Chain Borrow Outputs Leftward', instruction: 'Wire Bout0 → Bin1, Bout1 → Bin2, Bout2 → Bin3, and Bout3 to the Negative/Borrow LED.', connectionNote: 'Test 12 − 5 = 7 (Bout=0) and 4 − 7 = −3 (Bout=1, D=1101).' },
      ],
      calculations: [
        {
          id: 'calc-rcs',
          title: '4-Bit Subtraction: 1010₂ (10) − 0011₂ (3)',
          given: [{ label: 'A', value: '1010₂ (10)' }, { label: 'B', value: '0011₂ (3)' }, { label: 'Bin', value: '0' }],
          required: 'Difference D3..D0 and Borrow-Out Bout',
          formula: 'Full Subtractor chain from LSB to MSB',
          substitution: 'Bit0: 0−1=1(b1); Bit1: 1−1−1=1(b1); Bit2: 0−0−1=1(b1); Bit3: 1−0−1=0(b0)',
          result: 'D = 0111₂ (Decimal 7), Bout = 0',
          rationale: '10 − 3 = 7 with zero final borrow.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'rcs-q1',
          type: 'observation',
          prompt: 'When you subtract 5 − 8 (0101 − 1000) in a 4-bit Ripple Carry Subtractor, what happens to Borrow-Out?',
          options: ['Borrow-Out = 1 (indicating A < B, negative result −3 = 1101₂)', 'Borrow-Out = 0 and Difference = 0011', 'All outputs become 0000', 'The circuit adds 5 + 8 instead'],
          correctIndex: 0,
          explanation: 'Whenever A < B, the final stage must borrow 16, asserting Borrow-Out = 1.',
          expectedOutcome: 'Set A = 0101 (5) and B = 1000 (8) to confirm Bout = 1 and D = 1101.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'Why do real CPUs prefer an Adder/Subtractor over building separate Adder and Subtractor circuits?',
          hint: 'Think about chip area and reusing the same 4 Full Adders.',
          answer: 'By adding just 4 XOR gates, one single Ripple Carry Adder can do BOTH addition and subtraction!',
        },
      ],
    },
  },

  /* ==========================================================================
   * 13. 2c — 4-BIT ADDER / SUBTRACTOR (2's COMPLEMENT)
   * ======================================================================== */
  {
    id: 'adder-subtractor',
    slug: 'adder-subtractor',
    route: '/digital/adder-subtractor',
    category: 'digital',
    title: '4-Bit Adder / Subtractor',
    shortDescription:
      'Switch a single 4-bit circuit seamlessly between Addition (M = 0 → A + B) and 2’s Complement Subtraction (M = 1 → A − B) using 4 XOR gates.',
    difficulty: 'Intermediate',
    estimatedMinutes: 20,
    previewKind: 'digital-arith',
    understand: {
      whatItIs:
        'A unified 4-bit Arithmetic Logic Unit (ALU) block controlled by one Mode pin (M): set M = 0 to compute A + B, or flip M = 1 to compute A − B using 2’s complement arithmetic on the exact same 4 Full Adders!',
      whyUsed:
        'Instead of wasting silicon on separate adder and subtractor hardware, every modern CPU uses this exact XOR-controlled 2’s complement trick.',
      howItWorksSteps: [
        {
          title: 'The Programmable Inverter Trick (B ⊕ M)',
          summary: 'An XOR gate acts as a buffer when M = 0 (B ⊕ 0 = B) and as an inverter when M = 1 (B ⊕ 1 = B′)!',
          detail:
            'Wiring all four B bits through XOR gates controlled by M lets one single switch flip B into its 1’s complement (B′) instantly.',
        },
        {
          title: 'Injecting M into Cin Creates 2’s Complement!',
          summary: 'Connecting the same Mode pin M directly into FA0’s Carry-In adds the +1 needed for 2’s complement: A + B′ + 1 = A − B!',
          detail:
            'In Add mode (M=0): A + B + 0. In Subtract mode (M=1): A + (B′ + 1) = A − B. When M=1, Cout = 1 means A ≥ B (non-negative), while Cout = 0 means A < B (negative in 2’s complement)!',
        },
      ],
      applications: [
        'Core integer Arithmetic Logic Unit (ALU) inside every CPU & MCU',
        '74HC283 + 74HC86 classic digital electronics lab experiment',
      ],
      keyConcepts: [
        { term: 'Mode Control Pin M', definition: 'M = 0 selects Addition (A + B); M = 1 selects Subtraction (A + B′ + 1).' },
        { term: 'Signed Overflow Flag (V = C3 ⊕ C4)', definition: 'Flags when a signed 4-bit result exceeds the −8..+7 range.' },
      ],
    },
    construct: {
      components: [
        { id: 'xor4', name: '74HC86 Quad XOR IC', symbol: 'logic-gate', typicalValue: '4 XOR gates', role: 'Passes B unchanged (M=0) or inverts B to B′ (M=1).' },
        { id: 'fa4', name: '4-Bit Full Adder (74HC283)', symbol: 'logic-gate', typicalValue: '4 Full Adders', role: 'Computes A + (B ⊕ M) + M.' },
        { id: 'mode', name: 'Mode Selector Switch (M)', symbol: 'switch', typicalValue: '0 = ADD, 1 = SUB', role: 'Drives all 4 XOR control inputs and FA0 Carry-In simultaneously.' },
      ],
      steps: [
        { stepNumber: 1, title: 'Place 4 XOR Gates on Input B', instruction: 'Feed each Bi and Mode M into one XOR gate; connect the XOR outputs to the B inputs of FA0..FA3.', connectionNote: 'Watch B_eff invert live when you flip M from 0 to 1.' },
        { stepNumber: 2, title: 'Tie Mode M to Cin0', instruction: 'Connect the same Mode switch M directly to FA0’s Carry-In pin.', connectionNote: 'Test A = 9 (1001), B = 4 (0100): M=0 gives 13 (1101); M=1 gives 5 (0101, Cout=1).' },
      ],
      calculations: [
        {
          id: 'calc-addsub',
          title: '2’s Complement Subtraction: 9 − 4 (1001₂ − 0100₂)',
          given: [{ label: 'A', value: '1001₂ (9)' }, { label: 'B', value: '0100₂ (4)' }, { label: 'Mode M', value: '1 (Subtract)' }],
          required: 'Effective B′ and 4-bit Result',
          formula: 'Result = A + (B ⊕ 1111) + 1',
          substitution: 'B′ = 1011₂ → 1001 + 1011 + 1 = 10101₂ (Cout = 1, S = 0101₂)',
          result: 'S = 0101₂ (Decimal 5), Cout = 1 (No Borrow)',
          rationale: 'In 2’s complement subtraction, discarding Cout = 1 leaves the exact positive difference 5.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'as-q1',
          type: 'conceptual',
          prompt: 'Why is the Mode switch M connected to BOTH the four XOR gates AND the Carry-In (Cin0) of the first Full Adder?',
          options: [
            'The XOR gates create the 1’s complement (B′) and Cin0 = 1 adds +1 to complete the 2’s complement (−B = B′ + 1)',
            'To double the value of input A during subtraction',
            'Because Full Adders cannot work when Cin0 = 0',
            'To turn off the LEDs during addition',
          ],
          correctIndex: 0,
          explanation: 'Negating B in 2’s complement requires flipping every bit (B′) AND adding 1.',
          expectedOutcome: 'Toggle M between ADD (0) and SUB (1) in the simulator to watch B′ and Cin0 change together.',
        },
      ],
      whatIfPrompts: [
        {
          question: 'What happens in Subtract mode (M = 1) if you forget to connect M to Cin0 (leaving Cin0 = 0)?',
          hint: 'You would compute A + B′ instead of A + B′ + 1.',
          answer: 'Every subtraction answer will be off by −1 (for example, 9 − 4 would output 4 instead of 5)!',
        },
      ],
    },
  },

  /* ==========================================================================
   * 14. 2c — BCD ADDER
   * ======================================================================== */
  {
    id: 'bcd-adder',
    slug: 'bcd-adder',
    route: '/digital/bcd-adder',
    category: 'digital',
    title: 'BCD Adder',
    shortDescription:
      'Add two Binary-Coded Decimal digits (0–9 + 0–9) with automatic >9 correction (+6 / 0110) and read the exact 2-digit decimal sum on a live 7-segment display.',
    difficulty: 'Intermediate',
    estimatedMinutes: 22,
    previewKind: 'digital-arith',
    understand: {
      whatItIs:
        'A BCD (Binary-Coded Decimal) Adder adds two decimal digits (each encoded in 4 bits from 0000 = 0 to 1001 = 9) and automatically fixes any raw binary sum above 9 by adding +6 (0110₂) so the output stays valid decimal digits (00 to 19).',
      whyUsed:
        'Pocket calculators, digital clocks, voltmeters, and cash registers display numbers in base-10. Pure 4-bit binary has 6 illegal BCD states (1010 through 1111 = 10..15) that cannot be shown on a single 0–9 digit!',
      howItWorksSteps: [
        {
          title: 'Stage 1: Raw 4-Bit Binary Addition',
          summary: 'A standard 4-bit adder computes Z3 Z2 Z1 Z0 and raw carry K = A + B + Cin (range 0 to 19).',
          detail:
            'If the sum is 9 or less (0000 to 1001), the raw binary output is ALREADY valid BCD — no correction is needed!',
        },
        {
          title: 'The >9 Correction Detector (Cout = K + Z3·Z2 + Z3·Z1)',
          summary: 'Whenever raw sum is 10..15 (Z3=1 with Z2=1 or Z1=1) OR 16..19 (K=1), the correction flag turns ON!',
          detail:
            'This crisp 3-gate logic equation catches all ten invalid sums (10 through 19) with 100% precision.',
        },
        {
          title: 'Stage 2: Why Adding +6 (0110₂) Fixes BCD',
          summary: 'There are 6 skipped binary codes between 9 (1001) and 16 (10000): adding +6 skips cleanly over them into the next decimal tens place!',
          detail:
            'Example: 7 + 8 = 15 (1111₂). Since 15 > 9, Stage 2 adds 0110 (+6): 1111 + 0110 = 1 0101₂ → Tens = 1, Ones = 5 → "15" on the decimal display!',
        },
      ],
      applications: [
        'Digital calculators and point-of-sale cash registers',
        'Digital clocks, timers, and 7-segment benchtop multimeters',
        'Financial mainframes avoiding binary floating-point rounding errors',
      ],
      keyConcepts: [
        { term: 'Valid BCD Range', definition: '0000 (0) through 1001 (9); codes 1010–1111 (10–15) are invalid for a single decimal digit.' },
        { term: 'Correction Trigger (C = K + Z3·Z2 + Z3·Z1)', definition: 'HIGH whenever the raw sum exceeds 9.' },
        { term: '+6 Correction (0110₂)', definition: 'Skips the 6 unused 4-bit codes so binary wrap (16) aligns with decimal wrap (10).' },
      ],
    },
    construct: {
      components: [
        { id: 'add1', name: 'Stage-1 4-Bit Binary Adder (74HC283)', symbol: 'logic-gate', typicalValue: 'Raw sum Z3..Z0 + K', role: 'Performs initial binary addition A + B + Cin.' },
        { id: 'det', name: '>9 Detector (74HC08 AND + 74HC32 OR)', symbol: 'logic-gate', typicalValue: 'K + Z3·Z2 + Z3·Z1', role: 'Detects sums > 9 and drives both Tens carry and +6 injection.' },
        { id: 'add2', name: 'Stage-2 Correction Adder (74HC283)', symbol: 'logic-gate', typicalValue: 'Adds 0110 or 0000', role: 'Adds +6 when C = 1 to produce valid Ones BCD digit S3..S0.' },
      ],
      steps: [
        { stepNumber: 1, title: 'Compute Raw Binary Sum (Stage 1)', instruction: 'Feed BCD digit A (0–9), BCD digit B (0–9), and Cin into the first 4-bit adder.', connectionNote: 'Observe raw outputs K, Z3, Z2, Z1, Z0.' },
        { stepNumber: 2, title: 'Wire >9 Detector to Stage 2 (+6 Adder)', instruction: 'Compute C = K + (Z3·Z2) + (Z3·Z1). Wire C to bits 1 and 2 (0 C C 0) of Stage 2’s B-input so it adds 0110 (+6) when C=1 and 0000 (+0) when C=0!', connectionNote: 'Test 7 + 8 = 15 and 9 + 9 + 1 = 19 to watch the +6 correction work live.' },
      ],
      calculations: [
        {
          id: 'calc-bcd',
          title: 'BCD Addition of 8 + 7 (1000 + 0111)',
          given: [{ label: 'Digit A', value: '8 (1000₂)' }, { label: 'Digit B', value: '7 (0111₂)' }, { label: 'Cin', value: '0' }],
          required: 'Stage-1 Raw Sum, Correction Flag, and Final 2-Digit BCD Output',
          formula: 'C = K + Z3·Z2 + Z3·Z1;   If C=1, Final = Raw + 0110₂',
          substitution: 'Stage 1: 1000 + 0111 = 1111₂ (15, K=0) → Z3·Z2 = 1 → C = 1 → Stage 2: 1111 + 0110 = (1) 0101',
          result: 'Tens = 1 (0001), Ones = 5 (0101) → Decimal 15',
          rationale: 'Adding +6 converts invalid BCD 1111 into valid decimal tens=1, ones=5.',
        },
      ],
    },
    master: {
      challenges: [
        {
          id: 'bcd-q1',
          type: 'conceptual',
          prompt: 'Why does a BCD Adder add 6 (0110₂) whenever the raw 4-bit binary sum exceeds 9?',
          options: [
            'To skip the 6 invalid 4-bit codes (1010–1111) so the carry aligns with base-10 instead of base-16',
            'Because BCD numbers are stored in base-6',
            'To double the decimal output',
            'To convert decimal into hexadecimal letters A–F',
          ],
          correctIndex: 0,
          explanation: 'A 4-bit binary adder wraps at 16, whereas decimal wraps at 10 — adding 16 − 10 = 6 bridges the gap cleanly.',
          expectedOutcome: 'Set A = 6 and B = 7 in the simulator to watch raw 1101 (13) + 0110 (+6) become Tens=1, Ones=0011 (3).',
        },
      ],
      whatIfPrompts: [
        {
          question: 'For A = 4 and B = 5 (sum = 9), does the +6 correction activate?',
          hint: 'Check K = 0, Z = 1001 → evaluate K + Z3·Z2 + Z3·Z1.',
          answer: 'No! Z3=1, Z2=0, Z1=0, K=0, so C = 0 and Stage 2 adds 0000 — keeping valid BCD 1001 (9) untouched.',
        },
      ],
    },
  },
];
