import React from 'react';
import { ArrowLeft, Cpu, Layers, PlayCircle } from 'lucide-react';
import {
  ExamHallBlockDiagramSvg,
  ExamHallFsmDiagramSvg,
  ExamHallIcSchematicSvg,
} from './ExamHallDiagrams';
import { ExamHallSimulator } from './ExamHallSimulator';

interface ExamHallProjectPageProps {
  onNavigate: (route: string) => void;
}

interface ComponentRow {
  component: string;
  icNumber: string;
  qty: string;
  purpose: string;
}

const COMPONENTS_TABLE: ComponentRow[] = [
  {
    component: 'BCD Up/Down Counter',
    icNumber: '74192',
    qty: '2',
    purpose: 'Cascaded Units & Tens synchronous BCD counter tracking hall occupancy from 00 to 99.',
  },
  {
    component: '4-Bit Magnitude Comparator',
    icNumber: '7485',
    qty: '2',
    purpose: 'Cascaded 2-digit comparator checking Occupied (A) against preset Capacity (B) to assert A = B (FULL) and A < B.',
  },
  {
    component: 'Dual D-Type Flip-Flop',
    icNumber: '7474',
    qty: '2',
    purpose: 'Forms the 3-bit synchronized FSM state register storing IDLE, CHECK_ID, ENTRY, EXIT, FULL, and ALERT states.',
  },
  {
    component: 'BCD to Seven-Segment Decoder',
    icNumber: '7447',
    qty: '4',
    purpose: 'Decodes 4-bit BCD digits into active-low a–g segment drive lines for 2 Occupied digits and 2 Available digits.',
  },
  {
    component: 'Seven-Segment LED Display',
    icNumber: 'Common Anode (5161BS)',
    qty: '4',
    purpose: 'Displays live two-digit Occupied Seat count and Available Seat count at the examination hall entrance.',
  },
  {
    component: 'Logic Gate ICs (AND, OR, NOT, NAND)',
    icNumber: '7408, 7432, 7404, 7400',
    qty: '1 each (4)',
    purpose: 'Implements 4-bit ID validation (1–10), clock gating (blocking entry when FULL or invalid), and FSM next-state logic.',
  },
  {
    component: 'Toggle & Pushbutton Switches',
    icNumber: '4-Bit DIP + Tactile SPST',
    qty: '4 DIP + 3 Push',
    purpose: 'Enters the 4-bit student ID (B3–B0), simulates Entry/Exit gate sensors, and triggers Master Reset.',
  },
  {
    component: 'Resistors (Current-Limiting & Pull-Down)',
    icNumber: '330 Ω & 10 kΩ (1/4 W)',
    qty: '30 × 330 Ω, 7 × 10 kΩ',
    purpose: 'Limits current through seven-segment and status LEDs; keeps DIP and sensor switch inputs cleanly pulled LOW.',
  },
  {
    component: 'Indicator LEDs (Red, Amber, Green)',
    icNumber: '5mm Standard LEDs',
    qty: '3',
    purpose: 'Red LED signals Hall FULL (entry blocked), Amber/Red Alert LED signals Unauthorized ID, Green confirms entry.',
  },
  {
    component: 'Active Piezo Buzzer',
    icNumber: '5V DC Active Buzzer',
    qty: '1',
    purpose: 'Produces an immediate audible alarm whenever an unauthorized Student ID attempts hall entry.',
  },
];

interface FsmTableRow {
  presentState: string;
  code: string;
  condition: string;
  nextState: string;
  outputs: string;
}

