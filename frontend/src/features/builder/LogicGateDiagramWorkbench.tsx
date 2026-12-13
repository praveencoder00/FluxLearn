import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  FilePlus2,
  FolderOpen,
  HelpCircle,
  Play,
  Save,
  Settings,
  StepForward,
  Trash2,
} from 'lucide-react';
import { usePublishSimulationContext } from '../ai-tutor/AiTutorContext';
import { SaveElectroGroundButton } from '../../components/builder/SaveElectroGroundButton';
import { ElectroGroundProject } from '../../services/userProgressService';

export type LogicGateKind =
  | 'AND'
  | 'OR'
  | 'NOT'
  | 'NAND'
  | 'XOR'
  | 'HALF_ADDER'
  | 'FULL_ADDER'
  | 'INPUT'
  | 'GND'
  | 'OUT';

interface LogicNode {
  id: string;
  kind: LogicGateKind;
  label: string;
  x: number;
  y: number;
  value?: boolean; // For INPUT (mutable), GND (false)
}

interface LogicEdge {
  id: string;
  fromNodeId: string;
  fromPortIndex?: number; // 0 by default; 0 = SUM, 1 = CARRY/COUT for HALF_ADDER & FULL_ADDER
  toNodeId: string;
  toPortIndex: number; // 0, 1, or 2
}

interface LogicCircuitSnapshot {
  nodes: LogicNode[];
  edges: LogicEdge[];
}

interface LogicGateDiagramWorkbenchProps {
  storageKey?: string;
  topicId?: string;
  sourceTopicTitle?: string;
  title?: string;
  initialProject?: ElectroGroundProject;
  onProjectSaved?: (project: ElectroGroundProject) => void;
}

const STORAGE_PREFIX = 'fluxlearn_logic_diagram_v2:';

function getPortCount(kind: LogicGateKind, edges?: LogicEdge[], nodeId?: string): number {
  if (kind === 'INPUT' || kind === 'GND') return 0;
  if (kind === 'NOT' || kind === 'OUT') return 1;
  if (kind === 'FULL_ADDER') return 3;
  if (kind === 'HALF_ADDER') return 2;
  if (kind === 'OR') {
    // Support 3 inputs cleanly (like the reference diagram where OR takes NOT, NAND, and XOR!)
    const maxUsed =
      edges && nodeId
        ? edges.filter((e) => e.toNodeId === nodeId).reduce((m, e) => Math.max(m, e.toPortIndex + 1), 2)
        : 2;
    return Math.max(3, maxUsed);
  }
  return 2;
}

function getOutputPortCount(kind: LogicGateKind): number {
  if (kind === 'OUT') return 0;
  if (kind === 'HALF_ADDER' || kind === 'FULL_ADDER') return 2;
  return 1;
}

function getInputPortPos(node: LogicNode, portIdx: number, totalPorts: number): { x: number; y: number } {
  if (node.kind === 'OUT') {
    return { x: node.x - 38, y: node.y };
  }
  if (node.kind === 'NOT') {
    return { x: node.x - 42, y: node.y };
  }
  if (node.kind === 'HALF_ADDER') {
    return { x: node.x - 50, y: node.y + (portIdx === 0 ? -16 : 16) };
  }
  if (node.kind === 'FULL_ADDER') {
    const offsets = [-22, 0, 22];
    return { x: node.x - 50, y: node.y + (offsets[portIdx] ?? 0) };
  }
  const leftX = node.kind === 'OR' || node.kind === 'XOR' ? node.x - 42 : node.x - 46;
  if (totalPorts === 3) {
    const offsets = [-22, 0, 22];
    return { x: leftX, y: node.y + (offsets[portIdx] ?? 0) };
  }
  return { x: leftX, y: node.y + (portIdx === 0 ? -15 : 15) };
}

function getOutputPortPos(node: LogicNode, outPortIdx = 0): { x: number; y: number } {
  if (node.kind === 'INPUT' || node.kind === 'GND') return { x: node.x + 38, y: node.y };
  if (node.kind === 'NOT') return { x: node.x + 44, y: node.y };
  if (node.kind === 'NAND') return { x: node.x + 54, y: node.y };
  if (node.kind === 'HALF_ADDER' || node.kind === 'FULL_ADDER') {
    return { x: node.x + 50, y: node.y + (outPortIdx === 0 ? -16 : 16) };
  }
  return { x: node.x + 48, y: node.y };
}

function createReferenceStarter(): LogicCircuitSnapshot {
  // Exact layout & logic matching the user's reference screenshot!
  return {
    nodes: [
      { id: 'in_a', kind: 'INPUT', label: 'A', x: 112, y: 120, value: true },
      { id: 'in_b', kind: 'INPUT', label: 'B', x: 112, y: 276, value: false },
      { id: 'g_and', kind: 'AND', label: 'AND', x: 356, y: 136 },
      { id: 'g_not', kind: 'NOT', label: 'NOT', x: 540, y: 136 },
      { id: 'g_nand', kind: 'NAND', label: 'NAND', x: 368, y: 288 },
      { id: 'g_xor', kind: 'XOR', label: 'XOR', x: 284, y: 454 },
      { id: 'g_or', kind: 'OR', label: 'OR', x: 682, y: 292 },
      { id: 'out_1', kind: 'OUT', label: 'OUT', x: 816, y: 292 },
    ],
    edges: [
      { id: 'e1', fromNodeId: 'in_a', toNodeId: 'g_and', toPortIndex: 0 },
      { id: 'e2', fromNodeId: 'in_a', toNodeId: 'g_xor', toPortIndex: 0 },
      { id: 'e3', fromNodeId: 'in_b', toNodeId: 'g_and', toPortIndex: 1 },
      { id: 'e4', fromNodeId: 'in_b', toNodeId: 'g_nand', toPortIndex: 0 },
      { id: 'e5', fromNodeId: 'in_b', toNodeId: 'g_xor', toPortIndex: 1 },
      { id: 'e6', fromNodeId: 'g_and', toNodeId: 'g_not', toPortIndex: 0 },
      { id: 'e7', fromNodeId: 'g_not', toNodeId: 'g_or', toPortIndex: 0 },
      { id: 'e8', fromNodeId: 'g_nand', toNodeId: 'g_or', toPortIndex: 1 },
      { id: 'e9', fromNodeId: 'g_xor', toNodeId: 'g_or', toPortIndex: 2 },
      { id: 'e10', fromNodeId: 'g_or', toNodeId: 'out_1', toPortIndex: 0 },
    ],
  };
}

function createHalfAdderStarter(): LogicCircuitSnapshot {
  return {
    nodes: [
      { id: 'in_a', kind: 'INPUT', label: 'A', x: 115, y: 150, value: true },
      { id: 'in_b', kind: 'INPUT', label: 'B', x: 115, y: 320, value: true },
      { id: 'g_xor', kind: 'XOR', label: 'XOR', x: 400, y: 165 },
      { id: 'g_and', kind: 'AND', label: 'AND', x: 400, y: 315 },
      { id: 'out_s', kind: 'OUT', label: 'SUM', x: 690, y: 165 },
      { id: 'out_c', kind: 'OUT', label: 'CARRY', x: 690, y: 315 },
    ],
    edges: [
      { id: 'e1', fromNodeId: 'in_a', toNodeId: 'g_xor', toPortIndex: 0 },
      { id: 'e2', fromNodeId: 'in_b', toNodeId: 'g_xor', toPortIndex: 1 },
      { id: 'e3', fromNodeId: 'in_a', toNodeId: 'g_and', toPortIndex: 0 },
      { id: 'e4', fromNodeId: 'in_b', toNodeId: 'g_and', toPortIndex: 1 },
      { id: 'e5', fromNodeId: 'g_xor', toNodeId: 'out_s', toPortIndex: 0 },
      { id: 'e6', fromNodeId: 'g_and', toNodeId: 'out_c', toPortIndex: 0 },
    ],
  };
}

function createFullAdderStarter(): LogicCircuitSnapshot {
  return {
    nodes: [
      { id: 'in_a', kind: 'INPUT', label: 'A', x: 115, y: 140, value: true },
      { id: 'in_b', kind: 'INPUT', label: 'B', x: 115, y: 270, value: true },
      { id: 'in_c', kind: 'INPUT', label: 'Cin', x: 115, y: 400, value: false },
      { id: 'g_fa', kind: 'FULL_ADDER', label: 'FA', x: 430, y: 270 },
      { id: 'out_s', kind: 'OUT', label: 'SUM', x: 730, y: 190 },
      { id: 'out_c', kind: 'OUT', label: 'COUT', x: 730, y: 350 },
    ],
    edges: [
      { id: 'e1', fromNodeId: 'in_a', fromPortIndex: 0, toNodeId: 'g_fa', toPortIndex: 0 },
      { id: 'e2', fromNodeId: 'in_b', fromPortIndex: 0, toNodeId: 'g_fa', toPortIndex: 1 },
      { id: 'e3', fromNodeId: 'in_c', fromPortIndex: 0, toNodeId: 'g_fa', toPortIndex: 2 },
      { id: 'e4', fromNodeId: 'g_fa', fromPortIndex: 0, toNodeId: 'out_s', toPortIndex: 0 },
      { id: 'e5', fromNodeId: 'g_fa', fromPortIndex: 1, toNodeId: 'out_c', toPortIndex: 0 },
    ],
  };
}

