export interface ResistorBandColor {
  name: string;
  hex: string;
  borderHex?: string;
}

export interface ResistorColorCode {
  ohms: number;
  bands: [ResistorBandColor, ResistorBandColor, ResistorBandColor, ResistorBandColor];
  label: string;
}

const DIGIT_COLORS: Record<number, ResistorBandColor> = {
  0: { name: 'Black', hex: '#1c1917' },
  1: { name: 'Brown', hex: '#7c3f1d' },
  2: { name: 'Red', hex: '#dc2626' },
  3: { name: 'Orange', hex: '#f97316' },
  4: { name: 'Yellow', hex: '#facc15', borderHex: '#ca8a04' },
  5: { name: 'Green', hex: '#16a34a' },
  6: { name: 'Blue', hex: '#2563eb' },
  7: { name: 'Violet', hex: '#7c3aed' },
  8: { name: 'Grey', hex: '#64748b' },
  9: { name: 'White', hex: '#f8fafc', borderHex: '#cbd5e1' },
};

const MULTIPLIER_COLORS: Record<number, ResistorBandColor> = {
  [-2]: { name: 'Silver', hex: '#cbd5e1', borderHex: '#94a3b8' },
  [-1]: { name: 'Gold', hex: '#d4af37', borderHex: '#a16207' },
  0: DIGIT_COLORS[0],
  1: DIGIT_COLORS[1],
  2: DIGIT_COLORS[2],
  3: DIGIT_COLORS[3],
  4: DIGIT_COLORS[4],
  5: DIGIT_COLORS[5],
  6: DIGIT_COLORS[6],
  7: DIGIT_COLORS[7],
};

const GOLD_TOLERANCE: ResistorBandColor = {
  name: 'Gold (±5%)',
  hex: '#d4af37',
  borderHex: '#a16207',
};

/**
 * Parses a human-readable resistance label such as "330 Ω", "1.2 kΩ", "10 kΩ", "2.2 MΩ"
 * into numeric Ohms. Returns null if unparseable or non-positive.
 */
export function parseResistanceOhms(valueText?: string, explicitOhms?: number): number | null {
  if (typeof explicitOhms === 'number' && Number.isFinite(explicitOhms) && explicitOhms > 0) {
    return explicitOhms;
  }
  if (!valueText) return null;
  const cleaned = valueText.replace(/,/g, '').trim();
  const match = cleaned.match(/(\d+(?:\.\d+)?)\s*(M|k|K)?\s*(?:Ω|ohm|ohms)?/i);
  if (!match) return null;
  const base = Number.parseFloat(match[1]);
  if (!Number.isFinite(base) || base <= 0) return null;

  const prefix = match[2];
  if (prefix === 'M' || prefix === 'm') {
    // Distinguish MΩ from mΩ: uppercase M is megaohms
    return match[2] === 'M' ? base * 1_000_000 : base * 0.001;
  }
  if (prefix === 'k' || prefix === 'K') {
    return base * 1_000;
  }
  return base;
}

/**
 * Computes the standard IEC 60062 4-band resistor color code (Band 1, Band 2,
 * Multiplier, ±5% Gold Tolerance) for any positive resistance in Ohms.
 */
export function getResistorColorCode(ohms: number): ResistorColorCode {
  const safeOhms = Math.max(0.1, Math.min(99_000_000, ohms));
  let exp = Math.floor(Math.log10(safeOhms)) - 1;
  let sig = Math.round(safeOhms / Math.pow(10, exp));

  if (sig >= 100) {
    sig = Math.round(sig / 10);
    exp += 1;
  } else if (sig < 10) {
    sig *= 10;
    exp -= 1;
  }

  const d1 = Math.min(9, Math.max(1, Math.floor(sig / 10)));
  const d2 = Math.min(9, Math.max(0, sig % 10));
  const clampedExp = Math.min(7, Math.max(-2, exp));

  const b1 = DIGIT_COLORS[d1];
  const b2 = DIGIT_COLORS[d2];
  const b3 = MULTIPLIER_COLORS[clampedExp] ?? DIGIT_COLORS[0];
  const b4 = GOLD_TOLERANCE;

  return {
    ohms: safeOhms,
    bands: [b1, b2, b3, b4],
    label: `${b1.name} · ${b2.name} · ${b3.name} · ${b4.name}`,
  };
}
