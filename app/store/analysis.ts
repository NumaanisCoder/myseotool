import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AnalysisInput, AnalysisResult, AnalysisStatus } from '../types/analysis.types';

interface HistoryItem {
  timestamp: number;
  input: AnalysisInput;
  result: AnalysisResult | null;
}

interface AnalysisState {
  // Current session data
  input: AnalysisInput;
  status: AnalysisStatus;
  finalResult: AnalysisResult | null;
  activeSuggestionId: string | null;
  
  // History data
  history: HistoryItem[];

  // Actions
  setInput: (input: Partial<AnalysisInput>) => void;
  setStatus: (status: AnalysisStatus) => void;
  setFinalResult: (result: AnalysisResult | null) => void;
  setActiveSuggestionId: (id: string | null) => void;
  
  // History Actions
  saveToHistory: () => void;
  deleteHistoryItem: (timestamp: number) => void;
  clearHistory: () => void;
  resetStore: () => void;
}

const DEFAULT_INPUT: AnalysisInput = {
  content: '',
  primaryKeyword: '',
  secondaryKeywords: [],
  targetUrl: '',
  contentType: 'article',
};

export const useAnalysisStore = create<AnalysisState>()(
  persist(
    (set, get) => ({
      input: DEFAULT_INPUT,
      status: 'idle',
      finalResult: null,
      activeSuggestionId: null,
      history: [],

      setInput: (newInput) =>
        set((state) => ({
          input: { ...state.input, ...newInput },
        })),

      setStatus: (status) => set({ status }),

      setFinalResult: (finalResult) => set({ finalResult }),

      setActiveSuggestionId: (activeSuggestionId) => set({ activeSuggestionId }),

      saveToHistory: () => {
        const { input, finalResult, history } = get();
        if (!input.content || !input.primaryKeyword) return;

        const newItem: HistoryItem = {
          timestamp: Date.now(),
          input: { ...input },
          result: finalResult,
        };

        // Keep last 20 items
        const newHistory = [newItem, ...history].slice(0, 20);
        set({ history: newHistory });
      },

      deleteHistoryItem: (timestamp) =>
        set((state) => ({
          history: state.history.filter((h) => h.timestamp !== timestamp),
        })),

      clearHistory: () => set({ history: [] }),

      resetStore: () =>
        set({
          input: DEFAULT_INPUT,
          status: 'idle',
          finalResult: null,
          activeSuggestionId: null,
        }),
    }),
    {
      name: 'seo-analysis-storage',
      storage: createJSONStorage(() => localStorage),
      // Only persist history and input, not transient status
      partialize: (state) => ({
        history: state.history,
        input: state.input,
      }),
    }
  )
);