function createTopicStarter(topicId?: string): LogicCircuitSnapshot {
  switch (topicId) {
    case 'half-adder':
      return createHalfAdderStarter();
    case 'full-adder':
      return createFullAdderStarter();
    case 'half-subtractor':
      return {
        nodes: [
          { id: 'in_a', kind: 'INPUT', label: 'A', x: 110, y: 150, value: false },
          { id: 'in_b', kind: 'INPUT', label: 'B', x: 110, y: 330, value: true },
          { id: 'g_xor', kind: 'XOR', label: 'XOR', x: 440, y: 165 },
          { id: 'g_not', kind: 'NOT', label: 'NOT', x: 280, y: 295 },
          { id: 'g_and', kind: 'AND', label: 'AND', x: 470, y: 325 },
          { id: 'out_d', kind: 'OUT', label: 'DIFF', x: 730, y: 165 },
          { id: 'out_bo', kind: 'OUT', label: 'BORROW', x: 730, y: 325 },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'in_a', toNodeId: 'g_xor', toPortIndex: 0 },
          { id: 'e2', fromNodeId: 'in_b', toNodeId: 'g_xor', toPortIndex: 1 },
          { id: 'e3', fromNodeId: 'in_a', toNodeId: 'g_not', toPortIndex: 0 },
          { id: 'e4', fromNodeId: 'g_not', toNodeId: 'g_and', toPortIndex: 0 },
          { id: 'e5', fromNodeId: 'in_b', toNodeId: 'g_and', toPortIndex: 1 },
          { id: 'e6', fromNodeId: 'g_xor', toNodeId: 'out_d', toPortIndex: 0 },
          { id: 'e7', fromNodeId: 'g_and', toNodeId: 'out_bo', toPortIndex: 0 },
        ],
      };
    case 'full-subtractor':
      return {
        nodes: [
          { id: 'in_a', kind: 'INPUT', label: 'A', x: 95, y: 120, value: false },
          { id: 'in_b', kind: 'INPUT', label: 'B', x: 95, y: 260, value: true },
          { id: 'in_bi', kind: 'INPUT', label: 'Bin', x: 95, y: 405, value: true },
          { id: 'g_x1', kind: 'XOR', label: 'XOR', x: 285, y: 160 },
          { id: 'g_x2', kind: 'XOR', label: 'XOR', x: 525, y: 175 },
          { id: 'g_na', kind: 'NOT', label: 'NOT', x: 250, y: 290 },
          { id: 'g_a1', kind: 'AND', label: 'AND', x: 410, y: 310 },
          { id: 'g_nx', kind: 'NOT', label: 'NOT', x: 400, y: 425 },
          { id: 'g_a2', kind: 'AND', label: 'AND', x: 550, y: 415 },
          { id: 'g_or', kind: 'OR', label: 'OR', x: 690, y: 360 },
          { id: 'out_d', kind: 'OUT', label: 'DIFF', x: 805, y: 175 },
          { id: 'out_bo', kind: 'OUT', label: 'Bout', x: 815, y: 360 },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'in_a', toNodeId: 'g_x1', toPortIndex: 0 },
          { id: 'e2', fromNodeId: 'in_b', toNodeId: 'g_x1', toPortIndex: 1 },
          { id: 'e3', fromNodeId: 'g_x1', toNodeId: 'g_x2', toPortIndex: 0 },
          { id: 'e4', fromNodeId: 'in_bi', toNodeId: 'g_x2', toPortIndex: 1 },
          { id: 'e5', fromNodeId: 'in_a', toNodeId: 'g_na', toPortIndex: 0 },
          { id: 'e6', fromNodeId: 'g_na', toNodeId: 'g_a1', toPortIndex: 0 },
          { id: 'e7', fromNodeId: 'in_b', toNodeId: 'g_a1', toPortIndex: 1 },
          { id: 'e8', fromNodeId: 'g_x1', toNodeId: 'g_nx', toPortIndex: 0 },
          { id: 'e9', fromNodeId: 'g_nx', toNodeId: 'g_a2', toPortIndex: 0 },
          { id: 'e10', fromNodeId: 'in_bi', toNodeId: 'g_a2', toPortIndex: 1 },
          { id: 'e11', fromNodeId: 'g_a1', toNodeId: 'g_or', toPortIndex: 0 },
          { id: 'e12', fromNodeId: 'g_a2', toNodeId: 'g_or', toPortIndex: 1 },
          { id: 'e13', fromNodeId: 'g_x2', toNodeId: 'out_d', toPortIndex: 0 },
          { id: 'e14', fromNodeId: 'g_or', toNodeId: 'out_bo', toPortIndex: 0 },
        ],
      };
    case 'parity-gen-checker':
      return {
        nodes: [
          { id: 'in_a', kind: 'INPUT', label: 'D0', x: 110, y: 140, value: true },
          { id: 'in_b', kind: 'INPUT', label: 'D1', x: 110, y: 270, value: false },
          { id: 'in_c', kind: 'INPUT', label: 'D2', x: 110, y: 400, value: true },
          { id: 'g_x1', kind: 'XOR', label: 'XOR', x: 335, y: 200 },
          { id: 'g_x2', kind: 'XOR', label: 'XOR', x: 545, y: 270 },
          { id: 'g_not', kind: 'NOT', label: 'NOT', x: 675, y: 375 },
          { id: 'out_e', kind: 'OUT', label: 'EVEN', x: 785, y: 240 },
          { id: 'out_o', kind: 'OUT', label: 'ODD', x: 795, y: 375 },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'in_a', toNodeId: 'g_x1', toPortIndex: 0 },
          { id: 'e2', fromNodeId: 'in_b', toNodeId: 'g_x1', toPortIndex: 1 },
          { id: 'e3', fromNodeId: 'g_x1', toNodeId: 'g_x2', toPortIndex: 0 },
          { id: 'e4', fromNodeId: 'in_c', toNodeId: 'g_x2', toPortIndex: 1 },
          { id: 'e5', fromNodeId: 'g_x2', toNodeId: 'out_e', toPortIndex: 0 },
          { id: 'e6', fromNodeId: 'g_x2', toNodeId: 'g_not', toPortIndex: 0 },
          { id: 'e7', fromNodeId: 'g_not', toNodeId: 'out_o', toPortIndex: 0 },
        ],
      };
    case 'universal-gates':
      return {
        nodes: [
          { id: 'in_a', kind: 'INPUT', label: 'A', x: 105, y: 165, value: true },
          { id: 'in_b', kind: 'INPUT', label: 'B', x: 105, y: 355, value: false },
          { id: 'n1', kind: 'NAND', label: 'NAND', x: 280, y: 260 },
          { id: 'n2', kind: 'NAND', label: 'NAND', x: 465, y: 165 },
          { id: 'n3', kind: 'NAND', label: 'NAND', x: 465, y: 355 },
          { id: 'n4', kind: 'NAND', label: 'NAND', x: 650, y: 260 },
          { id: 'out_1', kind: 'OUT', label: 'XOR', x: 800, y: 260 },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'in_a', toNodeId: 'n1', toPortIndex: 0 },
          { id: 'e2', fromNodeId: 'in_b', toNodeId: 'n1', toPortIndex: 1 },
          { id: 'e3', fromNodeId: 'in_a', toNodeId: 'n2', toPortIndex: 0 },
          { id: 'e4', fromNodeId: 'n1', toNodeId: 'n2', toPortIndex: 1 },
          { id: 'e5', fromNodeId: 'n1', toNodeId: 'n3', toPortIndex: 0 },
          { id: 'e6', fromNodeId: 'in_b', toNodeId: 'n3', toPortIndex: 1 },
          { id: 'e7', fromNodeId: 'n2', toNodeId: 'n4', toPortIndex: 0 },
          { id: 'e8', fromNodeId: 'n3', toNodeId: 'n4', toPortIndex: 1 },
          { id: 'e9', fromNodeId: 'n4', toNodeId: 'out_1', toPortIndex: 0 },
        ],
      };
    case 'karnaugh-maps':
      return {
        nodes: [
          { id: 'in_a', kind: 'INPUT', label: 'A', x: 105, y: 140, value: true },
          { id: 'in_b', kind: 'INPUT', label: 'B', x: 105, y: 270, value: true },
          { id: 'in_c', kind: 'INPUT', label: 'C', x: 105, y: 400, value: false },
          { id: 'g_nc', kind: 'NOT', label: 'NOT', x: 265, y: 400 },
          { id: 'g_a1', kind: 'AND', label: 'AND', x: 430, y: 180 },
          { id: 'g_a2', kind: 'AND', label: 'AND', x: 430, y: 345 },
          { id: 'g_or', kind: 'OR', label: 'OR', x: 635, y: 260 },
          { id: 'out_f', kind: 'OUT', label: 'F(SOP)', x: 790, y: 260 },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'in_a', toNodeId: 'g_a1', toPortIndex: 0 },
          { id: 'e2', fromNodeId: 'in_b', toNodeId: 'g_a1', toPortIndex: 1 },
          { id: 'e3', fromNodeId: 'in_c', toNodeId: 'g_nc', toPortIndex: 0 },
          { id: 'e4', fromNodeId: 'in_b', toNodeId: 'g_a2', toPortIndex: 0 },
          { id: 'e5', fromNodeId: 'g_nc', toNodeId: 'g_a2', toPortIndex: 1 },
          { id: 'e6', fromNodeId: 'g_a1', toNodeId: 'g_or', toPortIndex: 0 },
          { id: 'e7', fromNodeId: 'g_a2', toNodeId: 'g_or', toPortIndex: 1 },
          { id: 'e8', fromNodeId: 'g_or', toNodeId: 'out_f', toPortIndex: 0 },
        ],
      };
    case 'transistor-logic-gates':
    case 'transistor-logic':
      return {
        nodes: [
          { id: 'in_a', kind: 'INPUT', label: 'A', x: 115, y: 150, value: true },
          { id: 'in_b', kind: 'INPUT', label: 'B', x: 115, y: 325, value: true },
          { id: 'g_not', kind: 'NOT', label: 'NOT', x: 380, y: 150 },
          { id: 'g_and', kind: 'AND', label: 'AND', x: 410, y: 270 },
          { id: 'g_or', kind: 'OR', label: 'OR', x: 410, y: 400 },
          { id: 'out_1', kind: 'OUT', label: 'NOT A', x: 700, y: 150 },
          { id: 'out_2', kind: 'OUT', label: 'A·B', x: 700, y: 270 },
          { id: 'out_3', kind: 'OUT', label: 'A+B', x: 700, y: 400 },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'in_a', toNodeId: 'g_not', toPortIndex: 0 },
          { id: 'e2', fromNodeId: 'in_a', toNodeId: 'g_and', toPortIndex: 0 },
          { id: 'e3', fromNodeId: 'in_b', toNodeId: 'g_and', toPortIndex: 1 },
          { id: 'e4', fromNodeId: 'in_a', toNodeId: 'g_or', toPortIndex: 0 },
          { id: 'e5', fromNodeId: 'in_b', toNodeId: 'g_or', toPortIndex: 1 },
          { id: 'e6', fromNodeId: 'g_not', toNodeId: 'out_1', toPortIndex: 0 },
          { id: 'e7', fromNodeId: 'g_and', toNodeId: 'out_2', toPortIndex: 0 },
          { id: 'e8', fromNodeId: 'g_or', toNodeId: 'out_3', toPortIndex: 0 },
        ],
      };
    case 'incrementer-4bit':
      return {
        nodes: [
          { id: 'in_a0', kind: 'INPUT', label: 'A0', x: 105, y: 130, value: true },
          { id: 'in_a1', kind: 'INPUT', label: 'A1', x: 105, y: 265, value: false },
          { id: 'in_a2', kind: 'INPUT', label: 'A2', x: 105, y: 400, value: true },
          { id: 'in_1', kind: 'INPUT', label: '+1', x: 250, y: 80, value: true },
          { id: 'ha0', kind: 'HALF_ADDER', label: 'HA0', x: 350, y: 155 },
          { id: 'ha1', kind: 'HALF_ADDER', label: 'HA1', x: 515, y: 275 },
          { id: 'ha2', kind: 'HALF_ADDER', label: 'HA2', x: 660, y: 390 },
          { id: 'out_s0', kind: 'OUT', label: 'S0', x: 795, y: 140 },
          { id: 'out_s1', kind: 'OUT', label: 'S1', x: 795, y: 260 },
          { id: 'out_s2', kind: 'OUT', label: 'S2', x: 795, y: 380 },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'in_a0', toNodeId: 'ha0', toPortIndex: 0 },
          { id: 'e2', fromNodeId: 'in_1', toNodeId: 'ha0', toPortIndex: 1 },
          { id: 'e3', fromNodeId: 'ha0', fromPortIndex: 0, toNodeId: 'out_s0', toPortIndex: 0 },
          { id: 'e4', fromNodeId: 'in_a1', toNodeId: 'ha1', toPortIndex: 0 },
          { id: 'e5', fromNodeId: 'ha0', fromPortIndex: 1, toNodeId: 'ha1', toPortIndex: 1 },
          { id: 'e6', fromNodeId: 'ha1', fromPortIndex: 0, toNodeId: 'out_s1', toPortIndex: 0 },
          { id: 'e7', fromNodeId: 'in_a2', toNodeId: 'ha2', toPortIndex: 0 },
          { id: 'e8', fromNodeId: 'ha1', fromPortIndex: 1, toNodeId: 'ha2', toPortIndex: 1 },
          { id: 'e9', fromNodeId: 'ha2', fromPortIndex: 0, toNodeId: 'out_s2', toPortIndex: 0 },
        ],
      };
    case 'decrementer-4bit':
      return {
        nodes: [
          { id: 'in_a0', kind: 'INPUT', label: 'A0', x: 105, y: 145, value: false },
          { id: 'in_a1', kind: 'INPUT', label: 'A1', x: 105, y: 295, value: true },
          { id: 'in_1', kind: 'INPUT', label: '1', x: 105, y: 425, value: true },
          { id: 'fa0', kind: 'FULL_ADDER', label: 'FA0', x: 375, y: 175 },
          { id: 'fa1', kind: 'FULL_ADDER', label: 'FA1', x: 565, y: 325 },
          { id: 'out_d0', kind: 'OUT', label: 'D0', x: 775, y: 165 },
          { id: 'out_d1', kind: 'OUT', label: 'D1', x: 775, y: 305 },
          { id: 'out_co', kind: 'OUT', label: 'Cout', x: 775, y: 420 },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'in_a0', toNodeId: 'fa0', toPortIndex: 0 },
          { id: 'e2', fromNodeId: 'in_1', toNodeId: 'fa0', toPortIndex: 1 },
          { id: 'e3', fromNodeId: 'in_a1', toNodeId: 'fa1', toPortIndex: 0 },
          { id: 'e4', fromNodeId: 'in_1', toNodeId: 'fa1', toPortIndex: 1 },
          { id: 'e5', fromNodeId: 'fa0', fromPortIndex: 1, toNodeId: 'fa1', toPortIndex: 2 },
          { id: 'e6', fromNodeId: 'fa0', fromPortIndex: 0, toNodeId: 'out_d0', toPortIndex: 0 },
          { id: 'e7', fromNodeId: 'fa1', fromPortIndex: 0, toNodeId: 'out_d1', toPortIndex: 0 },
          { id: 'e8', fromNodeId: 'fa1', fromPortIndex: 1, toNodeId: 'out_co', toPortIndex: 0 },
        ],
      };
    case 'magnitude-comparator-1bit':
      return {
        nodes: [
          { id: 'in_a', kind: 'INPUT', label: 'A', x: 100, y: 160, value: true },
          { id: 'in_b', kind: 'INPUT', label: 'B', x: 100, y: 340, value: false },
          { id: 'g_na', kind: 'NOT', label: 'NOT', x: 265, y: 410 },
          { id: 'g_nb', kind: 'NOT', label: 'NOT', x: 265, y: 110 },
          { id: 'g_gt', kind: 'AND', label: 'AND', x: 465, y: 140 },
          { id: 'g_xor', kind: 'XOR', label: 'XOR', x: 415, y: 265 },
          { id: 'g_eq', kind: 'NOT', label: 'NOT', x: 575, y: 265 },
          { id: 'g_lt', kind: 'AND', label: 'AND', x: 465, y: 390 },
          { id: 'out_gt', kind: 'OUT', label: 'A>B', x: 765, y: 140 },
          { id: 'out_eq', kind: 'OUT', label: 'A=B', x: 765, y: 265 },
          { id: 'out_lt', kind: 'OUT', label: 'A<B', x: 765, y: 390 },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'in_b', toNodeId: 'g_nb', toPortIndex: 0 },
          { id: 'e2', fromNodeId: 'in_a', toNodeId: 'g_gt', toPortIndex: 0 },
          { id: 'e3', fromNodeId: 'g_nb', toNodeId: 'g_gt', toPortIndex: 1 },
          { id: 'e4', fromNodeId: 'in_a', toNodeId: 'g_xor', toPortIndex: 0 },
          { id: 'e5', fromNodeId: 'in_b', toNodeId: 'g_xor', toPortIndex: 1 },
          { id: 'e6', fromNodeId: 'g_xor', toNodeId: 'g_eq', toPortIndex: 0 },
          { id: 'e7', fromNodeId: 'in_a', toNodeId: 'g_na', toPortIndex: 0 },
          { id: 'e8', fromNodeId: 'g_na', toNodeId: 'g_lt', toPortIndex: 0 },
          { id: 'e9', fromNodeId: 'in_b', toNodeId: 'g_lt', toPortIndex: 1 },
          { id: 'e10', fromNodeId: 'g_gt', toNodeId: 'out_gt', toPortIndex: 0 },
          { id: 'e11', fromNodeId: 'g_eq', toNodeId: 'out_eq', toPortIndex: 0 },
          { id: 'e12', fromNodeId: 'g_lt', toNodeId: 'out_lt', toPortIndex: 0 },
        ],
      };
    case 'multiplier-2bit':
      return {
        nodes: [
          { id: 'in_a0', kind: 'INPUT', label: 'A0', x: 95, y: 100, value: true },
          { id: 'in_a1', kind: 'INPUT', label: 'A1', x: 95, y: 215, value: true },
          { id: 'in_b0', kind: 'INPUT', label: 'B0', x: 95, y: 330, value: true },
          { id: 'in_b1', kind: 'INPUT', label: 'B1', x: 95, y: 445, value: false },
          { id: 'pp0', kind: 'AND', label: 'AND', x: 295, y: 115 },
          { id: 'pp1', kind: 'AND', label: 'AND', x: 295, y: 230 },
          { id: 'pp2', kind: 'AND', label: 'AND', x: 295, y: 345 },
          { id: 'pp3', kind: 'AND', label: 'AND', x: 295, y: 455 },
          { id: 'ha1', kind: 'HALF_ADDER', label: 'HA1', x: 505, y: 270 },
          { id: 'ha2', kind: 'HALF_ADDER', label: 'HA2', x: 645, y: 410 },
          { id: 'out_p0', kind: 'OUT', label: 'P0', x: 795, y: 115 },
          { id: 'out_p1', kind: 'OUT', label: 'P1', x: 795, y: 250 },
          { id: 'out_p2', kind: 'OUT', label: 'P2', x: 795, y: 370 },
          { id: 'out_p3', kind: 'OUT', label: 'P3', x: 795, y: 470 },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'in_a0', toNodeId: 'pp0', toPortIndex: 0 },
          { id: 'e2', fromNodeId: 'in_b0', toNodeId: 'pp0', toPortIndex: 1 },
          { id: 'e3', fromNodeId: 'in_a1', toNodeId: 'pp1', toPortIndex: 0 },
          { id: 'e4', fromNodeId: 'in_b0', toNodeId: 'pp1', toPortIndex: 1 },
          { id: 'e5', fromNodeId: 'in_a0', toNodeId: 'pp2', toPortIndex: 0 },
          { id: 'e6', fromNodeId: 'in_b1', toNodeId: 'pp2', toPortIndex: 1 },
          { id: 'e7', fromNodeId: 'in_a1', toNodeId: 'pp3', toPortIndex: 0 },
          { id: 'e8', fromNodeId: 'in_b1', toNodeId: 'pp3', toPortIndex: 1 },
          { id: 'e9', fromNodeId: 'pp0', toNodeId: 'out_p0', toPortIndex: 0 },
          { id: 'e10', fromNodeId: 'pp1', toNodeId: 'ha1', toPortIndex: 0 },
          { id: 'e11', fromNodeId: 'pp2', toNodeId: 'ha1', toPortIndex: 1 },
          { id: 'e12', fromNodeId: 'ha1', fromPortIndex: 0, toNodeId: 'out_p1', toPortIndex: 0 },
          { id: 'e13', fromNodeId: 'ha1', fromPortIndex: 1, toNodeId: 'ha2', toPortIndex: 0 },
          { id: 'e14', fromNodeId: 'pp3', toNodeId: 'ha2', toPortIndex: 1 },
          { id: 'e15', fromNodeId: 'ha2', fromPortIndex: 0, toNodeId: 'out_p2', toPortIndex: 0 },
          { id: 'e16', fromNodeId: 'ha2', fromPortIndex: 1, toNodeId: 'out_p3', toPortIndex: 0 },
        ],
      };
    case 'cla-adder-2bit':
      return {
        nodes: [
          { id: 'in_a0', kind: 'INPUT', label: 'A0', x: 95, y: 120, value: true },
          { id: 'in_b0', kind: 'INPUT', label: 'B0', x: 95, y: 245, value: true },
          { id: 'in_c0', kind: 'INPUT', label: 'C0', x: 95, y: 390, value: false },
          { id: 'p0', kind: 'XOR', label: 'P0', x: 295, y: 150 },
          { id: 'g0', kind: 'AND', label: 'G0', x: 295, y: 280 },
          { id: 'p0c0', kind: 'AND', label: 'AND', x: 485, y: 360 },
          { id: 's0', kind: 'XOR', label: 'XOR', x: 545, y: 175 },
          { id: 'c1', kind: 'OR', label: 'C1', x: 665, y: 315 },
          { id: 'out_s0', kind: 'OUT', label: 'S0', x: 800, y: 175 },
          { id: 'out_c1', kind: 'OUT', label: 'C1', x: 800, y: 315 },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'in_a0', toNodeId: 'p0', toPortIndex: 0 },
          { id: 'e2', fromNodeId: 'in_b0', toNodeId: 'p0', toPortIndex: 1 },
          { id: 'e3', fromNodeId: 'in_a0', toNodeId: 'g0', toPortIndex: 0 },
          { id: 'e4', fromNodeId: 'in_b0', toNodeId: 'g0', toPortIndex: 1 },
          { id: 'e5', fromNodeId: 'p0', toNodeId: 's0', toPortIndex: 0 },
          { id: 'e6', fromNodeId: 'in_c0', toNodeId: 's0', toPortIndex: 1 },
          { id: 'e7', fromNodeId: 'p0', toNodeId: 'p0c0', toPortIndex: 0 },
          { id: 'e8', fromNodeId: 'in_c0', toNodeId: 'p0c0', toPortIndex: 1 },
          { id: 'e9', fromNodeId: 'g0', toNodeId: 'c1', toPortIndex: 0 },
          { id: 'e10', fromNodeId: 'p0c0', toNodeId: 'c1', toPortIndex: 1 },
          { id: 'e11', fromNodeId: 's0', toNodeId: 'out_s0', toPortIndex: 0 },
          { id: 'e12', fromNodeId: 'c1', toNodeId: 'out_c1', toPortIndex: 0 },
        ],
      };
    case 'ripple-carry-adder':
      return {
        nodes: [
          { id: 'in_a0', kind: 'INPUT', label: 'A0', x: 95, y: 100, value: true },
          { id: 'in_b0', kind: 'INPUT', label: 'B0', x: 95, y: 205, value: true },
          { id: 'in_a1', kind: 'INPUT', label: 'A1', x: 95, y: 335, value: true },
          { id: 'in_b1', kind: 'INPUT', label: 'B1', x: 95, y: 440, value: false },
          { id: 'gnd0', kind: 'GND', label: 'Cin=0', x: 245, y: 245 },
          { id: 'fa0', kind: 'FULL_ADDER', label: 'FA0', x: 390, y: 165 },
          { id: 'fa1', kind: 'FULL_ADDER', label: 'FA1', x: 560, y: 365 },
          { id: 'out_s0', kind: 'OUT', label: 'S0', x: 785, y: 145 },
          { id: 'out_s1', kind: 'OUT', label: 'S1', x: 785, y: 335 },
          { id: 'out_co', kind: 'OUT', label: 'Cout', x: 785, y: 440 },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'in_a0', toNodeId: 'fa0', toPortIndex: 0 },
          { id: 'e2', fromNodeId: 'in_b0', toNodeId: 'fa0', toPortIndex: 1 },
          { id: 'e3', fromNodeId: 'gnd0', toNodeId: 'fa0', toPortIndex: 2 },
          { id: 'e4', fromNodeId: 'in_a1', toNodeId: 'fa1', toPortIndex: 0 },
          { id: 'e5', fromNodeId: 'in_b1', toNodeId: 'fa1', toPortIndex: 1 },
          { id: 'e6', fromNodeId: 'fa0', fromPortIndex: 1, toNodeId: 'fa1', toPortIndex: 2 },
          { id: 'e7', fromNodeId: 'fa0', fromPortIndex: 0, toNodeId: 'out_s0', toPortIndex: 0 },
          { id: 'e8', fromNodeId: 'fa1', fromPortIndex: 0, toNodeId: 'out_s1', toPortIndex: 0 },
          { id: 'e9', fromNodeId: 'fa1', fromPortIndex: 1, toNodeId: 'out_co', toPortIndex: 0 },
        ],
      };
    case 'ripple-carry-subtractor':
      return {
        nodes: [
          { id: 'in_a0', kind: 'INPUT', label: 'A0', x: 95, y: 100, value: true },
          { id: 'in_b0', kind: 'INPUT', label: 'B0', x: 95, y: 205, value: false },
          { id: 'in_a1', kind: 'INPUT', label: 'A1', x: 95, y: 335, value: true },
          { id: 'in_b1', kind: 'INPUT', label: 'B1', x: 95, y: 440, value: true },
          { id: 'in_1', kind: 'INPUT', label: 'Cin=1', x: 250, y: 255, value: true },
          { id: 'nb0', kind: 'NOT', label: 'NOT', x: 245, y: 180 },
          { id: 'nb1', kind: 'NOT', label: 'NOT', x: 245, y: 440 },
          { id: 'fa0', kind: 'FULL_ADDER', label: 'FA0', x: 430, y: 165 },
          { id: 'fa1', kind: 'FULL_ADDER', label: 'FA1', x: 585, y: 365 },
          { id: 'out_d0', kind: 'OUT', label: 'D0', x: 790, y: 145 },
          { id: 'out_d1', kind: 'OUT', label: 'D1', x: 790, y: 335 },
          { id: 'out_co', kind: 'OUT', label: 'Cout', x: 790, y: 440 },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'in_b0', toNodeId: 'nb0', toPortIndex: 0 },
          { id: 'e2', fromNodeId: 'in_b1', toNodeId: 'nb1', toPortIndex: 0 },
          { id: 'e3', fromNodeId: 'in_a0', toNodeId: 'fa0', toPortIndex: 0 },
          { id: 'e4', fromNodeId: 'nb0', toNodeId: 'fa0', toPortIndex: 1 },
          { id: 'e5', fromNodeId: 'in_1', toNodeId: 'fa0', toPortIndex: 2 },
          { id: 'e6', fromNodeId: 'in_a1', toNodeId: 'fa1', toPortIndex: 0 },
          { id: 'e7', fromNodeId: 'nb1', toNodeId: 'fa1', toPortIndex: 1 },
          { id: 'e8', fromNodeId: 'fa0', fromPortIndex: 1, toNodeId: 'fa1', toPortIndex: 2 },
          { id: 'e9', fromNodeId: 'fa0', fromPortIndex: 0, toNodeId: 'out_d0', toPortIndex: 0 },
          { id: 'e10', fromNodeId: 'fa1', fromPortIndex: 0, toNodeId: 'out_d1', toPortIndex: 0 },
          { id: 'e11', fromNodeId: 'fa1', fromPortIndex: 1, toNodeId: 'out_co', toPortIndex: 0 },
        ],
      };
    case 'adder-subtractor':
      return {
        nodes: [
          { id: 'in_a0', kind: 'INPUT', label: 'A0', x: 95, y: 110, value: true },
          { id: 'in_b0', kind: 'INPUT', label: 'B0', x: 95, y: 230, value: false },
          { id: 'in_m', kind: 'INPUT', label: 'M(Sub)', x: 95, y: 375, value: true },
          { id: 'xb0', kind: 'XOR', label: 'XOR', x: 295, y: 255 },
          { id: 'fa0', kind: 'FULL_ADDER', label: 'FA0', x: 520, y: 245 },
          { id: 'out_s0', kind: 'OUT', label: 'R0', x: 770, y: 185 },
          { id: 'out_c1', kind: 'OUT', label: 'Cout', x: 770, y: 315 },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'in_b0', toNodeId: 'xb0', toPortIndex: 0 },
          { id: 'e2', fromNodeId: 'in_m', toNodeId: 'xb0', toPortIndex: 1 },
          { id: 'e3', fromNodeId: 'in_a0', toNodeId: 'fa0', toPortIndex: 0 },
          { id: 'e4', fromNodeId: 'xb0', toNodeId: 'fa0', toPortIndex: 1 },
          { id: 'e5', fromNodeId: 'in_m', toNodeId: 'fa0', toPortIndex: 2 },
          { id: 'e6', fromNodeId: 'fa0', fromPortIndex: 0, toNodeId: 'out_s0', toPortIndex: 0 },
          { id: 'e7', fromNodeId: 'fa0', fromPortIndex: 1, toNodeId: 'out_c1', toPortIndex: 0 },
        ],
      };
    case 'bcd-adder':
      return {
        nodes: [
          { id: 'in_z3', kind: 'INPUT', label: 'Z3', x: 100, y: 115, value: true },
          { id: 'in_z2', kind: 'INPUT', label: 'Z2', x: 100, y: 230, value: false },
          { id: 'in_z1', kind: 'INPUT', label: 'Z1', x: 100, y: 345, value: true },
          { id: 'in_k', kind: 'INPUT', label: 'K', x: 100, y: 455, value: false },
          { id: 'a_32', kind: 'AND', label: 'Z3·Z2', x: 350, y: 175 },
          { id: 'a_31', kind: 'AND', label: 'Z3·Z1', x: 350, y: 310 },
          { id: 'or_c', kind: 'OR', label: 'CORR', x: 585, y: 280 },
          { id: 'out_c', kind: 'OUT', label: '+6 BCD', x: 785, y: 280 },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'in_z3', toNodeId: 'a_32', toPortIndex: 0 },
          { id: 'e2', fromNodeId: 'in_z2', toNodeId: 'a_32', toPortIndex: 1 },
          { id: 'e3', fromNodeId: 'in_z3', toNodeId: 'a_31', toPortIndex: 0 },
          { id: 'e4', fromNodeId: 'in_z1', toNodeId: 'a_31', toPortIndex: 1 },
          { id: 'e5', fromNodeId: 'a_32', toNodeId: 'or_c', toPortIndex: 0 },
          { id: 'e6', fromNodeId: 'a_31', toNodeId: 'or_c', toPortIndex: 1 },
          { id: 'e7', fromNodeId: 'in_k', toNodeId: 'or_c', toPortIndex: 2 },
          { id: 'e8', fromNodeId: 'or_c', toNodeId: 'out_c', toPortIndex: 0 },
        ],
      };
    case 'logic-gates-basics':
    case 'logic-gates':
    default:
      return createReferenceStarter();
  }
}

