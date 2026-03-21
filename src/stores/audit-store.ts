"use client";

import { create } from "zustand";
import { PeriodMode, AuditAnswerData } from "@/types/audit";
import { CalculatorInputs, CalculatorResults } from "@/types/calculator";
import { calculateResults } from "@/lib/calculator/engine";
import { deriveInputsFromAnswers } from "@/lib/calculator/formulas";
import { DEFAULT_CALCULATOR_INPUTS } from "@/constants/calculator-defaults";
import { GeneratedFinding } from "@/types/findings";

interface AuditState {
  auditId: string | null;
  periodMode: PeriodMode;
  currentBlockIndex: number;
  answers: Record<string, AuditAnswerData>;
  calculatorInputs: CalculatorInputs;
  calculatorResults: CalculatorResults | null;
  manualOverrides: Record<string, number>;
  findings: GeneratedFinding[];
  saveStatus: "idle" | "saving" | "saved" | "error";
  lastSavedAt: Date | null;

  setAuditId: (id: string) => void;
  setPeriodMode: (mode: PeriodMode) => void;
  setCurrentBlockIndex: (index: number) => void;
  setAnswer: (questionId: string, answer: AuditAnswerData) => void;
  setBulkAnswers: (answers: Record<string, AuditAnswerData>) => void;
  setManualOverride: (key: string, value: number) => void;
  setFindings: (findings: GeneratedFinding[]) => void;
  setSaveStatus: (status: "idle" | "saving" | "saved" | "error") => void;
  recalculate: () => void;
  reset: () => void;
}

export const useAuditStore = create<AuditState>((set, get) => ({
  auditId: null,
  periodMode: "month",
  currentBlockIndex: 0,
  answers: {},
  calculatorInputs: { ...DEFAULT_CALCULATOR_INPUTS },
  calculatorResults: null,
  manualOverrides: {},
  findings: [],
  saveStatus: "idle",
  lastSavedAt: null,

  setAuditId: (id) => set({ auditId: id }),

  setPeriodMode: (mode) => {
    set({ periodMode: mode });
    get().recalculate();
  },

  setCurrentBlockIndex: (index) => set({ currentBlockIndex: index }),

  setAnswer: (questionId, answer) => {
    const newAnswers = { ...get().answers, [questionId]: answer };
    set({ answers: newAnswers });
    get().recalculate();
  },

  setBulkAnswers: (answers) => {
    set({ answers });
    get().recalculate();
  },

  setManualOverride: (key, value) => {
    const newOverrides = { ...get().manualOverrides, [key]: value };
    const newInputs = { ...get().calculatorInputs, [key]: value };
    set({ manualOverrides: newOverrides, calculatorInputs: newInputs as CalculatorInputs });
    get().recalculate();
  },

  setFindings: (findings) => set({ findings }),

  setSaveStatus: (status) => {
    set({ saveStatus: status });
    if (status === "saved") {
      set({ lastSavedAt: new Date() });
    }
  },

  recalculate: () => {
    const state = get();
    const derived = deriveInputsFromAnswers(state.answers, {});
    const merged = {
      ...DEFAULT_CALCULATOR_INPUTS,
      ...derived,
      ...state.manualOverrides,
    } as CalculatorInputs;
    const results = calculateResults(merged, state.periodMode);
    set({ calculatorInputs: merged, calculatorResults: results });
  },

  reset: () => set({
    auditId: null,
    periodMode: "month",
    currentBlockIndex: 0,
    answers: {},
    calculatorInputs: { ...DEFAULT_CALCULATOR_INPUTS },
    calculatorResults: null,
    manualOverrides: {},
    findings: [],
    saveStatus: "idle",
    lastSavedAt: null,
  }),
}));
