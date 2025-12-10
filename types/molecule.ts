
export type MoleculeType = "protein" | "lipid" | "led" | "crystal" | "ligand";

export interface Molecule {
  id: string;
  name: string;
  type: MoleculeType;
  fileContent?: string;
  fileUrl?: string;
  format: "pdb" | "pdbqt" | "cif" | "xyz" | "mol2";
  createdAt: Date;
  metadata?: {
    residues?: number;
    atoms?: number;
    chains?: string[];
    resolution?: number;
  };
}

export interface DockingEntry {
  id: string;
  moleculeId: string;
  name: string;
  residues: string[];
  pocketCoords: {
    x: number;
    y: number;
    z: number;
    radius: number;
  };
}

export interface DockingKey {
  id: string;
  moleculeId: string;
  ligandFileUrl?: string;
  ligandContent?: string;
  name: string;
}

export interface DockingResult {
  id: string;
  proteinId: string;
  ligandId: string;
  poseCoords: {
    position: { x: number; y: number; z: number };
    rotation: { x: number; y: number; z: number };
  };
  score: number;
  interactions: {
    hydrogen: { from: string; to: string; distance: number }[];
    hydrophobic: { residue: string; strength: number }[];
    clashes: { residue: string; distance: number }[];
  };
  timestamp: Date;
}

export interface ViewerSettings {
  displayMode: "cartoon" | "ball-stick" | "surface" | "membrane";
  showHydrogen: boolean;
  showWater: boolean;
  backgroundColor: string;
  highlightedResidues: string[];
}