function evaluateLogic(
  nodes: LogicNode[],
  edges: LogicEdge[],
  inputOverride?: Record<string, boolean>,
): Record<string, boolean[]> {
  const vals: Record<string, boolean[]> = {};
  for (const n of nodes) {
    if (n.kind === 'INPUT') {
      vals[n.id] = [inputOverride && n.id in inputOverride ? inputOverride[n.id] : Boolean(n.value)];
    } else if (n.kind === 'GND') {
      vals[n.id] = [false];
    } else if (n.kind === 'HALF_ADDER' || n.kind === 'FULL_ADDER') {
      vals[n.id] = [false, false];
    } else {
      vals[n.id] = [false];
    }
  }

  const readEdge = (edge?: LogicEdge) => {
    if (!edge) return false;
    return Boolean(vals[edge.fromNodeId]?.[edge.fromPortIndex ?? 0]);
  };

  for (let pass = 0; pass < 14; pass++) {
    for (const n of nodes) {
      if (n.kind === 'INPUT' || n.kind === 'GND') continue;
      const incoming = edges.filter((e) => e.toNodeId === n.id);
      const portVal = (idx: number) => readEdge(incoming.find((e) => e.toPortIndex === idx));

      if (n.kind === 'OUT') {
        vals[n.id] = [portVal(0)];
      } else if (n.kind === 'NOT') {
        vals[n.id] = [!portVal(0)];
      } else if (n.kind === 'AND') {
        vals[n.id] = [portVal(0) && portVal(1)];
      } else if (n.kind === 'NAND') {
        vals[n.id] = [!(portVal(0) && portVal(1))];
      } else if (n.kind === 'XOR') {
        vals[n.id] = [portVal(0) !== portVal(1)];
      } else if (n.kind === 'OR') {
        vals[n.id] = [incoming.some((e) => readEdge(e))];
      } else if (n.kind === 'HALF_ADDER') {
        const a = portVal(0);
        const b = portVal(1);
        vals[n.id] = [a !== b, a && b];
      } else if (n.kind === 'FULL_ADDER') {
        const a = portVal(0);
        const b = portVal(1);
        const cin = portVal(2);
        const axb = a !== b;
        vals[n.id] = [axb !== cin, (a && b) || (axb && cin)];
      }
    }
  }
  return vals;
}

