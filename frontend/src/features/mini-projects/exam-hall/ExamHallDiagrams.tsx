import React from 'react';

/**
 * Section 3: System Block Diagram (SVG)
 * Entry Sensor & Exit Sensor -> FSM Controller
 * ID Validation -> FSM Controller
 * FSM Controller -> Up/Down Counters -> Capacity Comparator -> FSM Controller
 * Up/Down Counters -> Decoder -> Seven-Segment Display
 * FSM Controller -> Full / Unauthorized Alert
 */
export const ExamHallBlockDiagramSvg: React.FC = () => {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-slate-300/60 dark:border-white/10 bg-[#070D1A] p-4 sm:p-6 shadow-inner">
      <svg
        viewBox="0 0 980 410"
        className="w-full min-w-[720px] h-auto"
        role="img"
        aria-label="Examination Hall Management System Block Diagram"
      >
        <defs>
          <marker id="eh-arrow-cyan" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#38bdf8" />
          </marker>
          <marker id="eh-arrow-green" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#22c55e" />
          </marker>
          <marker id="eh-arrow-amber" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#f59e0b" />
          </marker>
          <marker id="eh-arrow-rose" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#f43f5e" />
          </marker>
          <marker id="eh-arrow-purple" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#a855f7" />
          </marker>
          <pattern id="eh-block-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.06)" strokeWidth="1" />
          </pattern>
        </defs>

        <rect x="0" y="0" width="980" height="410" rx="14" fill="#070D1A" />
        <rect x="0" y="0" width="980" height="410" rx="14" fill="url(#eh-block-grid)" />

        {/* Column Guide Labels */}
        <text x="110" y="26" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="monospace" fontWeight="700" letterSpacing="1.2">
          INPUT SENSORS &amp; ID
        </text>
        <text x="355" y="26" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="monospace" fontWeight="700" letterSpacing="1.2">
          CONTROL CORE
        </text>
        <text x="615" y="26" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="monospace" fontWeight="700" letterSpacing="1.2">
          COUNTING &amp; DECODING
        </text>
        <text x="860" y="26" textAnchor="middle" fill="#64748b" fontSize="10" fontFamily="monospace" fontWeight="700" letterSpacing="1.2">
          DISPLAY &amp; ALERTS
        </text>

        {/* --- SIGNAL ARROWS --- */}
        {/* Entry Sensor -> FSM Controller */}
        <path d="M 196,86 L 236,86 L 236,154 L 266,154" fill="none" stroke="#22c55e" strokeWidth="2.4" markerEnd="url(#eh-arrow-green)" />
        <text x="228" y="76" textAnchor="end" fill="#4ade80" fontSize="9.5" fontFamily="monospace">ENTRY_REQ</text>

        {/* Exit Sensor -> FSM Controller */}
        <path d="M 196,178 L 266,178" fill="none" stroke="#f59e0b" strokeWidth="2.4" markerEnd="url(#eh-arrow-amber)" />
        <text x="232" y="170" textAnchor="middle" fill="#fbbf24" fontSize="9.5" fontFamily="monospace">EXIT_REQ</text>

        {/* ID Validation -> FSM Controller */}
        <path d="M 196,274 L 236,274 L 236,204 L 266,204" fill="none" stroke="#38bdf8" strokeWidth="2.4" markerEnd="url(#eh-arrow-cyan)" />
        <text x="230" y="292" textAnchor="end" fill="#7dd3fc" fontSize="9.5" fontFamily="monospace">ID_VALID (1–10)</text>

        {/* FSM Controller -> Up/Down Counters */}
        <path d="M 442,164 L 516,164" fill="none" stroke="#38bdf8" strokeWidth="2.6" markerEnd="url(#eh-arrow-cyan)" />
        <text x="479" y="152" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontFamily="monospace">UP / DN CLK</text>

        {/* Up/Down Counters -> Decoder */}
        <path d="M 696,138 L 760,138" fill="none" stroke="#a855f7" strokeWidth="2.4" markerEnd="url(#eh-arrow-purple)" />
        <text x="728" y="128" textAnchor="middle" fill="#d8b4fe" fontSize="9" fontFamily="monospace">BCD</text>

        {/* Decoder -> Seven-Segment Display */}
        <path d="M 860,174 L 860,210" fill="none" stroke="#a855f7" strokeWidth="2.4" markerEnd="url(#eh-arrow-purple)" />
        <text x="892" y="196" fill="#d8b4fe" fontSize="9" fontFamily="monospace">a–g</text>

        {/* Up/Down Counters -> Capacity Comparator */}
        <path d="M 608,210 L 608,266" fill="none" stroke="#f59e0b" strokeWidth="2.4" markerEnd="url(#eh-arrow-amber)" />
        <text x="655" y="242" fill="#fbbf24" fontSize="9.5" fontFamily="monospace">8-bit BCD (A)</text>

        {/* Capacity Comparator -> FSM Controller (Feedback Loop) */}
        <path d="M 522,312 L 384,312 L 384,234" fill="none" stroke="#f59e0b" strokeWidth="2.4" strokeDasharray="6 3" markerEnd="url(#eh-arrow-amber)" />
        <text x="454" y="330" textAnchor="middle" fill="#fbbf24" fontSize="9.5" fontFamily="monospace">A = B (FULL) / A &lt; B</text>

        {/* FSM Controller -> Full / Unauthorized Alert */}
        <path d="M 332,232 L 332,366 L 758,366" fill="none" stroke="#f43f5e" strokeWidth="2.4" markerEnd="url(#eh-arrow-rose)" />
        <text x="560" y="384" textAnchor="middle" fill="#fda4af" fontSize="9.5" fontFamily="monospace">FULL_LED · UNAUTHORIZED_ALERT · BUZZER</text>

        {/* --- BLOCKS --- */}
        {/* 1. Entry Sensor */}
        <g transform="translate(24, 52)">
          <rect width="172" height="68" rx="10" fill="#0f1f1a" stroke="#22c55e" strokeWidth="1.8" />
          <text x="86" y="30" textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="700">Entry Sensor</text>
          <text x="86" y="49" textAnchor="middle" fill="#86efac" fontSize="10" fontFamily="monospace">IR Gate / Entry Switch</text>
        </g>

        {/* 2. Exit Sensor */}
        <g transform="translate(24, 144)">
          <rect width="172" height="68" rx="10" fill="#1e190f" stroke="#f59e0b" strokeWidth="1.8" />
          <text x="86" y="30" textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="700">Exit Sensor</text>
          <text x="86" y="49" textAnchor="middle" fill="#fde68a" fontSize="10" fontFamily="monospace">IR Gate / Exit Switch</text>
        </g>

        {/* 3. ID Validation */}
        <g transform="translate(24, 238)">
          <rect width="172" height="72" rx="10" fill="#0d1b2a" stroke="#38bdf8" strokeWidth="1.8" />
          <text x="86" y="29" textAnchor="middle" fill="#f8fafc" fontSize="13" fontWeight="700">ID Validation</text>
          <text x="86" y="47" textAnchor="middle" fill="#7dd3fc" fontSize="10" fontFamily="monospace">4-Bit DIP + 7408/32/04</text>
          <text x="86" y="61" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">Valid Range: 0001–1010</text>
        </g>

        {/* 4. FSM Controller */}
        <g transform="translate(272, 128)">
          <rect width="170" height="102" rx="12" fill="#111c33" stroke="#60a5fa" strokeWidth="2.2" />
          <rect x="6" y="6" width="158" height="22" rx="6" fill="rgba(56,189,248,0.14)" />
          <text x="85" y="21" textAnchor="middle" fill="#38bdf8" fontSize="9.5" fontFamily="monospace" fontWeight="700">7474 D-FF + LOGIC</text>
          <text x="85" y="54" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="800">FSM Controller</text>
          <text x="85" y="73" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace">IDLE · CHECK · ENTRY</text>
          <text x="85" y="88" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace">EXIT · FULL · ALERT</text>
        </g>

        {/* 5. Up/Down Counters */}
        <g transform="translate(522, 114)">
          <rect width="174" height="96" rx="12" fill="#0e222e" stroke="#06b6d4" strokeWidth="2" />
          <text x="87" y="34" textAnchor="middle" fill="#ffffff" fontSize="13.5" fontWeight="700">Up/Down Counters</text>
          <text x="87" y="54" textAnchor="middle" fill="#67e8f9" fontSize="10.5" fontFamily="monospace">2 × 74192 BCD (00–99)</text>
          <text x="87" y="74" textAnchor="middle" fill="#94a3b8" fontSize="9.5" fontFamily="monospace">Cascaded TCU / TCD</text>
        </g>

        {/* 6. Capacity Comparator */}
        <g transform="translate(522, 272)">
          <rect width="174" height="74" rx="10" fill="#21180d" stroke="#f59e0b" strokeWidth="1.9" />
          <text x="87" y="29" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">Capacity Comparator</text>
          <text x="87" y="48" textAnchor="middle" fill="#fcd34d" fontSize="10" fontFamily="monospace">2 × 7485 Magnitude Comp</text>
          <text x="87" y="63" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">Occupied (A) vs Cap (B)</text>
        </g>

        {/* 7. BCD Decoder */}
        <g transform="translate(766, 98)">
          <rect width="188" height="74" rx="10" fill="#1d1330" stroke="#a855f7" strokeWidth="1.9" />
          <text x="94" y="30" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">BCD Decoder</text>
          <text x="94" y="49" textAnchor="middle" fill="#d8b4fe" fontSize="10" fontFamily="monospace">7447 BCD-to-7-Seg</text>
          <text x="94" y="63" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">Occupied &amp; Available</text>
        </g>

        {/* 8. Seven-Segment Display */}
        <g transform="translate(766, 216)">
          <rect width="188" height="80" rx="10" fill="#111827" stroke="#22c55e" strokeWidth="1.9" />
          <text x="94" y="30" textAnchor="middle" fill="#ffffff" fontSize="13" fontWeight="700">7-Segment Display</text>
          <text x="94" y="50" textAnchor="middle" fill="#4ade80" fontSize="11" fontFamily="monospace" fontWeight="700">OCC: 12 · AVAIL: 18</text>
          <text x="94" y="66" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">4 × Common-Anode Digits</text>
        </g>

        {/* 9. Full / Unauthorized Alert */}
        <g transform="translate(766, 332)">
          <rect width="188" height="64" rx="10" fill="#260f19" stroke="#f43f5e" strokeWidth="2" />
          <text x="94" y="27" textAnchor="middle" fill="#ffffff" fontSize="12.5" fontWeight="700">Full / Unauth. Alert</text>
          <text x="94" y="47" textAnchor="middle" fill="#fda4af" fontSize="9.5" fontFamily="monospace">Red FULL LED + Buzzer</text>
        </g>
      </svg>
    </div>
  );
};

