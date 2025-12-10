
export interface Atom {
  serial: number;
  name: string;
  resName: string;
  chainID: string;
  resSeq: number;
  x: number;
  y: number;
  z: number;
  element: string;
  charge?: number;
}

export interface ParsedPDB {
  atoms: Atom[];
  chains: string[];
  residues: number;
  boundingBox: {
    min: { x: number; y: number; z: number };
    max: { x: number; y: number; z: number };
  };
}

export function parsePDB(pdbContent: string): ParsedPDB {
  const lines = pdbContent.split("\n");
  const atoms: Atom[] = [];
  const chainsSet = new Set<string>();
  
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  
  for (const line of lines) {
    if (line.startsWith("ATOM") || line.startsWith("HETATM")) {
      const serial = parseInt(line.substring(6, 11).trim());
      const name = line.substring(12, 16).trim();
      const resName = line.substring(17, 20).trim();
      const chainID = line.substring(21, 22).trim();
      const resSeq = parseInt(line.substring(22, 26).trim());
      const x = parseFloat(line.substring(30, 38).trim());
      const y = parseFloat(line.substring(38, 46).trim());
      const z = parseFloat(line.substring(46, 54).trim());
      const element = line.length > 76 ? line.substring(76, 78).trim() : name.substring(0, 1);
      
      if (!isNaN(x) && !isNaN(y) && !isNaN(z)) {
        atoms.push({
          serial,
          name,
          resName,
          chainID,
          resSeq,
          x,
          y,
          z,
          element,
        });
        
        chainsSet.add(chainID);
        
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        minZ = Math.min(minZ, z);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
        maxZ = Math.max(maxZ, z);
      }
    }
  }
  
  const residueSet = new Set(atoms.map(a => `${a.chainID}_${a.resSeq}`));
  
  return {
    atoms,
    chains: Array.from(chainsSet),
    residues: residueSet.size,
    boundingBox: {
      min: { x: minX, y: minY, z: minZ },
      max: { x: maxX, y: maxY, z: maxZ },
    },
  };
}

export function getElementColor(element: string): string {
  const colors: Record<string, string> = {
    C: "#909090",
    N: "#3050F8",
    O: "#FF0D0D",
    S: "#FFFF30",
    H: "#FFFFFF",
    P: "#FF8000",
    F: "#90E050",
    CL: "#1FF01F",
    BR: "#A62929",
    I: "#940094",
    FE: "#E06633",
    CA: "#3DFF00",
  };
  
  return colors[element.toUpperCase()] || "#FF1493";
}