function buildSymbolicExpr(
  nodeId: string,
  nodes: LogicNode[],
  edges: LogicEdge[],
  depth = 0,
  outPortIdx = 0,
): string {
  if (depth > 8) return '…';
  const node = nodes.find((n) => n.id === nodeId);
  if (!node) return '?';
  if (node.kind === 'INPUT') return node.label;
  if (node.kind === 'GND') return '0';
  const incoming = edges.filter((e) => e.toNodeId === node.id).sort((a, b) => a.toPortIndex - b.toPortIndex);
  if (incoming.length === 0) return '0';

  const exprForPort = (idx: number) => {
    const edge = incoming.find((e) => e.toPortIndex === idx);
    return edge ? buildSymbolicExpr(edge.fromNodeId, nodes, edges, depth + 1, edge.fromPortIndex ?? 0) : '0';
  };

  if (node.kind === 'OUT') {
    const first = incoming[0];
    return buildSymbolicExpr(first.fromNodeId, nodes, edges, depth + 1, first.fromPortIndex ?? 0);
  }
  if (node.kind === 'NOT') {
    const first = incoming[0];
    const inner = buildSymbolicExpr(first.fromNodeId, nodes, edges, depth + 1, first.fromPortIndex ?? 0);
    return `¬(${inner})`;
  }
  if (node.kind === 'HALF_ADDER') {
    const a = exprForPort(0);
    const b = exprForPort(1);
    return outPortIdx === 0 ? `(${a} ⊕ ${b})` : `(${a} · ${b})`;
  }
  if (node.kind === 'FULL_ADDER') {
    const a = exprForPort(0);
    const b = exprForPort(1);
    const cin = exprForPort(2);
    return outPortIdx === 0
      ? `(${a} ⊕ ${b} ⊕ ${cin})`
      : `(${a}·${b} + ${cin}·(${a} ⊕ ${b}))`;
  }
  const parts = incoming.map((e) =>
    buildSymbolicExpr(e.fromNodeId, nodes, edges, depth + 1, e.fromPortIndex ?? 0),
  );
  if (node.kind === 'AND') return parts.join(' · ');
  if (node.kind === 'NAND') return `¬(${parts.join(' · ')})`;
  if (node.kind === 'XOR') return `(${parts.join(' ⊕ ')})`;
  if (node.kind === 'OR') return parts.join(' + ');
  return node.label;
}