/**
 * Section 4: Dark-Canvas IC Connection Diagram (SVG)
 * Authentic DIP packages with IC numbers, explicit pin numbers, and color-coded wiring.
 */
export const ExamHallIcSchematicSvg: React.FC = () => {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-slate-300/60 dark:border-white/10 bg-[#060B16] p-4 sm:p-6 shadow-inner">
      <svg
        viewBox="0 0 1080 560"
        className="w-full min-w-[820px] h-auto"
        role="img"
        aria-label="Examination Hall Management System IC Connection Schematic"
      >
        <defs>
          <pattern id="eh-sch-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(148,163,184,0.065)" strokeWidth="0.8" />
          </pattern>
        </defs>

        <rect x="0" y="0" width="1080" height="560" rx="14" fill="#060B16" />
        <rect x="0" y="0" width="1080" height="560" rx="14" fill="url(#eh-sch-grid)" />

        {/* Power & Ground Bus Rails */}
        <line x1="28" y1="30" x2="1052" y2="30" stroke="#ef4444" strokeWidth="3" />
        <text x="34" y="22" fill="#f87171" fontSize="10.5" fontFamily="monospace" fontWeight="700">+5V VCC RAIL (All IC Vcc Pins: 14 / 16)</text>

        <line x1="28" y1="532" x2="1052" y2="532" stroke="#64748b" strokeWidth="3" />
        <text x="34" y="548" fill="#94a3b8" fontSize="10.5" fontFamily="monospace" fontWeight="700">0V GND RAIL (All IC GND Pins: 7 / 8)</text>

        {/* --- COLOR-CODED INTER-IC WIRES --- */}
        {/* Power Drops (Red) */}
        {[110, 318, 540, 745, 955].map((x) => (
          <line key={`vcc-${x}`} x1={x} y1="30" x2={x} y2="74" stroke="#ef4444" strokeWidth="1.6" strokeDasharray="3 2" />
        ))}
        {/* Ground Drops (Slate) */}
        {[110, 318, 540, 745, 955].map((x) => (
          <line key={`gnd-${x}`} x1={x} y1="484" x2={x} y2="532" stroke="#64748b" strokeWidth="1.6" strokeDasharray="3 2" />
        ))}

        {/* ID Switches -> U1 (ID Validator 7408/7432/7404) */}
        <path d="M 192,118 L 236,118" stroke="#38bdf8" strokeWidth="2.2" fill="none" />
        <path d="M 192,140 L 236,140" stroke="#38bdf8" strokeWidth="2.2" fill="none" />
        <path d="M 192,162 L 236,162" stroke="#38bdf8" strokeWidth="2.2" fill="none" />
        <path d="M 192,184 L 236,184" stroke="#38bdf8" strokeWidth="2.2" fill="none" />

        {/* ID Validator (VALID) -> U2 FSM Controller (7474) */}
        <path d="M 402,150 L 424,150 L 424,334 L 236,334" stroke="#22c55e" strokeWidth="2.4" fill="none" />
        <circle cx="424" cy="150" r="3" fill="#22c55e" />
        <text x="418" y="246" fill="#4ade80" fontSize="9" fontFamily="monospace" transform="rotate(-90 418 246)">VALID_ID</text>

        {/* Entry / Exit Pushbuttons -> U2 FSM Controller (7474) */}
        <path d="M 192,356 L 236,356" stroke="#22c55e" strokeWidth="2.4" fill="none" />
        <path d="M 192,386 L 236,386" stroke="#f59e0b" strokeWidth="2.4" fill="none" />
        <path d="M 192,416 L 236,416" stroke="#94a3b8" strokeWidth="2" fill="none" />

        {/* U2 FSM Controller -> U3 74192 Units UP (Pin 5) & DN (Pin 4) */}
        <path d="M 402,340 L 444,340 L 444,126 L 464,126" stroke="#22c55e" strokeWidth="2.4" fill="none" />
        <path d="M 402,368 L 452,368 L 452,152 L 464,152" stroke="#f59e0b" strokeWidth="2.4" fill="none" />
        <path d="M 402,396 L 458,396 L 458,178 L 464,178" stroke="#94a3b8" strokeWidth="1.8" fill="none" />

        {/* U3 74192 (Units) TCU (Pin 12) & TCD (Pin 13) -> U4 74192 (Tens) UP/DN */}
        <path d="M 616,126 L 638,126 L 638,244 L 454,244 L 454,326 L 464,326" stroke="#38bdf8" strokeWidth="2" fill="none" />
        <path d="M 616,152 L 646,152 L 646,254 L 446,254 L 446,352 L 464,352" stroke="#06b6d4" strokeWidth="2" fill="none" />
        <text x="540" y="240" textAnchor="middle" fill="#67e8f9" fontSize="8.8" fontFamily="monospace">Carry Cascade: Pin 12 (TCU)→Pin 5, Pin 13 (TCD)→Pin 4</text>

        {/* U3 & U4 BCD Q0–Q3 -> U5 7485 Comparator (A0..A3) */}
        <path d="M 616,190 L 664,190 L 664,334 L 672,334" stroke="#38bdf8" strokeWidth="2.6" fill="none" />
        <path d="M 616,386 L 672,386" stroke="#38bdf8" strokeWidth="2.6" fill="none" />
        <text x="644" y="378" textAnchor="middle" fill="#7dd3fc" fontSize="8.5" fontFamily="monospace">BCD</text>

        {/* U3 & U4 BCD Q0–Q3 -> U6 7447 Decoders (Pins 7,1,2,6) */}
        <path d="M 616,104 L 672,104" stroke="#a855f7" strokeWidth="2.6" fill="none" />
        <path d="M 616,312 L 656,312 L 656,148 L 672,148" stroke="#a855f7" strokeWidth="2.4" fill="none" />

        {/* U6 7447 (a–g Pins 13..9,15,14) -> 7-Segment Displays */}
        <path d="M 818,108 L 876,108" stroke="#c084fc" strokeWidth="2.5" fill="none" />
        <path d="M 818,136 L 876,136" stroke="#c084fc" strokeWidth="2.5" fill="none" />
        <path d="M 818,164 L 876,164" stroke="#c084fc" strokeWidth="2.5" fill="none" />
        <text x="847" y="98" textAnchor="middle" fill="#e9d5ff" fontSize="8.5" fontFamily="monospace">a–g (330Ω)</text>

        {/* U5 7485 Comparator (A=B Pin 6) -> Feedback to U2 FSM + FULL Red LED */}
        <path d="M 818,348 L 876,348" stroke="#f43f5e" strokeWidth="2.4" fill="none" />
        <path d="M 838,348 L 838,498 L 318,498 L 318,454" stroke="#f59e0b" strokeWidth="2.2" strokeDasharray="5 3" fill="none" />
        <circle cx="838" cy="348" r="3.2" fill="#f59e0b" />
        <text x="580" y="492" textAnchor="middle" fill="#fbbf24" fontSize="9.2" fontFamily="monospace">Pin 6 (A=B FULL Feedback) → Blocks Entry Clock in FSM</text>

        {/* U2 FSM ALERT -> Buzzer & Alert LED */}
        <path d="M 402,424 L 424,424 L 424,468 L 876,468" stroke="#f43f5e" strokeWidth="2.4" fill="none" />
        <text x="650" y="462" textAnchor="middle" fill="#fda4af" fontSize="9.2" fontFamily="monospace">ALERT_OUT (Invalid ID) → Alert LED + 5V Buzzer</text>

        {/* --- IC PACKAGES & MODULES --- */}
        {/* Input Block A: 4-Bit Student ID DIP Switches */}
        <g transform="translate(30, 82)">
          <rect width="162" height="128" rx="10" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.6" />
          <text x="81" y="22" textAnchor="middle" fill="#38bdf8" fontSize="10.5" fontFamily="monospace" fontWeight="700">4-BIT ID SWITCHES</text>
          {['B3 (8)', 'B2 (4)', 'B1 (2)', 'B0 (1)'].map((lbl, i) => (
            <g key={lbl} transform={`translate(14, ${34 + i * 22})`}>
              <rect width="134" height="16" rx="4" fill="#1e293b" stroke="#334155" strokeWidth="1" />
              <text x="10" y="11.5" fill="#e2e8f0" fontSize="9.5" fontFamily="monospace">{lbl}</text>
              <text x="124" y="11.5" textAnchor="end" fill="#38bdf8" fontSize="9" fontFamily="monospace">10kΩ PD</text>
            </g>
          ))}
        </g>

        {/* Input Block B: Entry / Exit / Reset Controls */}
        <g transform="translate(30, 324)">
          <rect width="162" height="122" rx="10" fill="#0f172a" stroke="#22c55e" strokeWidth="1.6" />
          <text x="81" y="22" textAnchor="middle" fill="#4ade80" fontSize="10.5" fontFamily="monospace" fontWeight="700">SENSORS &amp; RESET</text>
          <text x="16" y="42" fill="#86efac" fontSize="9.5" fontFamily="monospace">SW_EN · Entry Pulse →</text>
          <text x="16" y="70" fill="#fde68a" fontSize="9.5" fontFamily="monospace">SW_EX · Exit Pulse  →</text>
          <text x="16" y="98" fill="#cbd5e1" fontSize="9.5" fontFamily="monospace">SW_RST · Master Clr →</text>
        </g>

        {/* U1: ID Validation Logic ICs (7408 / 7432 / 7404) */}
        <g transform="translate(236, 74)">
          <rect width="166" height="148" rx="8" fill="#111827" stroke="#38bdf8" strokeWidth="1.8" />
          <path d="M 72,0 A 11,11 0 0,0 94,0" fill="#060B16" stroke="#334155" strokeWidth="1.2" />
          <text x="83" y="28" textAnchor="middle" fill="#f8fafc" fontSize="12" fontFamily="monospace" fontWeight="800">U1 · 7408/32/04</text>
          <text x="83" y="43" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontFamily="monospace">ID Validator (1–10)</text>
          <text x="10" y="64" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P1,2: B3,B2</text>
          <text x="10" y="84" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P4,5: B1,B0</text>
          <text x="156" y="80" textAnchor="end" fill="#4ade80" fontSize="8.5" fontFamily="monospace">P3,6: VALID</text>
          <text x="10" y="114" fill="#94a3b8" fontSize="8" fontFamily="monospace">Valid = (ID≠0)·(ID≤10)</text>
          <text x="10" y="136" fill="#f87171" fontSize="8.5" fontFamily="monospace">P14: Vcc</text>
          <text x="156" y="136" textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P7: GND</text>
        </g>

        {/* U2: FSM Controller (2 × 7474 Dual D-FF + Gate Array) */}
        <g transform="translate(236, 304)">
          <rect width="166" height="150" rx="8" fill="#111827" stroke="#60a5fa" strokeWidth="2" />
          <path d="M 72,0 A 11,11 0 0,0 94,0" fill="#060B16" stroke="#334155" strokeWidth="1.2" />
          <text x="83" y="26" textAnchor="middle" fill="#ffffff" fontSize="12" fontFamily="monospace" fontWeight="800">U2 · 2×7474 FSM</text>
          <text x="83" y="41" textAnchor="middle" fill="#93c5fd" fontSize="8.8" fontFamily="monospace">3-Bit State Register</text>
          <text x="10" y="60" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P2,12: D0,D1</text>
          <text x="10" y="78" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P3,11: CLK</text>
          <text x="10" y="96" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P1,13: CLR̄</text>
          <text x="156" y="60" textAnchor="end" fill="#4ade80" fontSize="8.5" fontFamily="monospace">P5: UP_EN</text>
          <text x="156" y="78" textAnchor="end" fill="#fbbf24" fontSize="8.5" fontFamily="monospace">P9: DN_EN</text>
          <text x="156" y="96" textAnchor="end" fill="#fda4af" fontSize="8.5" fontFamily="monospace">Q2: ALERT</text>
          <text x="10" y="138" fill="#f87171" fontSize="8.5" fontFamily="monospace">P14: Vcc</text>
          <text x="156" y="138" textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P7: GND</text>
        </g>

        {/* U3: 74192 BCD Up/Down Counter (Units) */}
        <g transform="translate(464, 74)">
          <rect width="152" height="148" rx="8" fill="#0d1e2b" stroke="#06b6d4" strokeWidth="1.9" />
          <path d="M 65,0 A 11,11 0 0,0 87,0" fill="#060B16" stroke="#334155" strokeWidth="1.2" />
          <text x="76" y="25" textAnchor="middle" fill="#ffffff" fontSize="12" fontFamily="monospace" fontWeight="800">U3 · 74192</text>
          <text x="76" y="39" textAnchor="middle" fill="#67e8f9" fontSize="8.8" fontFamily="monospace">BCD Units (0–9)</text>
          <text x="8" y="58" fill="#4ade80" fontSize="8.5" fontFamily="monospace">P5: UP</text>
          <text x="8" y="78" fill="#fbbf24" fontSize="8.5" fontFamily="monospace">P4: DN</text>
          <text x="8" y="98" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P14: MR</text>
          <text x="8" y="116" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P11: PL̄ (+5V)</text>
          <text x="144" y="58" textAnchor="end" fill="#d8b4fe" fontSize="8.5" fontFamily="monospace">P3,2,6,7: Q0–3</text>
          <text x="144" y="80" textAnchor="end" fill="#38bdf8" fontSize="8.5" fontFamily="monospace">P12: TCU</text>
          <text x="144" y="98" textAnchor="end" fill="#38bdf8" fontSize="8.5" fontFamily="monospace">P13: TCD</text>
          <text x="8" y="138" fill="#f87171" fontSize="8.5" fontFamily="monospace">P16: Vcc</text>
          <text x="144" y="138" textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P8: GND</text>
        </g>

        {/* U4: 74192 BCD Up/Down Counter (Tens) */}
        <g transform="translate(464, 282)">
          <rect width="152" height="148" rx="8" fill="#0d1e2b" stroke="#06b6d4" strokeWidth="1.9" />
          <path d="M 65,0 A 11,11 0 0,0 87,0" fill="#060B16" stroke="#334155" strokeWidth="1.2" />
          <text x="76" y="25" textAnchor="middle" fill="#ffffff" fontSize="12" fontFamily="monospace" fontWeight="800">U4 · 74192</text>
          <text x="76" y="39" textAnchor="middle" fill="#67e8f9" fontSize="8.8" fontFamily="monospace">BCD Tens (0–9)</text>
          <text x="8" y="58" fill="#38bdf8" fontSize="8.5" fontFamily="monospace">P5: UP←TCU</text>
          <text x="8" y="78" fill="#38bdf8" fontSize="8.5" fontFamily="monospace">P4: DN←TCD</text>
          <text x="8" y="98" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P14: MR</text>
          <text x="144" y="58" textAnchor="end" fill="#d8b4fe" fontSize="8.5" fontFamily="monospace">P3,2,6,7: Q0–3</text>
          <text x="144" y="106" textAnchor="end" fill="#38bdf8" fontSize="8.5" fontFamily="monospace">→ 7485 / 7447</text>
          <text x="8" y="138" fill="#f87171" fontSize="8.5" fontFamily="monospace">P16: Vcc</text>
          <text x="144" y="138" textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P8: GND</text>
        </g>

        {/* U6: 7447 BCD-to-7-Segment Decoders */}
        <g transform="translate(672, 74)">
          <rect width="146" height="136" rx="8" fill="#19102b" stroke="#a855f7" strokeWidth="1.9" />
          <path d="M 62,0 A 11,11 0 0,0 84,0" fill="#060B16" stroke="#334155" strokeWidth="1.2" />
          <text x="73" y="25" textAnchor="middle" fill="#ffffff" fontSize="12" fontFamily="monospace" fontWeight="800">U6 · 4×7447</text>
          <text x="73" y="40" textAnchor="middle" fill="#d8b4fe" fontSize="8.8" fontFamily="monospace">BCD → 7-Seg Driver</text>
          <text x="8" y="60" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P7,1,2,6: A–D</text>
          <text x="8" y="78" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P3,4,5: LT/BI</text>
          <text x="138" y="60" textAnchor="end" fill="#e9d5ff" fontSize="8.5" fontFamily="monospace">P13..9: a–e</text>
          <text x="138" y="78" textAnchor="end" fill="#e9d5ff" fontSize="8.5" fontFamily="monospace">P15,14: f,g</text>
          <text x="8" y="124" fill="#f87171" fontSize="8.5" fontFamily="monospace">P16: Vcc</text>
          <text x="138" y="124" textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P8: GND</text>
        </g>

        {/* U5: 2 × 7485 Magnitude Comparators */}
        <g transform="translate(672, 282)">
          <rect width="146" height="148" rx="8" fill="#21160a" stroke="#f59e0b" strokeWidth="1.9" />
          <path d="M 62,0 A 11,11 0 0,0 84,0" fill="#060B16" stroke="#334155" strokeWidth="1.2" />
          <text x="73" y="25" textAnchor="middle" fill="#ffffff" fontSize="12" fontFamily="monospace" fontWeight="800">U5 · 2×7485</text>
          <text x="73" y="40" textAnchor="middle" fill="#fcd34d" fontSize="8.8" fontFamily="monospace">Magnitude Comp</text>
          <text x="8" y="60" fill="#38bdf8" fontSize="8.5" fontFamily="monospace">P10,12,13,15: A</text>
          <text x="8" y="78" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P9,11,14,1: Cap B</text>
          <text x="138" y="68" textAnchor="end" fill="#f43f5e" fontSize="8.5" fontFamily="monospace">P6: A=B</text>
          <text x="138" y="88" textAnchor="end" fill="#4ade80" fontSize="8.5" fontFamily="monospace">P7: A&lt;B</text>
          <text x="138" y="106" textAnchor="end" fill="#fbbf24" fontSize="8.5" fontFamily="monospace">P5: A&gt;B</text>
          <text x="8" y="138" fill="#f87171" fontSize="8.5" fontFamily="monospace">P16: Vcc</text>
          <text x="138" y="138" textAnchor="end" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">P8: GND</text>
        </g>

        {/* Output Module A: Seven-Segment Displays */}
        <g transform="translate(876, 74)">
          <rect width="174" height="136" rx="10" fill="#0f172a" stroke="#22c55e" strokeWidth="1.8" />
          <text x="87" y="24" textAnchor="middle" fill="#4ade80" fontSize="10.5" fontFamily="monospace" fontWeight="700">7-SEG DISPLAYS</text>
          <rect x="18" y="36" width="60" height="44" rx="6" fill="#020617" stroke="#1e293b" />
          <text x="48" y="66" textAnchor="middle" fill="#38bdf8" fontSize="22" fontFamily="monospace" fontWeight="800">12</text>
          <text x="48" y="94" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">OCCUPIED</text>

          <rect x="96" y="36" width="60" height="44" rx="6" fill="#020617" stroke="#1e293b" />
          <text x="126" y="66" textAnchor="middle" fill="#4ade80" fontSize="22" fontFamily="monospace" fontWeight="800">18</text>
          <text x="126" y="94" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">AVAILABLE</text>
          <text x="87" y="122" textAnchor="middle" fill="#64748b" fontSize="8.5" fontFamily="monospace">Common Anode → +5V</text>
        </g>

        {/* Output Module B: FULL LED + Unauthorized Alert LED & Buzzer */}
        <g transform="translate(876, 308)">
          <rect width="174" height="186" rx="10" fill="#1e0d16" stroke="#f43f5e" strokeWidth="1.8" />
          <text x="87" y="24" textAnchor="middle" fill="#fda4af" fontSize="10.5" fontFamily="monospace" fontWeight="700">STATUS &amp; ALERTS</text>

          <circle cx="38" cy="54" r="10" fill="#ef4444" stroke="#fca5a5" strokeWidth="1.5" />
          <text x="58" y="52" fill="#f8fafc" fontSize="10" fontFamily="monospace" fontWeight="700">FULL LED</text>
          <text x="58" y="65" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">330Ω · A=B Active</text>

          <circle cx="38" cy="108" r="10" fill="#f59e0b" stroke="#fde68a" strokeWidth="1.5" />
          <text x="58" y="106" fill="#f8fafc" fontSize="10" fontFamily="monospace" fontWeight="700">ALERT LED</text>
          <text x="58" y="119" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">330Ω · Invalid ID</text>

          <rect x="22" y="140" width="130" height="32" rx="6" fill="#2e1020" stroke="#f43f5e" strokeWidth="1.2" />
          <text x="87" y="160" textAnchor="middle" fill="#fda4af" fontSize="10" fontFamily="monospace" fontWeight="700">5V PIEZO BUZZER</text>
        </g>
      </svg>
    </div>
  );
};

