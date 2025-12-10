
import { Stack } from "expo-router";
import React, { useRef, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, ActivityIndicator, Modal, ScrollView, Switch } from "react-native";
import { GLView } from "expo-gl";
import { Renderer } from "expo-three";
import * as THREE from "three";
import { useMoleculeStore } from "@/store/moleculeStore";
import { parsePDB, getElementColor } from "@/utils/pdbParser";
import { Settings, ZoomIn, ZoomOut, RotateCcw, X } from "lucide-react-native";

const { width, height } = Dimensions.get("window");

export default function ViewerScreen() {
  const selectedMolecule = useMoleculeStore((state) => state.selectedMolecule);
  const viewerSettings = useMoleculeStore((state) => state.viewerSettings);
  const updateViewerSettings = useMoleculeStore((state) => state.updateViewerSettings);
  
  const [isLoading, setIsLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);

  const rendererRef = useRef<Renderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const atomGroupRef = useRef<THREE.Group | null>(null);
  const rotationRef = useRef(0);

  const onContextCreate = async (gl: WebGL2RenderingContext & { endFrameEXP?: () => void }) => {
    try {
      const renderer = new Renderer({ gl });
      renderer.setSize(width, height - 150);
      rendererRef.current = renderer;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0a0a0a);
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(
        75,
        width / (height - 150),
        0.1,
        1000
      );
      camera.position.z = 50;
      cameraRef.current = camera;

      const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
      scene.add(ambientLight);

      const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
      directionalLight.position.set(10, 10, 10);
      scene.add(directionalLight);

      if (selectedMolecule?.fileContent) {
        const parsed = parsePDB(selectedMolecule.fileContent);
        
        const centerX = (parsed.boundingBox.min.x + parsed.boundingBox.max.x) / 2;
        const centerY = (parsed.boundingBox.min.y + parsed.boundingBox.max.y) / 2;
        const centerZ = (parsed.boundingBox.min.z + parsed.boundingBox.max.z) / 2;

        const atomGroup = new THREE.Group();
        atomGroupRef.current = atomGroup;

        parsed.atoms.forEach((atom) => {
          const geometry = new THREE.SphereGeometry(0.3, 16, 16);
          const color = new THREE.Color(getElementColor(atom.element));
          const material = new THREE.MeshPhongMaterial({ 
            color,
            shininess: 50,
          });
          const sphere = new THREE.Mesh(geometry, material);
          
          sphere.position.set(
            atom.x - centerX,
            atom.y - centerY,
            atom.z - centerZ
          );
          
          atomGroup.add(sphere);
        });

        scene.add(atomGroup);

        const maxDim = Math.max(
          parsed.boundingBox.max.x - parsed.boundingBox.min.x,
          parsed.boundingBox.max.y - parsed.boundingBox.min.y,
          parsed.boundingBox.max.z - parsed.boundingBox.min.z
        );
        camera.position.z = maxDim * 2;
      }

      setIsLoading(false);

      const render = () => {
        requestAnimationFrame(render);
        
        if (autoRotate && atomGroupRef.current) {
          rotationRef.current += 0.005;
          atomGroupRef.current.rotation.y = rotationRef.current;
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

  if (!selectedMolecule) {
    return (
      <View style={styles.background}>
        <Stack.Screen options={{
          headerShown: true,
          title: "3D Viewer",
          headerStyle: { backgroundColor: "#0a0a0a" },
          headerTintColor: "#fff",
        }} />
        <View style={styles.container}>
          <Text style={styles.placeholder}>No molecule selected</Text>
          <Text style={styles.subtext}>Please load a molecule first</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.background}>
      <Stack.Screen options={{
        headerShown: true,
        title: selectedMolecule.name,
        headerStyle: { backgroundColor: "#0a0a0a" },
        headerTintColor: "#fff",
      }} />
      
      <View style={styles.viewerContainer}>
        {isLoading && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#6366f1" />
            <Text style={styles.loadingText}>Loading molecule...</Text>
          </View>
        )}
        <GLView
          style={styles.glView}
          onContextCreate={onContextCreate}
        />
      </View>

      <View style={styles.controls}>
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Type:</Text>
            <Text style={styles.infoValue}>{selectedMolecule.type}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Format:</Text>
            <Text style={styles.infoValue}>{selectedMolecule.format.toUpperCase()}</Text>
          </View>
          {selectedMolecule.metadata?.atoms && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Atoms:</Text>
              <Text style={styles.infoValue}>{selectedMolecule.metadata.atoms}</Text>
            </View>
          )}
        </View>

        <View style={styles.buttonRow}>
          <TouchableOpacity 
            style={styles.controlButton}
            onPress={() => handleZoom(1.2)}
          >
            <ZoomIn color="#fff" size={20} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.controlButton}
            onPress={() => handleZoom(0.8)}
          >
            <ZoomOut color="#fff" size={20} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.controlButton}
            onPress={() => setAutoRotate(!autoRotate)}
          >
            <RotateCcw color={autoRotate ? "#6366f1" : "#fff"} size={20} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.controlButton}
            onPress={() => setShowSettings(true)}
          >
            <Settings color="#fff" size={20} />
          </TouchableOpacity>
        </View>
      </View>

      <Modal
        visible={showSettings}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSettings(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Viewer Settings</Text>
              <TouchableOpacity onPress={() => setShowSettings(false)}>
                <X color="#fff" size={24} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              <View style={styles.settingSection}>
                <Text style={styles.settingLabel}>Display Mode</Text>
                <View style={styles.displayModeGrid}>
                  {(['ball-stick', 'cartoon', 'surface', 'membrane'] as const).map((mode) => (
                    <TouchableOpacity
                      key={mode}
                      style={[
                        styles.displayModeButton,
                        viewerSettings.displayMode === mode && styles.displayModeButtonActive,
                      ]}
                      onPress={() => updateViewerSettings({ displayMode: mode })}
                    >
                      <Text style={[
                        styles.displayModeText,
                        viewerSettings.displayMode === mode && styles.displayModeTextActive,
                      ]}>
                        {mode === 'ball-stick' ? 'Ball & Stick' : mode.charAt(0).toUpperCase() + mode.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.settingSection}>
                <View style={styles.settingRow}>
                  <Text style={styles.settingLabel}>Show Hydrogen</Text>
                  <Switch
                    value={viewerSettings.showHydrogen}
                    onValueChange={(value) => updateViewerSettings({ showHydrogen: value })}
                    trackColor={{ false: "#2a2a2a", true: "#6366f1" }}
                    thumbColor="#fff"
                  />
                </View>
              </View>

              <View style={styles.settingSection}>
                <View style={styles.settingRow}>
                  <Text style={styles.settingLabel}>Show Water</Text>
                  <Switch
                    value={viewerSettings.showWater}
                    onValueChange={(value) => updateViewerSettings({ showWater: value })}
                    trackColor={{ false: "#2a2a2a", true: "#6366f1" }}
                    thumbColor="#fff"
                  />
                </View>
              </View>

              <View style={styles.settingSection}>
                <View style={styles.settingRow}>
                  <Text style={styles.settingLabel}>Auto Rotate</Text>
                  <Switch
                    value={autoRotate}
                    onValueChange={setAutoRotate}
                    trackColor={{ false: "#2a2a2a", true: "#6366f1" }}
                    thumbColor="#fff"
                  />
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );

  function handleZoom(factor: number) {
    if (cameraRef.current) {
      cameraRef.current.position.z *= factor;
      cameraRef.current.position.z = Math.max(10, Math.min(200, cameraRef.current.position.z));
    }
  }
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
  },
  subtext: {
    fontSize: 14,
    color: "#9ca3af",
    textAlign: "center",
  },
  viewerContainer: {
    flex: 1,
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
  controls: {
    backgroundColor: "#0a0a0a",
    paddingHorizontal: 20,
    paddingBottom: 20,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#2a2a2a",
  },
  infoCard: {
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: "#9ca3af",
    fontWeight: "500" as const,
  },
  infoValue: {
    fontSize: 14,
    color: "#fff",
    fontWeight: "600" as const,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 12,
  },
  controlButton: {
    flex: 1,
    backgroundColor: "#1a1a1a",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#0a0a0a",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "80%",
    borderTopWidth: 1,
    borderColor: "#2a2a2a",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#2a2a2a",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
    color: "#fff",
  },
  modalScroll: {
    padding: 20,
  },
  settingSection: {
    marginBottom: 24,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: "600" as const,
    color: "#fff",
    marginBottom: 12,
  },
  settingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  displayModeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  displayModeButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: "#1a1a1a",
    borderWidth: 1,
    borderColor: "#2a2a2a",
  },
  displayModeButtonActive: {
    backgroundColor: "#6366f1",
    borderColor: "#6366f1",
  },
  displayModeText: {
    fontSize: 13,
    color: "#9ca3af",
    fontWeight: "500" as const,
  },
  displayModeTextActive: {
    color: "#fff",
    fontWeight: "600" as const,
  },
});