function getWireVisual(fromNode: LogicNode | undefined, isHigh: boolean): { stroke: string; glow: string; labelColor: string } {
  if (!isHigh) {
    return { stroke: '#38BDF8', glow: 'rgba(56,189,248,0.65)', labelColor: '#38BDF8' };
  }
  if (fromNode?.kind === 'NAND') {
    return { stroke: '#F59E0B', glow: 'rgba(245,158,11,0.75)', labelColor: '#FBBF24' };
  }
  if (fromNode?.kind === 'NOT') {
    return { stroke: '#A855F7', glow: 'rgba(168,85,247,0.8)', labelColor: '#C084FC' };
  }
  return { stroke: '#4ADE80', glow: 'rgba(74,222,128,0.8)', labelColor: '#4ADE80' };
}

function buildOrthogonalPath(p1: { x: number; y: number }, p2: { x: number; y: number }, laneOffset = 0): {
  d: string;
  mid: { x: number; y: number };
} {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  if (Math.abs(dy) < 8 && dx > 0) {
    return {
      d: `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y}`,
      mid: { x: (p1.x + p2.x) / 2, y: p1.y - 10 },
    };
  }
  const midX = p1.x + Math.max(24, Math.min(dx * 0.45 + laneOffset, dx - 24));
  const r = Math.min(10, Math.abs(dy) / 2, Math.abs(midX - p1.x) / 2, Math.abs(p2.x - midX) / 2);
  const sy = dy >= 0 ? 1 : -1;
  if (dx >= 28 && r >= 2) {
    const d = [
      `M ${p1.x} ${p1.y}`,
      `L ${midX - r} ${p1.y}`,
      `Q ${midX} ${p1.y} ${midX} ${p1.y + sy * r}`,
      `L ${midX} ${p2.y - sy * r}`,
      `Q ${midX} ${p2.y} ${midX + r} ${p2.y}`,
      `L ${p2.x} ${p2.y}`,
    ].join(' ');
    return { d, mid: { x: (p1.x + midX) / 2, y: p1.y - 10 } };
  }
  // Fallback smooth orthogonal dogleg for reversed X
  const d = `M ${p1.x} ${p1.y} L ${p1.x + 22} ${p1.y} L ${p1.x + 22} ${(p1.y + p2.y) / 2} L ${p2.x - 22} ${(p1.y + p2.y) / 2} L ${p2.x - 22} ${p2.y} L ${p2.x} ${p2.y}`;
  return { d, mid: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 - 10 } };
}

const PALETTE_ITEMS: { kind: LogicGateKind; label: string; color: string; dark: string; inputs: number }[] = [
  { kind: 'AND', label: 'AND', color: '#43B55C', dark: '#1F6B33', inputs: 2 },
  { kind: 'OR', label: 'OR', color: '#39B6C5', dark: '#176B78', inputs: 2 },
  { kind: 'NOT', label: 'NOT', color: '#8B5CF6', dark: '#4C1D95', inputs: 1 },
  { kind: 'NAND', label: 'NAND', color: '#F5B027', dark: '#A16207', inputs: 2 },
  { kind: 'XOR', label: 'XOR', color: '#3B82F6', dark: '#1D4ED8', inputs: 2 },
  { kind: 'HALF_ADDER', label: 'HALF ADDER', color: '#14B8A6', dark: '#0F766E', inputs: 2 },
  { kind: 'FULL_ADDER', label: 'FULL ADDER', color: '#6366F1', dark: '#4338CA', inputs: 3 },
  { kind: 'INPUT', label: 'INPUT', color: '#22C55E', dark: '#14532D', inputs: 0 },
  { kind: 'GND', label: 'GND', color: '#64748B', dark: '#334155', inputs: 0 },
  { kind: 'OUT', label: 'OUT', color: '#4ADE80', dark: '#166534', inputs: 1 },
];

function parseInitialLogicProject(project?: ElectroGroundProject): LogicCircuitSnapshot | null {
  if (!project?.payload) return null;
  try {
    const parsed = JSON.parse(project.payload) as LogicCircuitSnapshot;
    if (Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
      return { nodes: parsed.nodes, edges: parsed.edges };
    }
  } catch {
    // ignore invalid payload
  }
  return null;
}