/**
 * Section 6: FSM State Diagram (SVG)
 * States: IDLE, CHECK_ID, ENTRY, EXIT, FULL, ALERT
 */
export const ExamHallFsmDiagramSvg: React.FC = () => {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-slate-300/60 dark:border-white/10 bg-[#070D1A] p-4 sm:p-6 shadow-inner">
      <svg
        viewBox="0 0 920 380"
        className="w-full min-w-[680px] h-auto"
        role="img"
        aria-label="Examination Hall Management System FSM State Diagram"
      >
        <defs>
          <marker id="fsm-arr" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#94a3b8" />
          </marker>
          <marker id="fsm-arr-green" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#22c55e" />
          </marker>
          <marker id="fsm-arr-amber" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#f59e0b" />
          </marker>
          <marker id="fsm-arr-rose" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#f43f5e" />
          </marker>
        </defs>

        <rect x="0" y="0" width="920" height="380" rx="14" fill="#070D1A" />

        {/* Reset entry arrow */}
        <path d="M 38,186 L 94,186" stroke="#38bdf8" strokeWidth="2.2" markerEnd="url(#fsm-arr)" />
        <text x="64" y="176" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontFamily="monospace" fontWeight="700">RESET</text>

        {/* IDLE -> CHECK_ID */}
        <path d="M 192,162 Q 254,104 320,104" fill="none" stroke="#22c55e" strokeWidth="2.2" markerEnd="url(#fsm-arr-green)" />
        <text x="242" y="106" textAnchor="middle" fill="#86efac" fontSize="9.5" fontFamily="monospace">Entry Pulse</text>

        {/* CHECK_ID -> ENTRY (Valid & Not Full) */}
        <path d="M 426,104 L 538,104" fill="none" stroke="#22c55e" strokeWidth="2.2" markerEnd="url(#fsm-arr-green)" />
        <text x="482" y="92" textAnchor="middle" fill="#4ade80" fontSize="9.5" fontFamily="monospace">Valid &amp; A&lt;B</text>

        {/* CHECK_ID -> ALERT (Invalid ID) */}
        <path d="M 376,144 L 376,246" fill="none" stroke="#f43f5e" strokeWidth="2.2" markerEnd="url(#fsm-arr-rose)" />
        <text x="424" y="198" fill="#fda4af" fontSize="9.5" fontFamily="monospace">Invalid ID</text>

        {/* ALERT -> IDLE */}
        <path d="M 326,286 Q 214,286 168,232" fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="5 3" markerEnd="url(#fsm-arr)" />
        <text x="228" y="302" textAnchor="middle" fill="#94a3b8" fontSize="9" fontFamily="monospace">Next Valid / Reset</text>

        {/* ENTRY -> IDLE (Occupied < Capacity) */}
        <path d="M 552,134 Q 368,182 204,186" fill="none" stroke="#94a3b8" strokeWidth="1.8" markerEnd="url(#fsm-arr)" />
        <text x="470" y="168" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontFamily="monospace">Count++ &amp; A&lt;B</text>

        {/* ENTRY -> FULL (Occupied == Capacity) */}
        <path d="M 642,104 Q 726,104 762,152" fill="none" stroke="#f43f5e" strokeWidth="2.2" markerEnd="url(#fsm-arr-rose)" />
        <text x="728" y="102" textAnchor="middle" fill="#fda4af" fontSize="9.5" fontFamily="monospace">A = B (Full)</text>

        {/* FULL self-loop on Entry */}
        <path d="M 832,162 C 884,126 884,246 832,210" fill="none" stroke="#f43f5e" strokeWidth="2" markerEnd="url(#fsm-arr-rose)" />
        <text x="868" y="256" textAnchor="middle" fill="#fda4af" fontSize="9" fontFamily="monospace">Entry Blocked</text>

        {/* FULL -> EXIT */}
        <path d="M 760,224 Q 716,286 644,286" fill="none" stroke="#f59e0b" strokeWidth="2.2" markerEnd="url(#fsm-arr-amber)" />
        <text x="734" y="282" textAnchor="middle" fill="#fcd34d" fontSize="9.5" fontFamily="monospace">Exit Pulse</text>

        {/* IDLE -> EXIT */}
        <path d="M 184,218 Q 370,350 544,302" fill="none" stroke="#f59e0b" strokeWidth="2.2" markerEnd="url(#fsm-arr-amber)" />
        <text x="380" y="346" textAnchor="middle" fill="#fcd34d" fontSize="9.5" fontFamily="monospace">Exit Pulse &amp; Occ &gt; 0</text>

        {/* EXIT -> IDLE */}
        <path d="M 552,262 Q 396,220 202,202" fill="none" stroke="#94a3b8" strokeWidth="1.8" markerEnd="url(#fsm-arr)" />
        <text x="518" y="238" textAnchor="middle" fill="#cbd5e1" fontSize="9" fontFamily="monospace">Count--</text>

        {/* --- STATE CIRCLES --- */}
        {/* IDLE */}
        <g transform="translate(150, 186)">
          <circle r="48" fill="#0f2537" stroke="#38bdf8" strokeWidth="2.4" />
          <text y="-4" textAnchor="middle" fill="#ffffff" fontSize="13" fontFamily="monospace" fontWeight="800">IDLE</text>
          <text y="14" textAnchor="middle" fill="#7dd3fc" fontSize="9.5" fontFamily="monospace">000</text>
        </g>

        {/* CHECK_ID */}
        <g transform="translate(376, 104)">
          <circle r="46" fill="#172038" stroke="#818cf8" strokeWidth="2.2" />
          <text y="-4" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontFamily="monospace" fontWeight="800">CHECK_ID</text>
          <text y="14" textAnchor="middle" fill="#c7d2fe" fontSize="9.5" fontFamily="monospace">001</text>
        </g>

        {/* ENTRY */}
        <g transform="translate(592, 104)">
          <circle r="46" fill="#0f291e" stroke="#22c55e" strokeWidth="2.2" />
          <text y="-4" textAnchor="middle" fill="#ffffff" fontSize="12.5" fontFamily="monospace" fontWeight="800">ENTRY</text>
          <text y="14" textAnchor="middle" fill="#86efac" fontSize="9.5" fontFamily="monospace">010 · UP</text>
        </g>

        {/* EXIT */}
        <g transform="translate(592, 286)">
          <circle r="46" fill="#291d0e" stroke="#f59e0b" strokeWidth="2.2" />
          <text y="-4" textAnchor="middle" fill="#ffffff" fontSize="12.5" fontFamily="monospace" fontWeight="800">EXIT</text>
          <text y="14" textAnchor="middle" fill="#fde68a" fontSize="9.5" fontFamily="monospace">011 · DN</text>
        </g>

        {/* FULL */}
        <g transform="translate(792, 186)">
          <circle r="48" fill="#2e1019" stroke="#f43f5e" strokeWidth="2.4" />
          <text y="-4" textAnchor="middle" fill="#ffffff" fontSize="13" fontFamily="monospace" fontWeight="800">FULL</text>
          <text y="14" textAnchor="middle" fill="#fda4af" fontSize="9.5" fontFamily="monospace">100 · LOCK</text>
        </g>

        {/* ALERT */}
        <g transform="translate(376, 286)">
          <circle r="46" fill="#2e1019" stroke="#fb7185" strokeWidth="2.4" strokeDasharray="5 2" />
          <text y="-4" textAnchor="middle" fill="#ffffff" fontSize="12.5" fontFamily="monospace" fontWeight="800">ALERT</text>
          <text y="14" textAnchor="middle" fill="#fda4af" fontSize="9.5" fontFamily="monospace">101 · BUZZ</text>
        </g>
      </svg>
    </div>
  );
};
