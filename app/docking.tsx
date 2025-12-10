
import { Stack } from "expo-router";
import React, { useRef, useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, ScrollView, Animated, ActivityIndicator } from "react-native";
import { GLView } from "expo-gl";
import { Renderer } from "expo-three";
import * as THREE from "three";
import { useMoleculeStore } from "@/store/moleculeStore";
import { parsePDB, getElementColor } from "@/utils/pdbParser";
import { Play, Pause, RotateCcw, Activity, Zap, Droplet } from "lucide-react-native";
import type { DockingResult, DockingEntry, DockingKey } from "@/types/molecule";

const { width, height } = Dimensions.get("window");

interface SimulationState {
  stage: "idle" | "approaching" | "docking" | "completed";
  progress: number;
  ligandPosition: { x: number; y: number; z: number };
  ligandRotation: { x: number; y: number; z: number };
  currentInteractions: {
    hydrogen: number;
    hydrophobic: number;
    clashes: number;
  };
}

export default function DockingScreen() {
  const selectedMolecule = useMoleculeStore((state) => state.selectedMolecule);
  const selectedEntry = useMoleculeStore((state) => state.selectedEntry);
  const selectedKey = useMoleculeStore((state) => state.selectedKey);
  const addResult = useMoleculeStore((state) => state.addResult);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationState, setSimulationState] = useState<SimulationState>({
    stage: "idle",
    progress: 0,
    ligandPosition: { x: 0, y: 30, z: 0 },
    ligandRotation: { x: 0, y: 0, z: 0 },
    currentInteractions: {
      hydrogen: 0,
      hydrophobic: 0,
      clashes: 0,
    },
  });
  const [finalScore, setFinalScore] = useState<number | null>(null);
  const [dockingResult, setDockingResult] = useState<DockingResult | null>(null);

  const rendererRef = useRef<Renderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const proteinGroupRef = useRef<THREE.Group | null>(null);
  const ligandGroupRef = useRef<THREE.Group | null>(null);
  const pocketSphereRef = useRef<THREE.Mesh | null>(null);
  const interactionLinesRef = useRef<THREE.Group | null>(null);
  
  const progressAnim = useRef(new Animated.Value(0)).current;
  const scoreAnim = useRef(new Animated.Value(0)).current;

  const onContextCreate = async (gl: WebGL2RenderingContext & { endFrameEXP?: () => void }) => {
    try {
      const renderer = new Renderer({ gl });
      renderer.setSize(width, height - 400);
      rendererRef.current = renderer;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0a0a0a);
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(
        75,
        width / (height - 400),
        0.1,
        1000
      );
      camera.position.set(20, 15, 35);
      camera.lookAt(0, 0, 0);
      cameraRef.current = camera;

      const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
      scene.add(ambientLight);

      const directionalLight = new THREE.DirectionalLight(0xffffff, 0.7);
      directionalLight.position.set(10, 10, 10);
      scene.add(directionalLight);

      const pointLight = new THREE.PointLight(0x6366f1, 0.5, 100);
      pointLight.position.set(0, 10, 0);
      scene.add(pointLight);

      if (selectedMolecule?.fileContent) {
        const parsed = parsePDB(selectedMolecule.fileContent);
        
        const centerX = (parsed.boundingBox.min.x + parsed.boundingBox.max.x) / 2;
        const centerY = (parsed.boundingBox.min.y + parsed.boundingBox.max.y) / 2;
        const centerZ = (parsed.boundingBox.min.z + parsed.boundingBox.max.z) / 2;

        const proteinGroup = new THREE.Group();
        proteinGroupRef.current = proteinGroup;

        parsed.atoms.forEach((atom) => {
          const geometry = new THREE.SphereGeometry(0.25, 12, 12);
          const color = new THREE.Color(getElementColor(atom.element));
          const material = new THREE.MeshPhongMaterial({ 
            color,
            shininess: 30,
            opacity: 0.85,
            transparent: true,
          });
          const sphere = new THREE.Mesh(geometry, material);
          
          sphere.position.set(
            atom.x - centerX,
            atom.y - centerY,
            atom.z - centerZ
          );
          
          proteinGroup.add(sphere);
        });

        scene.add(proteinGroup);
      }

      if (selectedEntry) {
        const pocketGeometry = new THREE.SphereGeometry(
          selectedEntry.pocketCoords.radius,
          32,
          32
        );
        const pocketMaterial = new THREE.MeshPhongMaterial({
          color: 0x10b981,
          transparent: true,
          opacity: 0.2,
          wireframe: false,
        });
        const pocketSphere = new THREE.Mesh(pocketGeometry, pocketMaterial);
        pocketSphere.position.set(
          selectedEntry.pocketCoords.x,
          selectedEntry.pocketCoords.y,
          selectedEntry.pocketCoords.z
        );
        pocketSphereRef.current = pocketSphere;
        scene.add(pocketSphere);

        const wireframeGeometry = new THREE.SphereGeometry(
          selectedEntry.pocketCoords.radius,
          16,
          16
        );
        const wireframeMaterial = new THREE.MeshBasicMaterial({
          color: 0x10b981,
          wireframe: true,
          opacity: 0.5,
          transparent: true,
        });
        const wireframe = new THREE.Mesh(wireframeGeometry, wireframeMaterial);
        wireframe.position.copy(pocketSphere.position);
        scene.add(wireframe);
      }

      const ligandGroup = new THREE.Group();
      ligandGroupRef.current = ligandGroup;
      
      const ligandGeometry = new THREE.BoxGeometry(2, 3, 2);
      const ligandMaterial = new THREE.MeshPhongMaterial({
        color: 0xf59e0b,
        shininess: 80,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.2,
      });
      const ligand = new THREE.Mesh(ligandGeometry, ligandMaterial);
      ligandGroup.add(ligand);
      
      const glowGeometry = new THREE.SphereGeometry(1.8, 16, 16);
      const glowMaterial = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.3,
      });
      const glow = new THREE.Mesh(glowGeometry, glowMaterial);
      ligandGroup.add(glow);
      
      ligandGroup.position.set(0, 30, 0);
      scene.add(ligandGroup);

      const interactionLines = new THREE.Group();
      interactionLinesRef.current = interactionLines;
      scene.add(interactionLines);

      setIsLoading(false);

      let autoRotation = 0;
      const render = () => {
        requestAnimationFrame(render);
        autoRotation += 0.003;
        
        if (proteinGroupRef.current && !isSimulating) {
          proteinGroupRef.current.rotation.y = autoRotation;
        }
        
        if (pocketSphereRef.current) {
          pocketSphereRef.current.rotation.y = autoRotation * 0.5;
        }

        renderer.render(scene, camera);
        if (gl.endFrameEXP) {
          gl.endFrameEXP();
        }
      };
      render();
    } catch (error) {
      console.error("Error creating 3D context:", error);
      setIsLoading(false);
    }
  };

  const startSimulation = () => {
    if (!selectedEntry || !ligandGroupRef.current) return;
    
    setIsSimulating(true);
    setFinalScore(null);
    setDockingResult(null);
    
    setSimulationState({
      stage: "approaching",
      progress: 0,
      ligandPosition: { x: 0, y: 30, z: 0 },
      ligandRotation: { x: 0, y: 0, z: 0 },
      currentInteractions: { hydrogen: 0, hydrophobic: 0, clashes: 0 },
    });

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 5000,
      useNativeDriver: false,
    }).start();
  };

  const stopSimulation = () => {
    setIsSimulating(false);
    progressAnim.stopAnimation();
  };

  const resetSimulation = () => {
    setIsSimulating(false);
    progressAnim.setValue(0);
    scoreAnim.setValue(0);
    setFinalScore(null);
    setDockingResult(null);
    
    setSimulationState({
      stage: "idle",
      progress: 0,
      ligandPosition: { x: 0, y: 30, z: 0 },
      ligandRotation: { x: 0, y: 0, z: 0 },
      currentInteractions: { hydrogen: 0, hydrophobic: 0, clashes: 0 },
    });

    if (ligandGroupRef.current) {
      ligandGroupRef.current.position.set(0, 30, 0);
      ligandGroupRef.current.rotation.set(0, 0, 0);
    }

    if (interactionLinesRef.current) {
      interactionLinesRef.current.clear();
    }
  };

  useEffect(() => {
    if (!isSimulating || !selectedEntry || !ligandGroupRef.current) return;

    const listener = progressAnim.addListener(({ value }) => {
      const targetPos = selectedEntry.pocketCoords;
      const startPos = { x: 0, y: 30, z: 0 };
      
      let currentStage: SimulationState["stage"] = "approaching";
      
      if (value < 0.3) {
        currentStage = "approaching";
      } else if (value < 0.7) {
        currentStage = "docking";
      } else {
        currentStage = "completed";
      }
      
      const easedProgress = 1 - Math.pow(1 - value, 3);
      
      const newPos = {
        x: startPos.x + (targetPos.x - startPos.x) * easedProgress,
        y: startPos.y + (targetPos.y - startPos.y) * easedProgress,
        z: startPos.z + (targetPos.z - startPos.z) * easedProgress,
      };
      
      const newRot = {
        x: Math.sin(value * Math.PI * 2) * 0.3,
        y: value * Math.PI * 2,
        z: Math.cos(value * Math.PI * 2) * 0.3,
      };
      
      if (ligandGroupRef.current) {
        ligandGroupRef.current.position.set(newPos.x, newPos.y, newPos.z);
        ligandGroupRef.current.rotation.set(newRot.x, newRot.y, newRot.z);
      }
      
      const hydrogen = Math.floor(Math.max(0, (value - 0.3) * 8));
      const hydrophobic = Math.floor(Math.max(0, (value - 0.4) * 12));
      const clashes = Math.floor(Math.max(0, (0.5 - value) * 6));
      
      setSimulationState({
        stage: currentStage,
        progress: value,
        ligandPosition: newPos,
        ligandRotation: newRot,
        currentInteractions: { hydrogen, hydrophobic, clashes },
      });

      if (interactionLinesRef.current && value > 0.3) {
        interactionLinesRef.current.clear();
        
        const numLines = Math.min(hydrogen, 5);
        for (let i = 0; i < numLines; i++) {
          const angle = (i / numLines) * Math.PI * 2;
          const radius = 3;
          const points = [
            new THREE.Vector3(newPos.x, newPos.y, newPos.z),
            new THREE.Vector3(
              newPos.x + Math.cos(angle) * radius,
              newPos.y + Math.sin(angle) * radius * 0.5,
              newPos.z + Math.sin(angle) * radius
            ),
          ];
          
          const geometry = new THREE.BufferGeometry().setFromPoints(points);
          const material = new THREE.LineBasicMaterial({
            color: 0x3b82f6,
            opacity: 0.6,
            transparent: true,
          });
          const line = new THREE.Line(geometry, material);
          interactionLinesRef.current.add(line);
        }
      }
      
      if (value >= 0.99 && currentStage === "completed") {
        const score = calculateDockingScore(hydrogen, hydrophobic, clashes);
        setFinalScore(score);
        
        Animated.timing(scoreAnim, {
          toValue: score,
          duration: 1000,
          useNativeDriver: false,
        }).start();

        if (selectedMolecule && selectedKey) {
          const result: DockingResult = {
            id: `docking_${Date.now()}`,
            proteinId: selectedMolecule.id,
            ligandId: selectedKey.id,
            poseCoords: {
              position: newPos,
              rotation: newRot,
            },
            score,
            interactions: {
              hydrogen: Array.from({ length: hydrogen }, (_, i) => ({
                from: `LIG_${i}`,
                to: `RES_${i}`,
                distance: 2.5 + Math.random() * 0.5,
              })),
              hydrophobic: Array.from({ length: hydrophobic }, (_, i) => ({
                residue: `PHE_${i}`,
                strength: 0.5 + Math.random() * 0.5,
              })),
              clashes: Array.from({ length: clashes }, (_, i) => ({
                residue: `VAL_${i}`,
                distance: 1.5 + Math.random() * 0.5,
              })),
            },
            timestamp: new Date(),
          };
          
          setDockingResult(result);
          addResult(result);
        }
        
        setIsSimulating(false);
      }
    });

    return () => {
      progressAnim.removeListener(listener);
    };
  }, [isSimulating, selectedEntry, progressAnim, selectedMolecule, selectedKey, addResult, scoreAnim]);

  const calculateDockingScore = (hydrogen: number, hydrophobic: number, clashes: number): number => {
    const hydrogenScore = hydrogen * 1.5;
    const hydrophobicScore = hydrophobic * 0.8;
    const clashPenalty = clashes * 2.0;
    
    const rawScore = hydrogenScore + hydrophobicScore - clashPenalty;
    const normalizedScore = Math.max(-10, Math.min(0, rawScore));
    
    return parseFloat(normalizedScore.toFixed(2));
  };

  const getStageColor = (stage: SimulationState["stage"]) => {
    switch (stage) {
      case "approaching": return "#3b82f6";
      case "docking": return "#f59e0b";
      case "completed": return "#10b981";
      default: return "#6b7280";
    }
  };

  const getStageLabel = (stage: SimulationState["stage"]) => {
    switch (stage) {
      case "approaching": return "Approaching Pocket";
      case "docking": return "Docking in Progress";
      case "completed": return "Docking Complete";
      default: return "Ready to Start";
    }
  };

  useEffect(() => {
    if (!selectedMolecule || !selectedEntry || !selectedKey) {
      const molecules = useMoleculeStore.getState().molecules;
      
      if (molecules.length > 0) {
        const protein = molecules.find(m => m.type === "protein") || molecules[0];
        useMoleculeStore.getState().setSelectedMolecule(protein);
        
        const mockEntry: DockingEntry = {
          id: `entry_${Date.now()}`,
          moleculeId: protein.id,
          name: "Active Site Pocket",
          residues: ["SER195", "HIS57", "ASP102"],
          pocketCoords: {
            x: 0,
            y: 0,
            z: 0,
            radius: 4,
          },
        };
        useMoleculeStore.getState().setSelectedEntry(mockEntry);
        
        const mockKey: DockingKey = {
          id: `key_${Date.now()}`,
          moleculeId: `ligand_${Date.now()}`,
          name: "Ligand Key",
          ligandContent: "",
        };
        useMoleculeStore.getState().setSelectedKey(mockKey);
      }
    }
  }, [selectedMolecule, selectedEntry, selectedKey]);

  if (!selectedMolecule || !selectedEntry || !selectedKey) {
    return (
      <View style={styles.background}>
        <Stack.Screen options={{
          headerShown: true,
          title: "Docking Simulation",
          headerStyle: { backgroundColor: "#0a0a0a" },
          headerTintColor: "#fff",
        }} />
        <View style={styles.container}>
          <ActivityIndicator size="large" color="#6366f1" />
          <Text style={styles.placeholder}>Initializing Docking...</Text>
          <Text style={styles.subtext}>
            Setting up simulation environment
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.background}>
      <Stack.Screen options={{
        headerShown: true,
        title: "Docking Simulation",
        headerStyle: { backgroundColor: "#0a0a0a" },
        headerTintColor: "#fff",
      }} />
      
      <View style={styles.viewerContainer}>
        {isLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#6366f1" />
            <Text style={styles.loadingText}>Initializing simulation...</Text>
          </View>
        )}
        <GLView
          style={styles.glView}
          onContextCreate={onContextCreate}
        />
        
        <View style={styles.stageIndicator}>
          <View style={[styles.stageDot, { backgroundColor: getStageColor(simulationState.stage) }]} />
          <Text style={styles.stageText}>{getStageLabel(simulationState.stage)}</Text>
        </View>
      </View>

      <ScrollView 
        style={styles.controlsScroll}
        contentContainerStyle={styles.controlsContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.progressCard}>
          <Text style={styles.cardTitle}>Simulation Progress</Text>
          <View style={styles.progressBarContainer}>
            <View style={styles.progressBarBackground}>
              <Animated.View 
                style={[
                  styles.progressBarFill,
                  {
                    width: progressAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                    backgroundColor: getStageColor(simulationState.stage),
                  },
                ]} 
              />
            </View>
            <Text style={styles.progressText}>
              {Math.round(simulationState.progress * 100)}%
            </Text>
          </View>
        </View>

        <View style={styles.interactionsCard}>
          <Text style={styles.cardTitle}>Current Interactions</Text>
          
          <View style={styles.interactionRow}>
            <View style={styles.interactionLabel}>
              <Zap color="#3b82f6" size={18} />
              <Text style={styles.interactionText}>Hydrogen Bonds</Text>
            </View>
            <Text style={styles.interactionValue}>
              {simulationState.currentInteractions.hydrogen}
            </Text>
          </View>
          
          <View style={styles.interactionRow}>
            <View style={styles.interactionLabel}>
              <Droplet color="#10b981" size={18} />
              <Text style={styles.interactionText}>Hydrophobic</Text>
            </View>
            <Text style={styles.interactionValue}>
              {simulationState.currentInteractions.hydrophobic}
            </Text>
          </View>
          
          <View style={styles.interactionRow}>
            <View style={styles.interactionLabel}>
              <Activity color="#ef4444" size={18} />
              <Text style={styles.interactionText}>Clashes</Text>
            </View>
            <Text style={styles.interactionValue}>
              {simulationState.currentInteractions.clashes}
            </Text>
          </View>
        </View>

        {finalScore !== null && dockingResult && (
          <View style={styles.resultCard}>
            <Text style={styles.cardTitle}>Docking Score</Text>
            <Animated.Text style={[styles.scoreValue, {
              color: finalScore > -5 ? "#10b981" : finalScore > -8 ? "#f59e0b" : "#ef4444",
            }]}>
              {finalScore.toFixed(2)} kcal/mol
            </Animated.Text>
            <Text style={styles.scoreLabel}>
              {finalScore > -5 ? "Excellent Fit" : finalScore > -8 ? "Good Fit" : "Weak Binding"}
            </Text>
          </View>
        )}

        <View style={styles.buttonRow}>
          {!isSimulating ? (
            <TouchableOpacity 
              style={styles.primaryButton}
              onPress={startSimulation}
            >
              <Play color="#fff" size={20} />
              <Text style={styles.buttonText}>Start Docking</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={styles.secondaryButton}
              onPress={stopSimulation}
            >
              <Pause color="#fff" size={20} />
              <Text style={styles.buttonText}>Pause</Text>
            </TouchableOpacity>
          )}
          
          <TouchableOpacity 
            style={styles.secondaryButton}
            onPress={resetSimulation}
          >
            <RotateCcw color="#fff" size={20} />
            <Text style={styles.buttonText}>Reset</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  background: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  placeholder: {
    fontSize: 20,
    fontWeight: "600" as const,
    color: "#fff",
    marginBottom: 8,
    marginTop: 16,
  },
  subtext: {
    fontSize: 14,
    color: "#9ca3af",
    textAlign: "center",
  },
  viewerContainer: {
    height: height - 400,
    position: "relative",
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  loadingText: {
    fontSize: 14,
    color: "#fff",
    marginTop: 12,
  },
  glView: {
    flex: 1,
  },
  stageIndicator: {
    position: "absolute",
    top: 16,
    left: 16,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  stageDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  stageText: {
    fontSize: 12,
    color: "#fff",
    fontWeight: "600" as const,
  },
  controlsScroll: {
    flex: 1,
  },
  controlsContent: {
    padding: 16,
  },
  progressCard: {
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#fff",
    marginBottom: 12,
  },
  progressBarContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  progressBarBackground: {
    flex: 1,
    height: 8,
    backgroundColor: "#2a2a2a",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    fontWeight: "600" as const,
    color: "#9ca3af",
    width: 40,
  },
  interactionsCard: {
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  interactionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  interactionLabel: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  interactionText: {
    fontSize: 14,
    color: "#9ca3af",
  },
  interactionValue: {
    fontSize: 16,
    fontWeight: "700" as const,
    color: "#fff",
  },
  resultCard: {
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#2a2a2a",
    alignItems: "center",
  },
  scoreValue: {
    fontSize: 32,
    fontWeight: "700" as const,
    marginVertical: 8,
  },
  scoreLabel: {
    fontSize: 14,
    color: "#9ca3af",
    fontWeight: "500" as const,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
  },
  primaryButton: {
    flex: 1,
    backgroundColor: "#6366f1",
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  buttonText: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#fff",
  },
});