const FSM_TRANSITION_TABLE: FsmTableRow[] = [
  {
    presentState: 'IDLE',
    code: '000',
    condition: 'Entry Pulse = 1',
    nextState: 'CHECK_ID',
    outputs: 'Latch 4-bit ID, enable ID validator',
  },
  {
    presentState: 'IDLE',
    code: '000',
    condition: 'Exit Pulse = 1 & Occ > 0',
    nextState: 'EXIT',
    outputs: 'Generate 74192 DN clock pulse',
  },
  {
    presentState: 'CHECK_ID',
    code: '001',
    condition: 'Valid ID (1–10) & A < B',
    nextState: 'ENTRY',
    outputs: 'Gate 74192 UP clock pulse (Count + 1)',
  },
  {
    presentState: 'CHECK_ID',
    code: '001',
    condition: 'Valid ID (1–10) & A = B',
    nextState: 'FULL',
    outputs: 'Block UP clock, assert Red FULL LED',
  },
  {
    presentState: 'CHECK_ID',
    code: '001',
    condition: 'Invalid ID (0 or 11–15)',
    nextState: 'ALERT',
    outputs: 'Block UP clock, Alert LED ON, Buzzer ON',
  },
  {
    presentState: 'ENTRY',
    code: '010',
    condition: 'New Count < Capacity (A < B)',
    nextState: 'IDLE',
    outputs: 'Update 7447 displays, return to standby',
  },
  {
    presentState: 'ENTRY',
    code: '010',
    condition: 'New Count = Capacity (A = B)',
    nextState: 'FULL',
    outputs: 'Latch Red FULL LED ON, lock entry gate',
  },
  {
    presentState: 'EXIT',
    code: '011',
    condition: 'After DN Pulse (Occ ≥ 0)',
    nextState: 'IDLE',
    outputs: 'Clear FULL lock, refresh Occupied & Available',
  },
  {
    presentState: 'FULL',
    code: '100',
    condition: 'Entry Pulse (Valid ID)',
    nextState: 'FULL',
    outputs: 'Entry remains blocked, Red FULL LED ON',
  },
  {
    presentState: 'FULL',
    code: '100',
    condition: 'Exit Pulse = 1',
    nextState: 'EXIT',
    outputs: 'Decrement 74192 counter, reopen hall',
  },
  {
    presentState: 'ALERT',
    code: '101',
    condition: 'Next Valid Action / Reset',
    nextState: 'IDLE / FULL',
    outputs: 'Silence buzzer & resume occupancy check',
  },
];

const SECTION_LINKS = [
  { id: 'sec-intro', label: '01. Introduction' },
  { id: 'sec-components', label: '02. Components' },
  { id: 'sec-block', label: '03. Block Diagram' },
  { id: 'sec-ic', label: '04. IC Diagram' },
  { id: 'sec-breadboard', label: '05. Real Breadboard' },
  { id: 'sec-sim', label: '06. Interactive Simulator' },
  { id: 'sec-fsm', label: '07. Working & FSM' },
  { id: 'sec-scope', label: '08. Scope' },
];

