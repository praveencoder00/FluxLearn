/* ============================================================================
 * Pure Evaluators for All 14 Digital Combinational & Arithmetic Circuits
 * ========================================================================== */

export type Bit = 0 | 1;

export function bitsToInt(bitsMsbFirst: Bit[]): number {
  return bitsMsbFirst.reduce<number>((acc, b) => (acc << 1) | b, 0);
}

export function intToBits(val: number, width: number): Bit[] {
  const out: Bit[] = [];
  for (let i = width - 1; i >= 0; i--) {
    out.push(((val >> i) & 1) as Bit);
  }
  return out;
}

/* 1. Half Adder */
export function evalHalfAdder(a: Bit, b: Bit) {
  const sum = (a ^ b) as Bit;
  const carry = (a & b) as Bit;
  return { a, b, sum, carry, decimalTotal: a + b };
}

/* 2. Full Adder */
export function evalFullAdder(a: Bit, b: Bit, cin: Bit) {
  const xor1 = (a ^ b) as Bit;
  const sum = (xor1 ^ cin) as Bit;
  const and1 = (a & b) as Bit;
  const and2 = (xor1 & cin) as Bit;
  const cout = (and1 | and2) as Bit;
  return { a, b, cin, xor1, and1, and2, sum, cout, decimalTotal: a + b + cin };
}

/* 3. Half Subtractor */
export function evalHalfSubtractor(a: Bit, b: Bit) {
  const diff = (a ^ b) as Bit;
  const notA = (a ^ 1) as Bit;
  const borrow = (notA & b) as Bit;
  return { a, b, notA, diff, borrow, signedResult: a - b };
}

/* 4. Full Subtractor */
export function evalFullSubtractor(a: Bit, b: Bit, bin: Bit) {
  const xor1 = (a ^ b) as Bit;
  const diff = (xor1 ^ bin) as Bit;
  const notA = (a ^ 1) as Bit;
  const and1 = (notA & b) as Bit;
  const notXor1 = (xor1 ^ 1) as Bit;
  const and2 = (notXor1 & bin) as Bit;
  const bout = (and1 | and2) as Bit;
  return { a, b, bin, xor1, and1, and2, diff, bout, signedResult: a - b - bin };
}

/* 5. 3-Bit Parity Generator & 4-Bit Parity Checker */
export function evalParitySystem(
  dataBits: [Bit, Bit, Bit],
  parityType: 'even' | 'odd',
  flipBitIndex: number | null // null = clean channel, 0..3 = injected transmission error
) {
  const [d2, d1, d0] = dataBits;
  const onesData = d2 + d1 + d0;
  const genParity: Bit =
    parityType === 'even'
      ? ((onesData % 2) as Bit)
      : (((onesData + 1) % 2) as Bit);

  const txPacket: [Bit, Bit, Bit, Bit] = [d2, d1, d0, genParity];
  const rxPacket: [Bit, Bit, Bit, Bit] = [...txPacket] as [Bit, Bit, Bit, Bit];
  if (flipBitIndex !== null && flipBitIndex >= 0 && flipBitIndex <= 3) {
    rxPacket[flipBitIndex] = (rxPacket[flipBitIndex] ^ 1) as Bit;
  }

  const rxOnes = rxPacket[0] + rxPacket[1] + rxPacket[2] + rxPacket[3];
  const errorFlag: Bit =
    parityType === 'even'
      ? ((rxOnes % 2) as Bit)
      : (((rxOnes + 1) % 2) as Bit);

  return {
    dataBits,
    genParity,
    txPacket,
    rxPacket,
    onesData,
    rxOnes,
    errorFlag,
    errorDetected: errorFlag === 1,
  };
}