export const LogicGateDiagramWorkbench: React.FC<LogicGateDiagramWorkbenchProps> = ({
  storageKey = 'digital-logic-diagram',
  topicId,
  sourceTopicTitle,
  title = 'Logic Gate Simulator',
  initialProject,
  onProjectSaved,
}) => {
  const initialSnapshot = parseInitialLogicProject(initialProject) ?? createTopicStarter(topicId);
  const [nodes, setNodes] = useState<LogicNode[]>(() => initialSnapshot.nodes);
  const [edges, setEdges] = useState<LogicEdge[]>(() => initialSnapshot.edges);
  const [simEnabled, setSimEnabled] = useState<boolean>(true);
  const [liveValues, setLiveValues] = useState<boolean>(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [wiringFrom, setWiringFrom] = useState<{ nodeId: string; portIndex: number } | null>(null);
  const [pointerSvg, setPointerSvg] = useState<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState<{ id: string; ox: number; oy: number } | null>(null);
  const [showHelp, setShowHelp] = useState<boolean>(false);
  const [showOpenMenu, setShowOpenMenu] = useState<boolean>(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [stepCount, setStepCount] = useState<number>(0);

  useEffect(() => {
    const restored = parseInitialLogicProject(initialProject);
    const starter = restored ?? createTopicStarter(topicId);
    setNodes(starter.nodes);
    setEdges(starter.edges);
    setSelectedNodeId(null);
    setWiringFrom(null);
    setSimEnabled(true);
  }, [topicId, initialProject]);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const seqRef = useRef<number>(100);

  const signalValues = useMemo(() => {
    if (!simEnabled) return {} as Record<string, boolean[]>;
    return evaluateLogic(nodes, edges);
  }, [nodes, edges, simEnabled, stepCount]);

  const inputNodes = useMemo(() => nodes.filter((n) => n.kind === 'INPUT'), [nodes]);
  const outputNodes = useMemo(() => nodes.filter((n) => n.kind === 'OUT'), [nodes]);
  const gateCount = useMemo(
    () => nodes.filter((n) => !['INPUT', 'GND', 'OUT'].includes(n.kind)).length,
    [nodes],
  );

  // Compute full truth table (up to 4 inputs)
  const truthTable = useMemo(() => {
    const capped = inputNodes.slice(0, 4);
    if (capped.length === 0 || outputNodes.length === 0) return [];
    const total = 1 << capped.length;
    const rows: { inputs: boolean[]; outputs: boolean[]; isCurrent: boolean }[] = [];
    for (let mask = 0; mask < total; mask++) {
      const override: Record<string, boolean> = {};
      const inBits: boolean[] = [];
      let matchesCurrent = true;
      for (let b = 0; b < capped.length; b++) {
        const bit = Boolean((mask >> (capped.length - 1 - b)) & 1);
        override[capped[b].id] = bit;
        inBits.push(bit);
        if (Boolean(capped[b].value) !== bit) matchesCurrent = false;
      }
      const evalMap = evaluateLogic(nodes, edges, override);
      rows.push({
        inputs: inBits,
        outputs: outputNodes.map((o) => Boolean(evalMap[o.id]?.[0])),
        isCurrent: matchesCurrent,
      });
    }
    return rows;
  }, [inputNodes, outputNodes, nodes, edges]);

  const explanation = useMemo(() => {
    if (outputNodes.length === 0) {
      return {
        summary: 'Add an OUT block and connect a gate output to analyze the Boolean function.',
        formula: 'OUT = —',
      };
    }
    const primaryOut = outputNodes[0];
    const formula = `${primaryOut.label} = ${buildSymbolicExpr(primaryOut.id, nodes, edges)}`;
    const allOne = truthTable.length > 0 && truthTable.every((r) => r.outputs[0]);
    const allZero = truthTable.length > 0 && truthTable.every((r) => !r.outputs[0]);
    const summary = allOne
      ? `The circuit outputs 1 for all input combinations (tautology).`
      : allZero
        ? `The circuit outputs 0 for all input combinations.`
        : `Outputs 1 for ${truthTable.filter((r) => r.outputs[0]).length} of ${truthTable.length} input combinations.`;
    return { summary, formula };
  }, [outputNodes, nodes, edges, truthTable]);

  const tutorLogicContext = useMemo(() => {
    const inputsState: Record<string, unknown> = {
      simulation_enabled: simEnabled ? 'ON' : 'OFF',
    };
    for (const inp of inputNodes) {
      inputsState[`input_${inp.label}`] = inp.value ? 1 : 0;
    }

    const outputsResult: Record<string, unknown> = {
      boolean_formula: explanation.formula,
      summary: explanation.summary,
    };
    if (simEnabled) {
      for (const out of outputNodes) {
        outputsResult[`output_${out.label}`] = signalValues[out.id]?.[0] ? 1 : 0;
      }
    }

    return {
      circuit_name: title,
      component_values: {
        gate_count: gateCount,
        wire_count: edges.length,
        gates_placed: nodes
          .filter((n) => !['INPUT', 'GND', 'OUT'].includes(n.kind))
          .map((n) => n.kind)
          .join(', ') || 'none',
      },
      simulation_state: inputsState,
      simulation_results: outputsResult,
    };
  }, [title, gateCount, edges.length, nodes, simEnabled, inputNodes, outputNodes, explanation, signalValues]);

  usePublishSimulationContext(tutorLogicContext);

  const toSvgCoords = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { x: 450, y: 260 };
    const rect = svg.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 900,
      y: ((clientY - rect.top) / rect.height) * 560,
    };
  }, []);

  const addGate = useCallback((kind: LogicGateKind, pos?: { x: number; y: number }) => {
    setNodes((prev) => {
      const sameCount = prev.filter((n) => n.kind === kind).length;
      const label =
        kind === 'INPUT'
          ? String.fromCharCode(65 + (sameCount % 26))
          : kind === 'OUT'
            ? sameCount === 0
              ? 'OUT'
              : `OUT${sameCount + 1}`
            : kind === 'HALF_ADDER'
              ? 'HA'
              : kind === 'FULL_ADDER'
                ? 'FA'
                : kind;
      const x = Math.max(70, Math.min(830, Math.round((pos?.x ?? 260 + (prev.length % 5) * 110) / 10) * 10));
      const y = Math.max(70, Math.min(490, Math.round((pos?.y ?? 140 + (prev.length % 4) * 95) / 10) * 10));
      const newNode: LogicNode = {
        id: `n_${seqRef.current++}`,
        kind,
        label,
        x,
        y,
        value: kind === 'INPUT' ? true : false,
      };
      setSelectedNodeId(newNode.id);
      return [...prev, newNode];
    });
  }, []);

  const deleteSelected = useCallback(() => {
    if (!selectedNodeId) return;
    setNodes((prev) => prev.filter((n) => n.id !== selectedNodeId));
    setEdges((prev) => prev.filter((e) => e.fromNodeId !== selectedNodeId && e.toNodeId !== selectedNodeId));
    setSelectedNodeId(null);
  }, [selectedNodeId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedNodeId) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        deleteSelected();
      } else if (e.key === 'Escape') {
        setWiringFrom(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteSelected, selectedNodeId]);

  const handleSave = () => {
    try {
      localStorage.setItem(`${STORAGE_PREFIX}${storageKey}`, JSON.stringify({ nodes, edges }));
      setSaveToast('Saved locally');
      setTimeout(() => setSaveToast(null), 1800);
    } catch {
      // ignore storage errors
    }
  };

  const handleLoadSaved = () => {
    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${storageKey}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as LogicCircuitSnapshot;
      if (Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
        setNodes(parsed.nodes);
        setEdges(parsed.edges);
        setShowOpenMenu(false);
      }
    } catch {
      // ignore
    }
  };

  const handleStep = () => {
    // Cycle input bit pattern for quick interactive stepping!
    if (inputNodes.length === 0) return;
    setStepCount((s) => s + 1);
    const capped = inputNodes.slice(0, 4);
    let currentMask = 0;
    capped.forEach((n, idx) => {
      if (n.value) currentMask |= 1 << (capped.length - 1 - idx);
    });
    const nextMask = (currentMask + 1) % (1 << capped.length);
    setNodes((prev) =>
      prev.map((n) => {
        const idx = capped.findIndex((c) => c.id === n.id);
        if (idx === -1) return n;
        return { ...n, value: Boolean((nextMask >> (capped.length - 1 - idx)) & 1) };
      }),
    );
    setSimEnabled(true);
  };

  return (
    <div className="rounded-2xl overflow-hidden border border-[#1E293B] bg-[#0B1018] text-slate-100 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.85)]">
      {/* Window Title Bar */}
      <div className="px-4 py-2.5 bg-[#0F1622] border-b border-[#1E293B] flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <span className="w-5 h-5 rounded bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] text-cyan-300 font-mono">
            ⊞
          </span>
          <span>{title}</span>
        </div>
        {saveToast && (
          <span className="text-xs font-semibold text-emerald-400">{saveToast}</span>
        )}
      </div>

      {/* Action Toolbar */}
      <div className="px-4 py-2.5 bg-[#101723] border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 relative">
          <button
            type="button"
            onClick={() => {
              setNodes([]);
              setEdges([]);
              setSelectedNodeId(null);
              setWiringFrom(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161F2E] hover:bg-[#1E2A3D] border border-[#263244] text-xs font-medium text-slate-200 cursor-pointer transition-colors"
          >
            <FilePlus2 className="w-3.5 h-3.5 text-slate-400" />
            <span>New</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowOpenMenu((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161F2E] hover:bg-[#1E2A3D] border border-[#263244] text-xs font-medium text-slate-200 cursor-pointer transition-colors"
            >
              <FolderOpen className="w-3.5 h-3.5 text-slate-400" />
              <span>Open</span>
            </button>
            {showOpenMenu && (
              <div className="absolute left-0 top-10 z-30 w-56 rounded-xl bg-[#131C2B] border border-[#2A374C] shadow-2xl p-1.5 space-y-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    const s = createReferenceStarter();
                    setNodes(s.nodes);
                    setEdges(s.edges);
                    setShowOpenMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/10 text-slate-100 cursor-pointer"
                >
                  Reference Circuit (AND·NOT + NAND + XOR → OR)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const s = createHalfAdderStarter();
                    setNodes(s.nodes);
                    setEdges(s.edges);
                    setShowOpenMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/10 text-slate-100 cursor-pointer"
                >
                  Half Adder (SUM + CARRY)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const s = createFullAdderStarter();
                    setNodes(s.nodes);
                    setEdges(s.edges);
                    setShowOpenMenu(false);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/10 text-slate-100 cursor-pointer"
                >
                  Full Adder Block (SUM + COUT)
                </button>
                <button
                  type="button"
                  onClick={handleLoadSaved}
                  className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/10 text-emerald-300 cursor-pointer"
                >
                  Restore Last Saved Circuit
                </button>
              </div>
            )}
          </div>

          <SaveElectroGroundButton
            mode="logic-diagram"
            defaultName={initialProject?.name ?? sourceTopicTitle ?? title}
            sourceTopicId={topicId}
            sourceTopicTitle={sourceTopicTitle}
            existingProjectId={initialProject?.id}
            getPayload={() => ({
              payload: JSON.stringify({ nodes, edges }),
              componentCount: nodes.length,
            })}
            onSaved={(saved) => {
              handleSave();
              onProjectSaved?.(saved);
            }}
          />

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161F2E] hover:bg-[#1E2A3D] border border-[#263244] text-xs font-medium text-slate-200 cursor-pointer transition-colors"
          >
            <Save className="w-3.5 h-3.5 text-slate-400" />
            <span>Quick Save</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (selectedNodeId) {
                deleteSelected();
              } else {
                setNodes([]);
                setEdges([]);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161F2E] hover:bg-[#1E2A3D] border border-[#263244] text-xs font-medium text-slate-200 cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5 text-slate-400" />
            <span>{selectedNodeId ? 'Delete Gate' : 'Clear'}</span>
          </button>
        </div>

        {/* Right Simulation Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSimEnabled((v) => !v)}
            className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#161F2E] border border-[#263244] text-xs font-semibold text-slate-200 cursor-pointer"
          >
            <span className="text-slate-400">Simulation</span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold transition-colors ${
                simEnabled ? 'bg-emerald-500 text-slate-950' : 'bg-slate-700 text-slate-300'
              }`}
            >
              {simEnabled ? 'ON' : 'OFF'}
              <span className={`w-2 h-2 rounded-full ${simEnabled ? 'bg-white' : 'bg-slate-400'}`} />
            </span>
          </button>

          <button
            type="button"
            title="Run simulation"
            onClick={() => setSimEnabled(true)}
            className="p-2 rounded-lg bg-[#161F2E] hover:bg-[#1E2A3D] border border-[#263244] text-slate-200 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
          </button>

          <button
            type="button"
            onClick={handleStep}
            title="Step through input combinations"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#161F2E] hover:bg-[#1E2A3D] border border-[#263244] text-xs font-medium text-slate-200 cursor-pointer"
          >
            <StepForward className="w-3.5 h-3.5" />
            <span>Step</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHelp((v) => !v)}
            title="Quick controls guide"
            className="p-2 rounded-lg bg-[#161F2E] hover:bg-[#1E2A3D] border border-[#263244] text-slate-300 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setLiveValues((v) => !v)}
            title="Toggle wire values"
            className="p-2 rounded-lg bg-[#161F2E] hover:bg-[#1E2A3D] border border-[#263244] text-slate-300 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {showHelp && (
        <div className="px-4 py-2.5 bg-cyan-950/50 border-b border-cyan-500/25 text-xs text-cyan-100 flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>How to use:</strong> Drag (or click) any gate from <strong>GATE PALETTE</strong> onto the canvas · Click a right output dot then a left input dot to connect · Click <strong>INPUT</strong> squares to toggle 1/0 · Click any wire to delete it · Press <strong>Step</strong> to cycle all input rows!
          </span>
          <button type="button" onClick={() => setShowHelp(false)} className="text-cyan-300 font-bold cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* 3-Column Workbench Body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[560px]">
        {/* LEFT SIDEBAR: GATE PALETTE */}
        <aside className="lg:col-span-2 bg-[#0E141E] border-b lg:border-b-0 lg:border-r border-[#1E293B] p-3 flex flex-col justify-between gap-3">
          <div className="space-y-2.5">
            <div>
              <h3 className="text-[11px] font-bold tracking-[0.14em] uppercase text-slate-300">
                GATE PALETTE
              </h3>
              <p className="text-[11px] text-slate-500">Drag gates to the canvas</p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
              {PALETTE_ITEMS.map((item) => (
                <div
                  key={item.kind}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('logic/gate', item.kind)}
                  onClick={() => addGate(item.kind)}
                  className="group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#151E2C] hover:bg-[#1C283A] border border-[#243044] hover:border-slate-500/60 cursor-grab active:cursor-grabbing transition-all shadow-sm"
                >
                  <svg viewBox="0 0 64 34" className="w-14 h-8 shrink-0">
                    {item.kind === 'INPUT' ? (
                      <>
                        <rect x={14} y={4} width={26} height={26} rx={5} fill="#111926" stroke="#22C55E" strokeWidth={2} />
                        <text x={27} y={22} fontSize={14} fontWeight="bold" fill="#4ADE80" textAnchor="middle">1</text>
                      </>
                    ) : item.kind === 'GND' ? (
                      <>
                        <rect x={14} y={4} width={26} height={26} rx={5} fill="#111926" stroke="#64748B" strokeWidth={2} />
                        <text x={27} y={22} fontSize={14} fontWeight="bold" fill="#CBD5E1" textAnchor="middle">0</text>
                      </>
                    ) : item.kind === 'OUT' ? (
                      <>
                        <rect x={14} y={4} width={26} height={26} rx={5} fill="#111926" stroke="#4ADE80" strokeWidth={2} />
                        <text x={27} y={22} fontSize={12} fontWeight="bold" fill="#4ADE80" textAnchor="middle">OUT</text>
                      </>
                    ) : item.kind === 'HALF_ADDER' || item.kind === 'FULL_ADDER' ? (
                      <>
                        <line x1={6} y1={9} x2={16} y2={9} stroke="#94A3B8" strokeWidth={1.5} />
                        {item.kind === 'FULL_ADDER' && (
                          <line x1={6} y1={17} x2={16} y2={17} stroke="#94A3B8" strokeWidth={1.5} />
                        )}
                        <line x1={6} y1={25} x2={16} y2={25} stroke="#94A3B8" strokeWidth={1.5} />
                        <line x1={48} y1={11} x2={58} y2={11} stroke="#94A3B8" strokeWidth={1.5} />
                        <line x1={48} y1={23} x2={58} y2={23} stroke="#94A3B8" strokeWidth={1.5} />
                        <rect x={16} y={4} width={32} height={26} rx={5} fill={item.color} stroke={item.dark} strokeWidth={1.6} />
                        <text x={32} y={21} fontSize={11} fontWeight="800" fill="#FFFFFF" textAnchor="middle">
                          {item.kind === 'HALF_ADDER' ? 'HA' : 'FA'}
                        </text>
                      </>
                    ) : (
                      <>
                        <text x={4} y={13} fontSize={8} fill="#94A3B8">A</text>
                        {item.inputs === 2 && <text x={4} y={27} fontSize={8} fill="#94A3B8">B</text>}
                        <line x1={12} y1={item.inputs === 1 ? 17 : 11} x2={22} y2={item.inputs === 1 ? 17 : 11} stroke="#94A3B8" strokeWidth={1.6} />
                        {item.inputs === 2 && <line x1={12} y1={23} x2={22} y2={23} stroke="#94A3B8" strokeWidth={1.6} />}
                        <line x1={48} y1={17} x2={58} y2={17} stroke="#94A3B8" strokeWidth={1.6} />
                        {item.kind === 'AND' && (
                          <path d="M 20 6 L 34 6 A 11 11 0 0 1 34 28 L 20 28 Z" fill={item.color} stroke={item.dark} strokeWidth={1.5} />
                        )}
                        {item.kind === 'NAND' && (
                          <>
                            <path d="M 20 6 L 32 6 A 11 11 0 0 1 32 28 L 20 28 Z" fill={item.color} stroke={item.dark} strokeWidth={1.5} />
                            <circle cx={46} cy={17} r={3.2} fill="#0E141E" stroke={item.color} strokeWidth={1.8} />
                          </>
                        )}
                        {item.kind === 'OR' && (
                          <path d="M 20 6 Q 36 6 47 17 Q 36 28 20 28 Q 26 17 20 6 Z" fill={item.color} stroke={item.dark} strokeWidth={1.5} />
                        )}
                        {item.kind === 'XOR' && (
                          <>
                            <path d="M 16 6 Q 22 17 16 28" fill="none" stroke={item.color} strokeWidth={2} />
                            <path d="M 21 6 Q 36 6 47 17 Q 36 28 21 28 Q 27 17 21 6 Z" fill={item.color} stroke={item.dark} strokeWidth={1.5} />
                          </>
                        )}
                        {item.kind === 'NOT' && (
                          <>
                            <polygon points="21,6 44,17 21,28" fill={item.color} stroke={item.dark} strokeWidth={1.5} />
                            <circle cx={47} cy={17} r={3.2} fill="#0E141E" stroke={item.color} strokeWidth={1.8} />
                          </>
                        )}
                      </>
                    )}
                  </svg>
                  <span className="text-[11px] font-bold tracking-wide text-slate-200 pr-1 text-right leading-tight">{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-dashed border-[#2A374C] bg-[#0B1018]/70 px-3 py-2.5 text-[11px] text-slate-400 text-center leading-snug">
            Drag &amp; Drop gates to build your circuit
          </div>
        </aside>

        {/* CENTER CANVAS: INTERACTIVE LOGIC DIAGRAM */}
        <div
          className="lg:col-span-7 relative bg-[#0A1019] overflow-hidden select-none"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const kind = e.dataTransfer.getData('logic/gate') as LogicGateKind;
            if (!kind) return;
            addGate(kind, toSvgCoords(e.clientX, e.clientY));
          }}
        >
          <svg
            ref={svgRef}
            viewBox="0 0 900 560"
            className="w-full h-full min-h-[480px] block"
            onMouseMove={(e) => {
              const pt = toSvgCoords(e.clientX, e.clientY);
              if (wiringFrom) setPointerSvg(pt);
              if (dragging) {
                setNodes((prev) =>
                  prev.map((n) =>
                    n.id === dragging.id
                      ? {
                          ...n,
                          x: Math.max(60, Math.min(840, Math.round((pt.x - dragging.ox) / 8) * 8)),
                          y: Math.max(60, Math.min(500, Math.round((pt.y - dragging.oy) / 8) * 8)),
                        }
                      : n,
                  ),
                );
              }
            }}
            onMouseUp={() => setDragging(null)}
            onClick={(e) => {
              if (e.target === svgRef.current) {
                setSelectedNodeId(null);
                setWiringFrom(null);
              }
            }}
          >
            <defs>
              {/* Dark Fine Blueprint Grid */}
              <pattern id="logicSimGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#151E2E" strokeWidth="1" />
              </pattern>

              {/* Soft Neon Glow Filters */}
              <filter id="wireGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              <filter id="gateShadow" x="-25%" y="-25%" width="150%" height="160%">
                <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#000000" floodOpacity="0.65" />
              </filter>

              {/* 3D Gate Gradients matching reference screenshot */}
              <linearGradient id="gradAND" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4CC366" />
                <stop offset="100%" stopColor="#236E35" />
              </linearGradient>
              <linearGradient id="gradOR" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#42C2D1" />
                <stop offset="100%" stopColor="#1B6E7D" />
              </linearGradient>
              <linearGradient id="gradNOT" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#9461FB" />
                <stop offset="100%" stopColor="#4C2299" />
              </linearGradient>
              <linearGradient id="gradNAND" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F5B82E" />
                <stop offset="100%" stopColor="#A8640A" />
              </linearGradient>
              <linearGradient id="gradXOR" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B88F6" />
                <stop offset="100%" stopColor="#1C4DB8" />
              </linearGradient>
              <linearGradient id="gradHA" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2DD4BF" />
                <stop offset="100%" stopColor="#0F766E" />
              </linearGradient>
              <linearGradient id="gradFA" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#818CF8" />
                <stop offset="100%" stopColor="#3730A3" />
              </linearGradient>
            </defs>

            <rect width="900" height="560" fill="url(#logicSimGrid)" />

            {/* Signal Wires with Neon Glow + Signal Beads + Inline 1/0 Values */}
            {edges.map((edge, idx) => {
              const from = nodes.find((n) => n.id === edge.fromNodeId);
              const to = nodes.find((n) => n.id === edge.toNodeId);
              if (!from || !to) return null;
              const fromPort = edge.fromPortIndex ?? 0;
              const p1 = getOutputPortPos(from, fromPort);
              const totalPorts = getPortCount(to.kind, edges, to.id);
              const p2 = getInputPortPos(to, edge.toPortIndex, totalPorts);
              const isHigh = Boolean(signalValues[from.id]?.[fromPort]);
              const vis = getWireVisual(from, isHigh);
              const laneShift = ((idx % 3) - 1) * 18;
              const { d, mid } = buildOrthogonalPath(p1, p2, laneShift);

              return (
                <g
                  key={edge.id}
                  className="cursor-pointer group"
                  onClick={(e) => {
                    e.stopPropagation();
                    setEdges((prev) => prev.filter((item) => item.id !== edge.id));
                  }}
                >
                  {/* Wide hit target */}
                  <path d={d} fill="none" stroke="transparent" strokeWidth={14} />
                  {/* Glow aura */}
                  {simEnabled && (
                    <path
                      d={d}
                      fill="none"
                      stroke={vis.stroke}
                      strokeWidth={6}
                      strokeOpacity={0.28}
                      filter="url(#wireGlow)"
                    />
                  )}
                  {/* Core wire */}
                  <path
                    d={d}
                    fill="none"
                    stroke={simEnabled ? vis.stroke : '#475569'}
                    strokeWidth={2.6}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="group-hover:stroke-rose-400 transition-colors"
                  />
                  {/* Glowing signal node bead on wire */}
                  {simEnabled && (
                    <circle r={4} fill="#FFFFFF" stroke={vis.stroke} strokeWidth={2} filter="url(#wireGlow)">
                      <animateMotion dur="2.2s" repeatCount="indefinite" path={d} />
                    </circle>
                  )}
                  {/* Inline Live Value 1/0 */}
                  {simEnabled && liveValues && (
                    <text
                      x={mid.x}
                      y={mid.y}
                      fontSize={14}
                      fontWeight="700"
                      fontFamily="monospace"
                      fill={vis.labelColor}
                      textAnchor="middle"
                    >
                      {isHigh ? '1' : '0'}
                    </text>
                  )}
                </g>
              );
            })}

            {/* Active Wiring Preview Line */}
            {wiringFrom && pointerSvg && (() => {
              const src = nodes.find((n) => n.id === wiringFrom.nodeId);
              if (!src) return null;
              const p1 = getOutputPortPos(src, wiringFrom.portIndex);
              return (
                <line
                  x1={p1.x}
                  y1={p1.y}
                  x2={pointerSvg.x}
                  y2={pointerSvg.y}
                  stroke="#38BDF8"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                />
              );
            })()}

            {/* Nodes: Inputs, Outputs & 3D Color-Coded Logic Gates */}
            {nodes.map((node) => {
              const isHigh = Boolean(signalValues[node.id]?.[0]);
              const isSelected = selectedNodeId === node.id;
              const totalInputs = getPortCount(node.kind, edges, node.id);
              const totalOutputs = getOutputPortCount(node.kind);

              return (
                <g
                  key={node.id}
                  className="cursor-move"
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    const pt = toSvgCoords(e.clientX, e.clientY);
                    setSelectedNodeId(node.id);
                    setDragging({ id: node.id, ox: pt.x - node.x, oy: pt.y - node.y });
                  }}
                >
                  {/* Selection Highlight */}
                  {isSelected && (
                    <rect
                      x={node.x - 56}
                      y={node.y - 44}
                      width={112}
                      height={88}
                      rx={14}
                      fill="rgba(56,189,248,0.08)"
                      stroke="#38BDF8"
                      strokeWidth={1.4}
                      strokeDasharray="4 3"
                    />
                  )}

                  {/* INPUT / GND / OUT Beveled Tiles */}
                  {(node.kind === 'INPUT' || node.kind === 'GND' || node.kind === 'OUT') ? (
                    <g
                      filter="url(#gateShadow)"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (node.kind === 'INPUT') {
                          setNodes((prev) =>
                            prev.map((item) =>
                              item.id === node.id ? { ...item, value: !item.value } : item,
                            ),
                          );
                        }
                      }}
                    >
                      <text
                        x={node.x}
                        y={node.y - 40}
                        fontSize={14}
                        fontWeight="700"
                        fill="#CBD5E1"
                        textAnchor="middle"
                      >
                        {node.label}
                      </text>
                      {/* Outer glow rim */}
                      <rect
                        x={node.x - 32}
                        y={node.y - 32}
                        width={64}
                        height={64}
                        rx={12}
                        fill="#101824"
                        stroke={
                          node.kind === 'GND'
                            ? '#64748B'
                            : isHigh
                              ? '#22C55E'
                              : '#0EA5E9'
                        }
                        strokeWidth={3}
                      />
                      <rect
                        x={node.x - 25}
                        y={node.y - 25}
                        width={50}
                        height={50}
                        rx={8}
                        fill="#0A1018"
                        stroke="rgba(255,255,255,0.06)"
                      />
                      <text
                        x={node.x}
                        y={node.y + 11}
                        fontSize={30}
                        fontWeight="700"
                        fontFamily="monospace"
                        fill={
                          node.kind === 'GND'
                            ? '#94A3B8'
                            : isHigh
                              ? '#4ADE80'
                              : '#38BDF8'
                        }
                        textAnchor="middle"
                      >
                        {node.kind === 'GND' ? '0' : isHigh ? '1' : '0'}
                      </text>
                    </g>
                  ) : (
                    /* 3D Shaded IEEE Logic Gate Body */
                    <g transform={`translate(${node.x}, ${node.y})`} filter="url(#gateShadow)">
                      {node.kind === 'AND' && (
                        <>
                          <path d="M -42 -32 L 4 -32 A 32 32 0 0 1 4 32 L -42 32 Z" fill="url(#gradAND)" stroke="#6EE787" strokeWidth={1.6} />
                          <text x={-6} y={6} fontSize={15} fontWeight="800" fill="#FFFFFF" textAnchor="middle">AND</text>
                        </>
                      )}
                      {node.kind === 'NAND' && (
                        <>
                          <path d="M -42 -32 L 2 -32 A 32 32 0 0 1 2 32 L -42 32 Z" fill="url(#gradNAND)" stroke="#FCD34D" strokeWidth={1.6} />
                          <circle cx={42} cy={0} r={7} fill="#141C28" stroke="#FBBF24" strokeWidth={2.5} />
                          <text x={-8} y={6} fontSize={14} fontWeight="800" fill="#FFFFFF" textAnchor="middle">NAND</text>
                        </>
                      )}
                      {node.kind === 'OR' && (
                        <>
                          <path d="M -44 -34 Q 8 -34 44 0 Q 8 34 -44 34 Q -24 0 -44 -34 Z" fill="url(#gradOR)" stroke="#67E8F9" strokeWidth={1.6} />
                          <text x={-2} y={6} fontSize={15} fontWeight="800" fill="#FFFFFF" textAnchor="middle">OR</text>
                        </>
                      )}
                      {node.kind === 'XOR' && (
                        <>
                          <path d="M -52 -32 Q -34 0 -52 32" fill="none" stroke="#60A5FA" strokeWidth={3.5} strokeLinecap="round" />
                          <path d="M -42 -32 Q 8 -32 44 0 Q 8 32 -42 32 Q -24 0 -42 -32 Z" fill="url(#gradXOR)" stroke="#93C5FD" strokeWidth={1.6} />
                          <text x={-2} y={6} fontSize={14} fontWeight="800" fill="#FFFFFF" textAnchor="middle">XOR</text>
                        </>
                      )}
                      {node.kind === 'NOT' && (
                        <>
                          <polygon points="-36,-30 30,0 -36,30" fill="url(#gradNOT)" stroke="#C4B5FD" strokeWidth={1.6} strokeLinejoin="round" />
                          <circle cx={37} cy={0} r={6.5} fill="#141C28" stroke="#C084FC" strokeWidth={2.5} />
                          <text x={-12} y={5} fontSize={13} fontWeight="800" fill="#FFFFFF" textAnchor="middle">NOT</text>
                        </>
                      )}
                      {node.kind === 'HALF_ADDER' && (
                        <>
                          <rect x={-46} y={-34} width={92} height={68} rx={12} fill="url(#gradHA)" stroke="#5EEAD4" strokeWidth={1.8} />
                          <text x={0} y={-2} fontSize={12} fontWeight="800" fill="#FFFFFF" textAnchor="middle">HALF</text>
                          <text x={0} y={13} fontSize={11} fontWeight="800" fill="#CCFBF1" textAnchor="middle">ADDER</text>
                          <text x={-36} y={-12} fontSize={9.5} fontWeight="700" fontFamily="monospace" fill="#F0FDFA">A</text>
                          <text x={-36} y={20} fontSize={9.5} fontWeight="700" fontFamily="monospace" fill="#F0FDFA">B</text>
                          <text x={35} y={-12} fontSize={9.5} fontWeight="800" fontFamily="monospace" fill="#FFFFFF" textAnchor="end">S</text>
                          <text x={35} y={20} fontSize={9.5} fontWeight="800" fontFamily="monospace" fill="#FDE68A" textAnchor="end">C</text>
                        </>
                      )}
                      {node.kind === 'FULL_ADDER' && (
                        <>
                          <rect x={-46} y={-38} width={92} height={76} rx={12} fill="url(#gradFA)" stroke="#A5B4FC" strokeWidth={1.8} />
                          <text x={0} y={-2} fontSize={12} fontWeight="800" fill="#FFFFFF" textAnchor="middle">FULL</text>
                          <text x={0} y={13} fontSize={11} fontWeight="800" fill="#E0E7FF" textAnchor="middle">ADDER</text>
                          <text x={-37} y={-18} fontSize={9} fontWeight="700" fontFamily="monospace" fill="#EEF2FF">A</text>
                          <text x={-37} y={4} fontSize={9} fontWeight="700" fontFamily="monospace" fill="#EEF2FF">B</text>
                          <text x={-37} y={26} fontSize={9} fontWeight="700" fontFamily="monospace" fill="#C7D2FE">Ci</text>
                          <text x={36} y={-12} fontSize={9.5} fontWeight="800" fontFamily="monospace" fill="#FFFFFF" textAnchor="end">S</text>
                          <text x={36} y={20} fontSize={9.5} fontWeight="800" fontFamily="monospace" fill="#FDE68A" textAnchor="end">Co</text>
                        </>
                      )}
                    </g>
                  )}

                  {/* Input Port Dots (left side) */}
                  {Array.from({ length: totalInputs }, (_, portIdx) => {
                    const pos = getInputPortPos(node, portIdx, totalInputs);
                    const connectedEdge = edges.find((e) => e.toNodeId === node.id && e.toPortIndex === portIdx);
                    const portHigh = connectedEdge
                      ? Boolean(signalValues[connectedEdge.fromNodeId]?.[connectedEdge.fromPortIndex ?? 0])
                      : false;
                    return (
                      <g
                        key={portIdx}
                        className="cursor-crosshair"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (wiringFrom && wiringFrom.nodeId !== node.id) {
                            setEdges((prev) => [
                              ...prev.filter((item) => !(item.toNodeId === node.id && item.toPortIndex === portIdx)),
                              {
                                id: `e_${seqRef.current++}`,
                                fromNodeId: wiringFrom.nodeId,
                                fromPortIndex: wiringFrom.portIndex,
                                toNodeId: node.id,
                                toPortIndex: portIdx,
                              },
                            ]);
                            setWiringFrom(null);
                          }
                        }}
                      >
                        <circle cx={pos.x} cy={pos.y} r={11} fill="transparent" />
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={5.5}
                          fill="#FFFFFF"
                          stroke={wiringFrom ? '#38BDF8' : portHigh ? '#4ADE80' : '#64748B'}
                          strokeWidth={2.6}
                        />
                      </g>
                    );
                  })}

                  {/* Output Port Dot(s) (right side — supports single & dual-output HA/FA blocks) */}
                  {Array.from({ length: totalOutputs }, (_, outIdx) => {
                    const pos = getOutputPortPos(node, outIdx);
                    const isStart = wiringFrom?.nodeId === node.id && wiringFrom?.portIndex === outIdx;
                    const portHigh = Boolean(signalValues[node.id]?.[outIdx]);
                    const vis = getWireVisual(node, portHigh);
                    return (
                      <g
                        key={`out_${outIdx}`}
                        className="cursor-crosshair"
                        onClick={(e) => {
                          e.stopPropagation();
                          setWiringFrom((cur) =>
                            cur && cur.nodeId === node.id && cur.portIndex === outIdx
                              ? null
                              : { nodeId: node.id, portIndex: outIdx },
                          );
                        }}
                      >
                        <circle cx={pos.x} cy={pos.y} r={12} fill="transparent" />
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={isStart ? 7 : 5.5}
                          fill="#FFFFFF"
                          stroke={isStart ? '#38BDF8' : vis.stroke}
                          strokeWidth={2.6}
                        />
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>

          {/* Subtle Bottom Canvas Instruction Box (matching reference) */}
          <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl border border-dashed border-[#2A374C] bg-[#0E1522]/90 text-[11.5px] text-slate-400 whitespace-nowrap">
            {wiringFrom
              ? 'Wiring mode: click any glowing input terminal dot on the left side of a gate'
              : 'Drag gates from the left panel and connect them to build circuits.'}
          </div>
        </div>

        {/* RIGHT INSPECTOR: TRUTH TABLE + EXPLANATION + SIGNAL LEGEND */}
        <aside className="lg:col-span-3 bg-[#0E141E] border-t lg:border-t-0 lg:border-l border-[#1E293B] p-3.5 space-y-3.5 flex flex-col">
          {/* 1. TRUTH TABLE */}
          <div className="rounded-xl bg-[#131B28] border border-[#222F44] p-3.5 space-y-2.5">
            <h3 className="text-[11px] font-bold tracking-[0.14em] uppercase text-slate-300">
              TRUTH TABLE
            </h3>
            {truthTable.length === 0 ? (
              <p className="text-xs text-slate-500">Add INPUT and OUT blocks to generate a live truth table.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-mono text-center">
                  <thead>
                    <tr className="border-b border-[#253248] text-slate-400">
                      {inputNodes.slice(0, 4).map((inp) => (
                        <th key={inp.id} className="py-1.5 font-semibold">{inp.label}</th>
                      ))}
                      {outputNodes.map((out) => (
                        <th key={out.id} className="py-1.5 font-bold text-emerald-400 border-l border-[#253248]">
                          {out.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {truthTable.map((row, idx) => (
                      <tr
                        key={idx}
                        className={row.isCurrent ? 'bg-emerald-500/12 font-bold' : 'border-t border-[#1C2637]'}
                      >
                        {row.inputs.map((bit, i) => (
                          <td key={i} className="py-1.5 text-slate-200">{bit ? '1' : '0'}</td>
                        ))}
                        {row.outputs.map((bit, i) => (
                          <td
                            key={i}
                            className={`py-1.5 border-l border-[#253248] font-bold ${
                              bit ? 'text-emerald-400' : 'text-sky-400'
                            }`}
                          >
                            {bit ? '1' : '0'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* 2. EXPLANATION */}
          <div className="rounded-xl bg-[#131B28] border border-[#222F44] p-3.5 space-y-2.5">
            <h3 className="text-[11px] font-bold tracking-[0.14em] uppercase text-slate-300">
              EXPLANATION
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">{explanation.summary}</p>
            <p className="text-[11px] text-slate-400">It implements the logic function:</p>
            <div className="rounded-lg bg-emerald-950/60 border border-emerald-500/40 px-3 py-2 text-xs font-mono font-semibold text-emerald-300 break-words">
              {explanation.formula}
            </div>
          </div>

          {/* 3. SIGNAL LEGEND */}
          <div className="rounded-xl bg-[#131B28] border border-[#222F44] p-3.5 space-y-2.5">
            <h3 className="text-[11px] font-bold tracking-[0.14em] uppercase text-slate-300">
              SIGNAL LEGEND
            </h3>
            <div className="space-y-2 text-xs font-semibold">
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-md bg-emerald-500/20 border border-emerald-400 text-emerald-300 flex items-center justify-center font-mono text-[11px]">
                  1
                </span>
                <span className="text-emerald-300">HIGH</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-md bg-sky-500/20 border border-sky-400 text-sky-300 flex items-center justify-center font-mono text-[11px]">
                  0
                </span>
                <span className="text-sky-300">LOW</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-md bg-amber-500/20 border border-amber-400 text-amber-300 flex items-center justify-center font-mono text-[11px]">
                  1
                </span>
                <span className="text-amber-300">FROM NAND</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-5 h-5 rounded-md bg-purple-500/20 border border-purple-400 text-purple-300 flex items-center justify-center font-mono text-[11px]">
                  1
                </span>
                <span className="text-purple-300">FROM NOT</span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Status Bar (matching reference) */}
      <div className="px-4 py-2 bg-[#0D131D] border-t border-[#1E293B] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                simEnabled ? 'bg-emerald-400 shadow-[0_0_8px_#4ADE80]' : 'bg-amber-400'
              }`}
            />
            <span className={simEnabled ? 'text-slate-200 font-medium' : 'text-amber-300 font-medium'}>
              {simEnabled ? 'Simulation Active' : 'Simulation Paused'}
            </span>
          </div>
          <span>Gates: <strong className="text-slate-200">{gateCount}</strong></span>
          <span>Connections: <strong className="text-slate-200">{edges.length}</strong></span>
        </div>

        <button
          type="button"
          onClick={() => setLiveValues((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
            liveValues
              ? 'bg-[#172234] border-cyan-500/45 text-cyan-200'
              : 'bg-[#121925] border-[#263244] text-slate-400'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Live Values</span>
        </button>
      </div>
    </div>
  );
};