export const ExamHallProjectPage: React.FC<ExamHallProjectPageProps> = ({ onNavigate }) => {
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 space-y-12">
      {/* Breadcrumb + Hero Header */}
      <header className="rounded-3xl glass-panel px-6 py-8 sm:px-10 sm:py-10 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('/mini-projects')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-cyan-700 dark:hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Mini Projects</span>
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono font-semibold text-amber-700 dark:text-amber-300">
              DIGITAL LOGIC MINI PROJECT
            </span>
            <span aria-hidden="true">·</span>
            <span>74xx TTL Architecture</span>
            <span aria-hidden="true">·</span>
            <span>Intermediate</span>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-950 dark:text-white leading-tight">
              Examination Hall Management System
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
              A hardware-driven digital logic system that counts student entry and exit, displays live occupied and available seats, automatically blocks entry when the hall reaches capacity, and triggers an immediate alert for unauthorized student IDs.
            </p>
          </div>

          <button
            type="button"
            onClick={() => scrollToSection('sec-sim')}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-sm font-bold shadow-[0_12px_28px_-10px_rgba(245,158,11,0.55)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PlayCircle className="w-4 h-4" />
            <span>Jump to Interactive Simulator</span>
          </button>
        </div>

        {/* Section Jump Navigation */}
        <nav
          aria-label="Project sections"
          className="pt-4 border-t border-slate-300/45 dark:border-white/10 flex flex-wrap items-center gap-2"
        >
          {SECTION_LINKS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium glass-subpanel text-slate-700 dark:text-slate-200 hover:text-cyan-700 dark:hover:text-cyan-300 hover:border-cyan-500/40 transition-colors cursor-pointer"
            >
              {sec.label}
            </button>
          ))}
        </nav>
      </header>

      {/* ===================================================================
       * SECTION 1: INTRODUCTION
       * ================================================================= */}
      <section id="sec-intro" className="scroll-mt-24 space-y-5">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            01. Introduction
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Problem motivation, engineering objective, and core digital-logic innovation.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <article className="rounded-2xl glass-panel p-6 space-y-2.5">
            <h3 className="text-base font-bold text-slate-950 dark:text-white">
              Problem Statement
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              During university and competitive examinations, manual headcounts at hall doors are slow, prone to counting errors, and vulnerable to seating overcrowding or unauthorized students entering the wrong room. Invigilators need an instant, tamper-resistant way to monitor occupancy and enforce seat limits without relying on complex software servers.
            </p>
          </article>

          <article className="rounded-2xl glass-panel p-6 space-y-2.5">
            <h3 className="text-base font-bold text-slate-950 dark:text-white">
              Objective
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Design and simulate a standalone digital logic system built from standard 74xx ICs that accurately tracks student entries and exits, continuously displays occupied and available seats on seven-segment displays, blocks further entries when capacity is reached, and raises an audible and visual alert upon invalid student ID presentation.
            </p>
          </article>

          <article className="rounded-2xl glass-panel p-6 space-y-2.5 border-amber-500/30">
            <h3 className="text-base font-bold text-slate-950 dark:text-white">
              Innovation
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Unifies three independent hardware safeguards inside one deterministic FSM-controlled architecture:
            </p>
            <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-200 pt-1">
              <li className="flex items-start gap-2">
                <span className="font-mono text-cyan-600 dark:text-cyan-400 font-bold">01</span>
                <span><strong>Occupancy Management:</strong> Real-time bidirectional BCD counting with live seat availability.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">02</span>
                <span><strong>Capacity Protection:</strong> Closed-loop 7485 comparator feedback physically gates off the UP clock at full capacity.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono text-rose-600 dark:text-rose-400 font-bold">03</span>
                <span><strong>Access Validation:</strong> Combinational 4-bit ID gate array rejects unauthorized IDs before the counter can increment.</span>
              </li>
            </ul>
          </article>
        </div>
      </section>

      {/* ===================================================================
       * SECTION 2: COMPONENTS
       * ================================================================= */}
      <section id="sec-components" className="scroll-mt-24 space-y-5">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            02. Components Required
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Complete bill of materials using standard 5V TTL 74xx integrated circuits and discrete interface hardware.
          </p>
        </div>

        <div className="rounded-2xl glass-panel overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-300/60 dark:border-white/10 bg-slate-100/70 dark:bg-white/[0.03] text-xs font-mono uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  <th className="py-3.5 px-5 font-bold">Component</th>
                  <th className="py-3.5 px-5 font-bold">Suggested IC Number</th>
                  <th className="py-3.5 px-5 font-bold">Qty</th>
                  <th className="py-3.5 px-5 font-bold">Purpose</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300/40 dark:divide-white/8 text-sm">
                {COMPONENTS_TABLE.map((row) => (
                  <tr
                    key={row.component}
                    className="hover:bg-slate-200/35 dark:hover:bg-white/[0.025] transition-colors"
                  >
                    <td className="py-3.5 px-5 font-semibold text-slate-950 dark:text-white whitespace-nowrap">
                      {row.component}
                    </td>
                    <td className="py-3.5 px-5 font-mono text-xs font-bold text-cyan-700 dark:text-cyan-300 whitespace-nowrap">
                      {row.icNumber}
                    </td>
                    <td className="py-3.5 px-5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {row.qty}
                    </td>
                    <td className="py-3.5 px-5 text-slate-600 dark:text-slate-300 leading-relaxed">
                      {row.purpose}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ===================================================================
       * SECTION 3: BLOCK DIAGRAM (SVG)
       * ================================================================= */}
      <section id="sec-block" className="scroll-mt-24 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
              03. System Block Diagram
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              End-to-end architecture connecting gate sensors, ID validation, FSM controller, BCD counters, comparator feedback, decoders, displays, and alerts.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-500 dark:text-slate-400">
            <Layers className="w-3.5 h-3.5 text-cyan-500" />
            <span>Closed-Loop FSM Architecture</span>
          </span>
        </div>

        <ExamHallBlockDiagramSvg />
      </section>

      {/* ===================================================================
       * SECTION 4: IC CONNECTION DIAGRAM (SVG)
       * ================================================================= */}
      <section id="sec-ic" className="scroll-mt-24 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
              04. IC Connection Diagram
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Pin-level hardware wiring across 7408/7432/7404 ID validation, 7474 FSM flip-flops, cascaded 74192 BCD counters, 7485 magnitude comparators, and 7447 display drivers.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-500 dark:text-slate-400">
            <Cpu className="w-3.5 h-3.5 text-amber-500" />
            <span>+5V TTL Logic · Color-Coded Buses</span>
          </span>
        </div>

        <ExamHallIcSchematicSvg />
      </section>

      {/* ===================================================================
       * SECTIONS 5 & 6: REAL BREADBOARD CIRCUIT (05) + INTERACTIVE SIMULATOR (06)
       * Synchronized live hardware state across both sections
       * ================================================================= */}
      <ExamHallSimulator />

      {/* ===================================================================
       * SECTION 7: WORKING EXPLANATION, FSM STATE DIAGRAM & STATE TABLE
       * ================================================================= */}
      <section id="sec-fsm" className="scroll-mt-24 space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            07. Working Explanation, FSM State Diagram &amp; State Table
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            How combinational validation, synchronous BCD counting, and finite-state sequencing coordinate cleanly in hardware.
          </p>
        </div>

        {/* Step-by-step Working Explanation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-2xl glass-panel p-5 space-y-2">
            <h3 className="text-sm font-bold text-slate-950 dark:text-white">
              1. Combinational 4-Bit ID Validation
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              The 4-bit Student ID switches (<span className="font-mono">B3 B2 B1 B0</span>) feed a combinational network built from 7408, 7432, and 7404 gates that checks <span className="font-mono">1 ≤ ID ≤ 10</span>. In Boolean form, <span className="font-mono text-cyan-700 dark:text-cyan-300">Valid = (B3+B2+B1+B0) · (B3&apos; + B2&apos;·(B1&apos;+B0&apos;))</span>. IDs <span className="font-mono">0000</span> (0) and <span className="font-mono">1011–1111</span> (11–15) pull <span className="font-mono">ID_VALID = 0</span>, immediately routing the FSM into <span className="font-mono">ALERT</span>.
            </p>
          </div>

          <div className="rounded-2xl glass-panel p-5 space-y-2">
            <h3 className="text-sm font-bold text-slate-950 dark:text-white">
              2. Cascaded 74192 BCD Up/Down Counting
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Two 74192 decade counters store the Units and Tens digits (00–99). When the FSM enters <span className="font-mono">ENTRY</span>, a rising edge on Units Pin 5 (<span className="font-mono">UP</span>) increments occupancy; on rollover from 9 to 0, Pin 12 (<span className="font-mono">TCU</span>) clocks the Tens counter UP. During <span className="font-mono">EXIT</span>, Pin 4 (<span className="font-mono">DN</span>) decrements the count while underflow gating prevents counts below 00.
            </p>
          </div>

          <div className="rounded-2xl glass-panel p-5 space-y-2">
            <h3 className="text-sm font-bold text-slate-950 dark:text-white">
              3. Closed-Loop 7485 Capacity Protection
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Two cascaded 7485 4-bit magnitude comparators continuously compare the 8-bit BCD occupancy (<span className="font-mono">A</span>) against the preset hall capacity (<span className="font-mono">B</span>). The moment <span className="font-mono">A = B</span> (Pin 6 HIGH), the FSM latches into <span className="font-mono">FULL</span>, illuminating the Red FULL LED and gating off the 74192 <span className="font-mono">UP</span> clock until a student exits.
            </p>
          </div>

          <div className="rounded-2xl glass-panel p-5 space-y-2">
            <h3 className="text-sm font-bold text-slate-950 dark:text-white">
              4. 7447 Decoding &amp; Seat Availability Display
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Four 7447 BCD-to-seven-segment drivers convert both the occupied BCD count and the complementary available seat count (<span className="font-mono">Capacity − Occupied</span>) into active-low <span className="font-mono">a–g</span> currents through 330 Ω resistors for crisp, flicker-free common-anode LED readouts.
            </p>
          </div>
        </div>

        {/* FSM State Diagram SVG */}
        <div className="space-y-2">
          <h3 className="text-base font-bold text-slate-950 dark:text-white">
            FSM State Diagram (6 States)
          </h3>
          <ExamHallFsmDiagramSvg />
        </div>

        {/* FSM State Transition Table */}
        <div className="space-y-2">
          <h3 className="text-base font-bold text-slate-950 dark:text-white">
            FSM State Transition Table
          </h3>
          <div className="rounded-2xl glass-panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-300/60 dark:border-white/10 bg-slate-100/70 dark:bg-white/[0.03] text-xs font-mono uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4 font-bold">Present State</th>
                    <th className="py-3 px-4 font-bold">Code (Q2Q1Q0)</th>
                    <th className="py-3 px-4 font-bold">Input Condition</th>
                    <th className="py-3 px-4 font-bold">Next State</th>
                    <th className="py-3 px-4 font-bold">Hardware Outputs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-300/40 dark:divide-white/8 text-xs sm:text-sm">
                  {FSM_TRANSITION_TABLE.map((row, idx) => (
                    <tr
                      key={`${row.presentState}-${idx}`}
                      className="hover:bg-slate-200/35 dark:hover:bg-white/[0.025] transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-950 dark:text-white whitespace-nowrap">
                        {row.presentState}
                      </td>
                      <td className="py-3 px-4 font-mono text-cyan-700 dark:text-cyan-300 whitespace-nowrap">
                        {row.code}
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-200">
                        {row.condition}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-amber-700 dark:text-amber-300 whitespace-nowrap">
                        {row.nextState}
                      </td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        {row.outputs}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
       * SECTION 8: APPLICATIONS, LIMITATIONS & FUTURE SCOPE
       * ================================================================= */}
      <section id="sec-scope" className="scroll-mt-24 space-y-5">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
            08. Applications, Limitations &amp; Future Scope
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Deployment scenarios, discrete-TTL engineering trade-offs, and practical upgrade paths.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <article className="rounded-2xl glass-panel p-6 space-y-3">
            <h3 className="text-base font-bold text-emerald-700 dark:text-emerald-300">
              Applications
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed list-disc pl-5">
              <li>University and board examination halls requiring strict seating capacity enforcement.</li>
              <li>Computer laboratories, cleanrooms, and restricted electronics workshops with ID validation.</li>
              <li>Auditoriums, libraries, and seminar rooms displaying real-time remaining seats at entrances.</li>
              <li>Digital electronics capstone demonstration of counters, comparators, decoders, and FSMs working together.</li>
            </ul>
          </article>

          <article className="rounded-2xl glass-panel p-6 space-y-3">
            <h3 className="text-base font-bold text-amber-700 dark:text-amber-300">
              Limitations
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed list-disc pl-5">
              <li>Fixed 4-bit ID bus validates only 10 unique IDs (1–10) without storing individual student attendance logs.</li>
              <li>Cannot detect duplicate re-entry by the same valid ID without an external RAM lookup table.</li>
              <li>Discrete 74xx IC wiring increases breadboard/PCB footprint when scaling beyond 99 seats.</li>
              <li>Optical entry/exit sensors require careful spacing to handle two students walking side-by-side.</li>
            </ul>
          </article>

          <article className="rounded-2xl glass-panel p-6 space-y-3">
            <h3 className="text-base font-bold text-cyan-700 dark:text-cyan-300">
              Future Scope
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed list-disc pl-5">
              <li>Replace 4-bit DIP switches with RFID smart cards, barcode admit-card scanners, or biometric verification.</li>
              <li>Synthesize the entire FSM, counter, and comparator pipeline onto a single FPGA/CPLD chip in Verilog or VHDL.</li>
              <li>Add duplicate-ID memory registers to prevent pass-back fraud and automatically mark hall attendance.</li>
              <li>Connect an ESP32/Wi-Fi telemetry gateway to stream multi-hall occupancy dashboards to chief invigilators.</li>
            </ul>
          </article>
        </div>
      </section>
    </div>
  );
};