/* 6. 4-Bit Incrementer (A + 1 using 4 cascaded Half Adders) */
export function eval4BitIncrementer(aBitsMsb: [Bit, Bit, Bit, Bit]) {
  // LSB is index 3, MSB is index 0
  const stages: Array<{ bitIndex: number; a: Bit; cin: Bit; s: Bit; cout: Bit }> = [];
  let carry: Bit = 1; // Constant +1 injected into LSB Half Adder
  const sLsbFirst: Bit[] = [];

  for (let i = 0; i < 4; i++) {
    const a = aBitsMsb[3 - i];
    const s = (a ^ carry) as Bit;
    const cout = (a & carry) as Bit;
    stages.push({ bitIndex: i, a, cin: carry, s, cout });
    sLsbFirst.push(s);
    carry = cout;
  }

  const resultBitsMsb: [Bit, Bit, Bit, Bit] = [
    sLsbFirst[3],
    sLsbFirst[2],
    sLsbFirst[1],
    sLsbFirst[0],
  ];
  const aDec = bitsToInt(aBitsMsb);
  const resDec = bitsToInt(resultBitsMsb);
  return {
    aDec,
    resDec,
    totalDec: aDec + 1,
    resultBitsMsb,
    cout: carry,
    stages, // index 0 = bit0 (LSB) .. index 3 = bit3 (MSB)
  };
}

/* 7. 4-Bit Decrementer (A - 1 using 4 cascaded Half Subtractors) */
export function eval4BitDecrementer(aBitsMsb: [Bit, Bit, Bit, Bit]) {
  const stages: Array<{ bitIndex: number; a: Bit; bin: Bit; d: Bit; bout: Bit }> = [];
  let borrow: Bit = 1; // Constant -1 injected into LSB
  const dLsbFirst: Bit[] = [];

  for (let i = 0; i < 4; i++) {
    const a = aBitsMsb[3 - i];
    const d = (a ^ borrow) as Bit;
    const bout = (((a ^ 1) & borrow) as Bit);
    stages.push({ bitIndex: i, a, bin: borrow, d, bout });
    dLsbFirst.push(d);
    borrow = bout;
  }

  const resultBitsMsb: [Bit, Bit, Bit, Bit] = [
    dLsbFirst[3],
    dLsbFirst[2],
    dLsbFirst[1],
    dLsbFirst[0],
  ];
  const aDec = bitsToInt(aBitsMsb);
  const resDec = bitsToInt(resultBitsMsb);
  return {
    aDec,
    resDec,
    signedDec: aDec - 1,
    resultBitsMsb,
    borrowOut: borrow,
    stages,
  };
}

/* 8. 1-Bit Magnitude Comparator */
export function eval1BitComparator(a: Bit, b: Bit) {
  const aGtB = (a & (b ^ 1)) as Bit;
  const aEqB = ((a ^ b) ^ 1) as Bit; // XNOR
  const aLtB = ((a ^ 1) & b) as Bit;
  return { a, b, aGtB, aEqB, aLtB };
}

/* 9. 2-Bit Binary Multiplier (A1A0 × B1B0 = P3P2P1P0) */
export function eval2BitMultiplier(aBitsMsb: [Bit, Bit], bBitsMsb: [Bit, Bit]) {
  const [a1, a0] = aBitsMsb;
  const [b1, b0] = bBitsMsb;
  const a0b0 = (a0 & b0) as Bit;
  const a1b0 = (a1 & b0) as Bit;
  const a0b1 = (a0 & b1) as Bit;
  const a1b1 = (a1 & b1) as Bit;

  const p0 = a0b0;
  const ha1 = evalHalfAdder(a1b0, a0b1);
  const p1 = ha1.sum;
  const ha2 = evalHalfAdder(a1b1, ha1.carry);
  const p2 = ha2.sum;
  const p3 = ha2.carry;

  const aDec = bitsToInt(aBitsMsb);
  const bDec = bitsToInt(bBitsMsb);
  const productBitsMsb: [Bit, Bit, Bit, Bit] = [p3, p2, p1, p0];
  return {
    aDec,
    bDec,
    productDec: aDec * bDec,
    partials: { a0b0, a1b0, a0b1, a1b1 },
    ha1,
    ha2,
    productBitsMsb,
  };
}

