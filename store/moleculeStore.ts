
import { create } from "zustand";
import { combine } from "zustand/middleware";
import type { Molecule, DockingEntry, DockingKey, DockingResult, ViewerSettings } from "@/types/molecule";

export const useMoleculeStore = create(
  combine(
    {
  molecules: [] as Molecule[],
  entries: [] as DockingEntry[],
  keys: [] as DockingKey[],
  results: [] as DockingResult[],
  viewerSettings: {
    displayMode: "ball-stick" as const,
    showHydrogen: false,
    showWater: false,
    backgroundColor: "#0a0a0a",
    highlightedResidues: [],
  } as ViewerSettings,
  
  selectedMolecule: null as Molecule | null,
  selectedEntry: null as DockingEntry | null,
  selectedKey: null as DockingKey | null,
    },
    (set) => ({
      addMolecule: (molecule: Molecule) => set((state) => ({ 
    molecules: [...state.molecules, molecule] 
  })),
  
  removeMolecule: (id: string) => set((state) => ({ 
    molecules: state.molecules.filter((m) => m.id !== id),
    selectedMolecule: state.selectedMolecule?.id === id ? null : state.selectedMolecule,
  })),
  
  setSelectedMolecule: (molecule: Molecule | null) => set({ selectedMolecule: molecule }),
  
  addEntry: (entry: DockingEntry) => set((state) => ({ 
    entries: [...state.entries, entry] 
  })),
  
  setSelectedEntry: (entry: DockingEntry | null) => set({ selectedEntry: entry }),
  
  addKey: (key: DockingKey) => set((state) => ({ 
    keys: [...state.keys, key] 
  })),
  
  setSelectedKey: (key: DockingKey | null) => set({ selectedKey: key }),
  
  addResult: (result: DockingResult) => set((state) => ({ 
    results: [...state.results, result] 
  })),
  
  updateViewerSettings: (settings: Partial<ViewerSettings>) => set((state) => ({
    viewerSettings: { ...state.viewerSettings, ...settings }
  })),
    })
  )
);