/* 10. 2-Bit Carry Look-Ahead Adder (CLA) */
export function eval2BitClaAdder(aBitsMsb: [Bit, Bit], bBitsMsb: [Bit, Bit], c0: Bit) {
  const [a1, a0] = aBitsMsb;
  const [b1, b0] = bBitsMsb;

  // Propagate (Pi = Ai XOR Bi) and Generate (Gi = Ai AND Bi)
  const p0 = (a0 ^ b0) as Bit;
  const g0 = (a0 & b0) as Bit;
  const p1 = (a1 ^ b1) as Bit;
  const g1 = (a1 & b1) as Bit;

  // Look-ahead carries computed in parallel (2 gate delays, no ripple!)
  const c1 = (g0 | (p0 & c0)) as Bit;
  const c2 = (g1 | (p1 & g0) | (p1 & p0 & c0)) as Bit;

  const s0 = (p0 ^ c0) as Bit;
  const s1 = (p1 ^ c1) as Bit;

  const aDec = bitsToInt(aBitsMsb);
  const bDec = bitsToInt(bBitsMsb);
  return {
    aDec,
    bDec,
    c0,
    p0,
    g0,
    p1,
    g1,
    c1,
    c2,
    sumBitsMsb: [s1, s0] as [Bit, Bit],
    totalDec: aDec + bDec + c0,
  };
}

/* 11. 4-Bit Ripple Carry Adder (RCA) */
export function eval4BitRippleAdder(
  aBitsMsb: [Bit, Bit, Bit, Bit],
  bBitsMsb: [Bit, Bit, Bit, Bit],
  cin: Bit
) {
  const stages: Array<{ bitIndex: number; a: Bit; b: Bit; cin: Bit; sum: Bit; cout: Bit }> = [];
  let c: Bit = cin;
  const sLsb: Bit[] = [];

  for (let i = 0; i < 4; i++) {
    const a = aBitsMsb[3 - i];
    const b = bBitsMsb[3 - i];
    const fa = evalFullAdder(a, b, c);
    stages.push({ bitIndex: i, a, b, cin: c, sum: fa.sum, cout: fa.cout });
    sLsb.push(fa.sum);
    c = fa.cout;
  }

  const sumBitsMsb: [Bit, Bit, Bit, Bit] = [sLsb[3], sLsb[2], sLsb[1], sLsb[0]];
  const aDec = bitsToInt(aBitsMsb);
  const bDec = bitsToInt(bBitsMsb);
  return {
    aDec,
    bDec,
    cin,
    cout: c,
    sumBitsMsb,
    totalDec: aDec + bDec + cin,
    stages,
  };
}

/* 12. 4-Bit Ripple Carry Subtractor (4 cascaded Full Subtractors) */
export function eval4BitRippleSubtractor(
  aBitsMsb: [Bit, Bit, Bit, Bit],
  bBitsMsb: [Bit, Bit, Bit, Bit],
  bin: Bit
) {
  const stages: Array<{ bitIndex: number; a: Bit; b: Bit; bin: Bit; diff: Bit; bout: Bit }> = [];
  let br: Bit = bin;
  const dLsb: Bit[] = [];

  for (let i = 0; i < 4; i++) {
    const a = aBitsMsb[3 - i];
    const b = bBitsMsb[3 - i];
    const fs = evalFullSubtractor(a, b, br);
    stages.push({ bitIndex: i, a, b, bin: br, diff: fs.diff, bout: fs.bout });
    dLsb.push(fs.diff);
    br = fs.bout;
  }

  const diffBitsMsb: [Bit, Bit, Bit, Bit] = [dLsb[3], dLsb[2], dLsb[1], dLsb[0]];
  const aDec = bitsToInt(aBitsMsb);
  const bDec = bitsToInt(bBitsMsb);
  return {
    aDec,
    bDec,
    bin,
    bout: br,
    diffBitsMsb,
    unsignedDiffDec: bitsToInt(diffBitsMsb),
    signedDec: aDec - bDec - bin,
    stages,
  };
}

/* 13. 4-Bit Adder / Subtractor (2's Complement Mode Control M: 0 = Add, 1 = Subtract) */
export function eval4BitAdderSubtractor(
  aBitsMsb: [Bit, Bit, Bit, Bit],
  bBitsMsb: [Bit, Bit, Bit, Bit],
  modeSub: Bit
) {
  // XOR each B bit with M (inverts B when M = 1) and inject M into Cin0 (+1 for 2's complement!)
  const bEffMsb: [Bit, Bit, Bit, Bit] = [
    (bBitsMsb[0] ^ modeSub) as Bit,
    (bBitsMsb[1] ^ modeSub) as Bit,
    (bBitsMsb[2] ^ modeSub) as Bit,
    (bBitsMsb[3] ^ modeSub) as Bit,
  ];
  const rca = eval4BitRippleAdder(aBitsMsb, bEffMsb, modeSub);
  const aDec = bitsToInt(aBitsMsb);
  const bDec = bitsToInt(bBitsMsb);
  // Signed 4-bit overflow V = C3 XOR C4
  const c3 = rca.stages[3].cin;
  const c4 = rca.cout;
  const signedOverflow = (c3 ^ c4) as Bit;

  return {
    modeSub,
    aDec,
    bDec,
    bEffMsb,
    resultBitsMsb: rca.sumBitsMsb,
    cout: rca.cout,
    signedOverflow,
    stages: rca.stages,
    exactArithmetic: modeSub === 0 ? aDec + bDec : aDec - bDec,
  };
}

/* 14. Single-Digit BCD Adder (0..9 + 0..9 + Cin -> 2-Digit BCD 00..19) */
export function evalBcdAdder(aDigit: number, bDigit: number, cin: Bit) {
  const clampedA = Math.max(0, Math.min(9, aDigit));
  const clampedB = Math.max(0, Math.min(9, bDigit));
  const aBits = intToBits(clampedA, 4) as [Bit, Bit, Bit, Bit];
  const bBits = intToBits(clampedB, 4) as [Bit, Bit, Bit, Bit];

  // Stage 1: Standard 4-bit binary addition
  const stage1 = eval4BitRippleAdder(aBits, bBits, cin);
  const [z3, z2, z1, z0] = stage1.sumBitsMsb;
  const k = stage1.cout;

  // Correction detector: C_out = K + (Z3 · Z2) + (Z3 · Z1) -> triggers whenever sum > 9!
  const needsCorrection = ((k | (z3 & z2) | (z3 & z1)) as Bit) === 1;
  const correctionBits: [Bit, Bit, Bit, Bit] = needsCorrection ? [0, 1, 1, 0] : [0, 0, 0, 0];

  // Stage 2: Add +6 (0110) if sum > 9, else +0 (0000)
  const stage2 = eval4BitRippleAdder(stage1.sumBitsMsb, correctionBits, 0);

  const totalDecimal = clampedA + clampedB + cin;
  const tensDigit = needsCorrection ? 1 : 0;
  const onesDigit = bitsToInt(stage2.sumBitsMsb);

  return {
    aDigit: clampedA,
    bDigit: clampedB,
    cin,
    aBits,
    bBits,
    rawSumBits: stage1.sumBitsMsb,
    rawCarry: k,
    rawDecimal: totalDecimal,
    needsCorrection,
    correctionBits,
    bcdOnesBits: stage2.sumBitsMsb,
    bcdTensBit: (needsCorrection ? 1 : 0) as Bit,
    tensDigit,
    onesDigit,
    totalDecimal,
  };
}
